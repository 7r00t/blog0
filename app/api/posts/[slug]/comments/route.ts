import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { notify } from "@/lib/email/server";

const ANONYMOUS_IDENTITIES = [
    "Shadow_Protocol", "Zero_Day_Ghost", "Ghost_in_the_Hub", "Cipher_Operative",
    "Net_Walker", "Root_Access", "Bit_Phantom", "Encryption_Ghost",
    "Kernel_Breaker", "Firewall_Ghost", "Dark_Fiber_Op", "Syntax_Error",
    "Packet_Sniffer", "Logic_Bomb", "Payload_Ghost", "Binary_Specter",
    "Stack_Surfer", "No_Name_Nerd", "Undefined_User", "Random_Root"
];

const CommentSchema = z.object({
    authorName: z.string().trim().max(100).optional(),
    authorEmail: z.union([z.literal(""), z.string().trim().email()]).optional(),
    body: z.string().trim().min(2).max(2000),
    // Bot traps (see comment-form.tsx): a hidden field humans never fill, and the
    // time the form was rendered.
    website: z.string().optional(),
    renderedAt: z.coerce.number().optional(),
});

const SPAM_KEYWORDS = ["[url", "buy now", "click here", "casino", "forex", "crypto giveaway", "viagra"];
const MIN_FILL_MS = 3_000;

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    const { slug } = await params;
    const post = await prisma.post.findUnique({ where: { slug, status: "PUBLISHED" } });
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const comments = await prisma.comment.findMany({
        where: { postId: post.id, approved: true },
        orderBy: { createdAt: "asc" },
        // Never expose commenters' email addresses publicly.
        select: { id: true, authorName: true, body: true, createdAt: true },
    });
    return NextResponse.json({ data: comments });
}

export async function POST(
    req: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    const ip = clientIp(req.headers);
    // Per visitor: 5 comments / 10 min. Site-wide backstop (can't be dodged by
    // faking IP headers): 40 / 10 min.
    const perIp = rateLimit(`comment:ip:${ip}`, 5, 10 * 60_000);
    const global = rateLimit("comment:global", 40, 10 * 60_000);
    if (!perIp.ok || !global.ok) {
        return NextResponse.json(
            { error: "Too many comments — try again in a few minutes." },
            { status: 429, headers: { "Retry-After": String(Math.max(perIp.retryAfterSec, global.retryAfterSec)) } },
        );
    }

    const { slug } = await params;
    const post = await prisma.post.findUnique({ where: { slug, status: "PUBLISHED" } });
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const parsed = CommentSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { website, renderedAt } = parsed.data;
    let { authorName, authorEmail } = parsed.data;
    const commentBody = parsed.data.body;

    // Bots: filled the hidden field or submitted inhumanly fast. Pretend it worked
    // so they don't learn to adapt, but store nothing.
    if (website || (renderedAt && Date.now() - renderedAt < MIN_FILL_MS)) {
        return NextResponse.json({ data: { pending: true } }, { status: 201 });
    }

    const lowerBody = commentBody.toLowerCase();
    if (SPAM_KEYWORDS.some((kw) => lowerBody.includes(kw)) || (lowerBody.match(/https?:\/\//g)?.length ?? 0) > 2) {
        return NextResponse.json({ error: "Comment flagged as spam." }, { status: 400 });
    }

    if (!authorName) {
        const randomIndex = Math.floor(Math.random() * ANONYMOUS_IDENTITIES.length);
        authorName = `${ANONYMOUS_IDENTITIES[randomIndex]}#${Math.floor(100 + Math.random() * 899)}`;
    }
    if (!authorEmail) {
        authorEmail = "anonymous@7r00t.dev";
    }

    // Every comment waits in Admin → Moderation until approved.
    await prisma.comment.create({
        data: { postId: post.id, authorName, authorEmail, body: commentBody, approved: false },
    });
    const name = authorName;
    after(() => notify("comment", `New comment on "${post.title.trim()}"`, [
        `From: ${name}`,
        commentBody.length > 400 ? `${commentBody.slice(0, 400)}…` : commentBody,
        "It stays hidden until you approve it.",
    ], "/admin/comments"));

    return NextResponse.json({ data: { pending: true } }, { status: 201 });
}
