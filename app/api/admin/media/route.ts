import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { logActivity } from "@/lib/logger";
import { MAX_UPLOAD_BYTES, saveUploadedImage } from "@/lib/media";

// Image upload for the post editor (paste / drag-and-drop / file picker).
export async function POST(req: Request) {
    // proxy.ts also guards /api/admin, but don't rely on it alone.
    const session = await auth();
    if (!session || session.user?.role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_UPLOAD_BYTES + 64 * 1024) {
        return NextResponse.json({ error: "Image is larger than 10MB." }, { status: 413 });
    }

    let file: FormDataEntryValue | null;
    try {
        file = (await req.formData()).get("file");
    } catch {
        return NextResponse.json({ error: "Expected a multipart form with a 'file' field." }, { status: 400 });
    }
    if (!(file instanceof File)) {
        return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    try {
        const url = await saveUploadedImage(Buffer.from(await file.arrayBuffer()));
        await logActivity("UPLOAD_IMAGE", `Uploaded image ${url}`, session.user?.id);
        return NextResponse.json({ url }, { status: 201 });
    } catch (err) {
        return NextResponse.json({ error: err instanceof Error ? err.message : "Upload failed." }, { status: 400 });
    }
}
