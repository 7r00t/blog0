import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const { password } = await req.json();

    const post = await prisma.post.findUnique({
        where: { slug },
        select: { postPasswordHash: true }
    });

    if (!post || !post.postPasswordHash) {
        return NextResponse.json({ error: "Report not found or not password protected" }, { status: 404 });
    }

    const isValid = await bcrypt.compare(password, post.postPasswordHash);

    if (isValid) {
        const cookieStore = await cookies();
        cookieStore.set(`unlocked_${slug}`, "true", { maxAge: 60 * 60 * 24, httpOnly: true });

        const { logActivity } = await import("@/lib/logger");
        await logActivity("UNLOCK_POST", `Unlocked payload: ${slug}`);

        return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid password. Access denied." }, { status: 401 });
}
