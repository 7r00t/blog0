import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { logActivity } from "@/lib/logger";
import { clientIp, isLimited, rateLimit } from "@/lib/rate-limit";
import { isEffectivelyLocked } from "@/lib/post-types";
import { UNLOCK_MAX_AGE, unlockCookieName, unlockToken } from "@/lib/unlock-token";

const MAX_PER_IP = 10;   // wrong guesses per visitor per post
const MAX_PER_POST = 50; // wrong guesses per post overall (can't be dodged by faking IPs)
const WINDOW_MS = 15 * 60_000;

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const ip = clientIp(req.headers);
    const ipKey = `unlock:${slug}:${ip}`;
    const postKey = `unlock:${slug}`;

    if (isLimited(ipKey, MAX_PER_IP) || isLimited(postKey, MAX_PER_POST)) {
        return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";

    const post = await prisma.post.findUnique({
        where: { slug, status: "PUBLISHED" },
        select: { postPasswordHash: true, isLocked: true, type: true, htbStatus: true },
    });

    if (!post || !isEffectivelyLocked(post) || !post.postPasswordHash) {
        return NextResponse.json({ error: "Report not found or not password protected" }, { status: 404 });
    }

    if (password && (await bcrypt.compare(password, post.postPasswordHash))) {
        const cookieStore = await cookies();
        cookieStore.set(unlockCookieName(slug), unlockToken(slug, post.postPasswordHash), {
            maxAge: UNLOCK_MAX_AGE,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
        });
        await logActivity("UNLOCK_POST", `Unlocked payload: ${slug}`, undefined, ip);
        return NextResponse.json({ success: true });
    }

    rateLimit(ipKey, MAX_PER_IP, WINDOW_MS);
    rateLimit(postKey, MAX_PER_POST, WINDOW_MS);
    return NextResponse.json({ error: "Invalid password. Access denied." }, { status: 401 });
}
