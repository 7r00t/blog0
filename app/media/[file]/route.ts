import { readFile } from "node:fs/promises";
import path from "node:path";
import { MEDIA_DIR, MEDIA_FILE_RE } from "@/lib/media";

const TYPES: Record<string, string> = {
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    avif: "image/avif",
    svg: "image/svg+xml",
};

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
    const { file } = await params;
    // Strict allowlist: hash-named files only, so no path traversal is possible.
    if (!MEDIA_FILE_RE.test(file)) return new Response("Not found", { status: 404 });

    try {
        const body = await readFile(path.join(MEDIA_DIR, file));
        const ext = file.split(".").pop()!;
        return new Response(new Uint8Array(body), {
            headers: {
                "Content-Type": TYPES[ext],
                // Names are content-addressed, so they never change.
                "Cache-Control": "public, max-age=31536000, immutable",
                "X-Content-Type-Options": "nosniff",
                // Neutralise scripts inside SVGs opened directly.
                "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
            },
        });
    } catch {
        return new Response("Not found", { status: 404 });
    }
}
