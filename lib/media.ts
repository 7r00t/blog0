import { createHash } from "node:crypto";
import { mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

// Mirrors remote images (mainly Notion uploads, whose signed URLs expire after
// ~1 hour) into local storage, served by app/media/[file]/route.ts.

export const MEDIA_DIR = path.join(process.cwd(), "storage", "media");
export const MEDIA_FILE_RE = /^[a-f0-9]{32}\.(png|jpe?g|gif|webp|avif|svg)$/;

const EXT_BY_TYPE: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/avif": "avif",
    "image/svg+xml": "svg",
};

const MAX_BYTES = 20 * 1024 * 1024;

// Requests through proxy.ts are buffered up to 10MB by default (proxyClientMaxBodySize).
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Identify an image by its magic bytes, never by filename or client-sent MIME type.
// SVG is deliberately not accepted for uploads (it can carry scripts).
export function sniffImageType(buf: Buffer): "png" | "jpg" | "gif" | "webp" | "avif" | null {
    if (buf.length < 12) return null;
    if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return "png";
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
    if (buf.toString("ascii", 0, 4) === "GIF8") return "gif";
    if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
    if (buf.toString("ascii", 4, 8) === "ftyp" && /^avi[fs]$/.test(buf.toString("ascii", 8, 12))) return "avif";
    return null;
}

// Stores an uploaded image under a content hash, so the same image is only kept once.
export async function saveUploadedImage(buf: Buffer): Promise<string> {
    const ext = sniffImageType(buf);
    if (!ext) throw new Error("Not a supported image (PNG, JPG, GIF, WebP or AVIF).");
    if (buf.length > MAX_UPLOAD_BYTES) throw new Error("Image is larger than 10MB.");
    const hash = createHash("sha256").update(buf).digest("hex").slice(0, 32);
    const file = path.join(MEDIA_DIR, `${hash}.${ext}`);
    if (!(await stat(file).then(() => true, () => false))) {
        await mkdir(MEDIA_DIR, { recursive: true });
        await writeFile(file, buf);
    }
    return `/media/${hash}.${ext}`;
}

export function isExpiringNotionUrl(url: string) {
    return /prod-files-secure|secure\.notion-static\.com|s3[.-][a-z0-9-]*\.amazonaws\.com|file\.notion\.so/i.test(url);
}

// Signed URLs change on every sync; key on the path so the same upload maps to the same file.
function stableKey(url: string) {
    try {
        const u = new URL(url);
        return `${u.host}${u.pathname}`;
    } catch {
        return url;
    }
}

export async function mirrorImage(url: string): Promise<string> {
    const hash = createHash("sha256").update(stableKey(url)).digest("hex").slice(0, 32);

    for (const ext of new Set(Object.values(EXT_BY_TYPE))) {
        const existing = path.join(MEDIA_DIR, `${hash}.${ext}`);
        if (await stat(existing).then(() => true, () => false)) return `/media/${hash}.${ext}`;
    }

    const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`Image download failed (${res.status})`);
    const type = res.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    const ext = EXT_BY_TYPE[type];
    if (!ext) throw new Error(`Unsupported image type: ${type || "unknown"}`);
    const body = Buffer.from(await res.arrayBuffer());
    if (body.length > MAX_BYTES) throw new Error("Image larger than 20MB");

    await mkdir(MEDIA_DIR, { recursive: true });
    await writeFile(path.join(MEDIA_DIR, `${hash}.${ext}`), body);
    return `/media/${hash}.${ext}`;
}

// Mirror expiring URLs; leave stable external URLs alone. Falls back to the
// original URL if the download fails so a sync never aborts on one image.
export async function resolveImageUrl(url: string, onError?: (msg: string) => void): Promise<string> {
    if (!url || !isExpiringNotionUrl(url)) return url;
    try {
        return await mirrorImage(url);
    } catch (err) {
        onError?.(err instanceof Error ? err.message : "Image mirror failed");
        return url;
    }
}
