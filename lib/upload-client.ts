// Browser-side helper for the admin image upload endpoint.
// Keep the limit in sync with MAX_UPLOAD_BYTES in lib/media.ts (server).
const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"];

export const IMAGE_ACCEPT = ACCEPTED.join(",");

export function isUploadableImage(file: File) {
    return ACCEPTED.includes(file.type);
}

export async function uploadImage(file: File): Promise<string> {
    if (!isUploadableImage(file)) throw new Error(`${file.name || "File"}: only PNG, JPG, GIF, WebP or AVIF images can be uploaded.`);
    if (file.size > MAX_BYTES) throw new Error(`${file.name || "Image"} is larger than 10MB.`);

    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/admin/media", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || `Upload failed (${res.status}).`);
    return data.url as string;
}

export function imageFilesFrom(list: FileList | null | undefined) {
    return Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
}
