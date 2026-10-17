import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const RATE_LIMIT = new Map<string, { count: number; resetAt: number }>();

const ANONYMOUS_IDENTITIES = [
    "Shadow_Protocol", "Zero_Day_Ghost", "Ghost_in_the_Hub", "Cipher_Operative",
    "Net_Walker", "Root_Access", "Bit_Phantom", "Encryption_Ghost",
    "Kernel_Breaker", "Firewall_Ghost", "Dark_Fiber_Op", "Syntax_Error",
    "Packet_Sniffer", "Logic_Bomb", "Payload_Ghost", "Binary_Specter",
    "Stack_Surfer", "No_Name_Nerd", "Undefined_User", "Random_Root"
];

const CommentSchema = z.object({
    authorName: z.string().max(100).optional(),
    authorEmail: z.string().email().optional(),
    body: z.string().min(2).max(2000),
});

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    const { slug } = await params;
    const post = await prisma.post.findUnique({ where: { slug } });
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const comments = await prisma.comment.findMany({
        where: { postId: post.id, approved: true },
        orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ data: comments });
}

export async function POST(
    req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    // Rate limiting: 50 comments per hour per IP (higher for local dev)
    const ip = req.headers.get("x-forwarded-for") ?? "unknown";
    const isLocal = ip === "127.0.0.1" || ip === "::1" || ip === "localhost" || ip === "unknown";
    const maxPerHour = isLocal ? 500 : 50;

    const now = Date.now();
    const key = `comment:${ip}`;
    const limit = RATE_LIMIT.get(key);

    if (limit && now < limit.resetAt) {
        if (limit.count >= maxPerHour) {
            return NextResponse.json({ error: "Rate limit exceeded. Try again in an hour." }, { status: 429 });
        }
        RATE_LIMIT.set(key, { count: limit.count + 1, resetAt: limit.resetAt });
    } else {
        RATE_LIMIT.set(key, { count: 1, resetAt: now + 3600000 });
    }

    const { slug } = await params;
    const post = await prisma.post.findUnique({ where: { slug, status: "PUBLISHED" } });
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const parsed = CommentSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    let { authorName, authorEmail, body: commentBody } = parsed.data;

    // Handle Anonymous Identity
    if (!authorName?.trim()) {
        const randomIndex = Math.floor(Math.random() * ANONYMOUS_IDENTITIES.length);
        authorName = `${ANONYMOUS_IDENTITIES[randomIndex]}#${Math.floor(100 + Math.random() * 899)}`;
    }
    if (!authorEmail?.trim()) {
        authorEmail = "anonymous@7r00t.dev";
    }

    // Basic spam check
    const spamKeywords = ["http://", "https://", "[url", "buy now", "click here", "casino", "forex"];
    const lowerBody = commentBody.toLowerCase();
    if (spamKeywords.some((kw) => lowerBody.includes(kw))) {
        return NextResponse.json({ error: "Comment flagged as spam." }, { status: 400 });
    }

    const comment = await prisma.comment.create({
        data: { postId: post.id, authorName, authorEmail, body: commentBody },
    });

    return NextResponse.json({ data: comment }, { status: 201 });
}
