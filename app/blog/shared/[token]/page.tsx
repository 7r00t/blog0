import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import { ShieldAlert, Lock } from "lucide-react";
import { CountdownTimer } from "@/components/countdown-timer";
import { SafeMdx } from "@/components/post/safe-mdx";

function BlockedScreen({ icon, title, message }: { icon: React.ReactNode, title: string, message: string }) {
    return (
        <div className="min-h-screen flex items-center justify-center p-6 scanlines">
            <div className="glass p-8 max-w-md w-full border-[var(--red)]">
                <div className="flex flex-col items-center text-center space-y-4">
                    {icon}
                    <h1 className="mono text-xl font-bold text-[var(--red)]">{title}</h1>
                    <p className="mono text-sm text-[var(--text-muted)] leading-relaxed">{message}</p>
                </div>
            </div>
        </div>
    );
}

export default async function SharedDraftPage({ params }: { params: Promise<{ token: string }> }) {
    const { token } = await params;
    const headersList = await headers();
    const ip = headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        headersList.get("x-real-ip") ||
        "Unknown";
    const userAgent = headersList.get("user-agent") || "Unknown";

    // Parameterised lookup (the token comes straight from the URL). Tokens are
    // 64 hex chars, so anything else can't match — skip the query entirely.
    const post = /^[a-f0-9]{32,128}$/i.test(token)
        ? await prisma.post
            .findUnique({
                where: { shareToken: token },
                select: {
                    id: true, title: true, content: true, excerpt: true, readTime: true, coverImage: true, createdAt: true,
                    shareExpiresAt: true, shareMaxViews: true, shareViewCount: true,
                    author: { select: { username: true } },
                    category: { select: { name: true } },
                },
            })
            .catch((e) => {
                console.error("View Shared Post Error:", e);
                return null;
            })
        : null;

    // Not found or revoked
    if (!post || !post.id) {
        return <BlockedScreen
            icon={<Lock className="text-[var(--red)] w-12 h-12 mb-2" />}
            title="ACCESS DENIED"
            message="This secure draft preview link does not exist or has been permanently revoked by the administrator."
        />;
    }

    // Check time expiration
    if (!post.shareExpiresAt || new Date() > new Date(post.shareExpiresAt)) {
        return <BlockedScreen
            icon={<Lock className="text-[var(--red)] w-12 h-12 mb-2" />}
            title="LINK_EXPIRED"
            message="This secure draft preview link has expired. The access token is no longer valid."
        />;
    }

    // Check burn-after-reading view limit
    if (post.shareMaxViews !== null && post.shareMaxViews !== undefined) {
        if (post.shareViewCount >= post.shareMaxViews) {
            return <BlockedScreen
                icon={<Lock className="text-[var(--red)] w-12 h-12 mb-2" />}
                title="VIEW_LIMIT_REACHED"
                message={`This draft preview has reached its maximum view limit (${post.shareMaxViews} view${post.shareMaxViews === 1 ? '' : 's'}). Access has been permanently revoked.`}
            />;
        }
    }

    // Claim a view atomically: the condition and the increment happen in one
    // statement, so two simultaneous visitors can't both slip past the limit.
    const claimed = await prisma.post.updateMany({
        where: {
            id: post.id,
            OR: [{ shareMaxViews: null }, { shareViewCount: { lt: post.shareMaxViews ?? 0 } }],
        },
        data: { shareViewCount: { increment: 1 } },
    });
    if (claimed.count === 0) {
        return <BlockedScreen
            icon={<Lock className="text-[var(--red)] w-12 h-12 mb-2" />}
            title="VIEW_LIMIT_REACHED"
            message="This draft preview has reached its maximum view limit. Access has been permanently revoked."
        />;
    }

    // Access log (parameterised).
    await prisma.shareLinkLog
        .create({ data: { postId: post.id, ip: ip.slice(0, 100), userAgent: userAgent.slice(0, 500) } })
        .catch((e) => console.error("ShareLinkLog error:", e));

    const viewsUsed = (post.shareViewCount || 0) + 1;
    const viewsMax = post.shareMaxViews;

    return (
        <div className="min-h-screen pb-24">
            {/* Warning Banner */}
            <div className="bg-[var(--red)] text-black py-3 px-4 shadow-[0_0_20px_rgba(255,64,64,0.6)] flex flex-wrap items-center justify-center gap-3 sticky top-0 z-50">
                <ShieldAlert size={18} />
                <span className="mono text-xs md:text-sm font-bold tracking-widest uppercase">
                    CONFIDENTIAL DRAFT PREVIEW — DO NOT SHARE
                </span>
                {viewsMax && (
                    <span className="mono text-[10px] bg-black text-white px-2 py-1 rounded border border-[rgba(255,255,255,0.2)]">
                        View {viewsUsed}/{viewsMax}
                    </span>
                )}
            </div>

            <article className="max-w-3xl mx-auto px-6 pt-16">
                <header className="mb-12">
                    <div className="flex items-center gap-3 mb-6 flex-wrap">
                        <span className="px-3 py-1 bg-[rgba(255,255,255,0.05)] border border-[var(--border)] rounded-full text-xs font-medium mono text-[var(--cyan)]">
                            {post.category?.name || "Uncategorized"}
                        </span>
                        <span className="mono text-sm text-[var(--text-muted)]">
                            {new Date(post.createdAt || "").toLocaleDateString()}
                        </span>
                        <span className="mono text-sm text-[var(--text-dim)]">•</span>
                        <span className="mono text-sm text-[var(--text-muted)]">
                            {post.readTime || 5} min read
                        </span>
                        <span className="opacity-50">|</span>
                        <CountdownTimer expiresAt={post.shareExpiresAt} />
                    </div>

                    <h1 className="text-4xl md:text-5xl font-bold mb-6 !leading-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-[var(--text-muted)]">
                        {post.title}
                    </h1>

                    {post.excerpt && (
                        <p className="text-xl text-[var(--text-muted)] leading-relaxed border-l-2 border-[var(--cyan)] pl-4">
                            {post.excerpt}
                        </p>
                    )}

                    <div className="mt-8 flex items-center gap-4 border-t border-[var(--border)] pt-8">
                        <div className="w-10 h-10 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center">
                            <span className="mono text-sm text-[var(--cyan)] font-bold">
                                {(post.author?.username || "A")[0].toUpperCase()}
                            </span>
                        </div>
                        <div>
                            <div className="mono text-sm font-bold text-[var(--cyan)]">
                                {post.author?.username || "Author"}
                            </div>
                            <div className="mono text-xs text-[var(--text-dim)]">System Operator</div>
                        </div>
                    </div>
                </header>

                <div className="prose prose-hacker max-w-none">
                    <SafeMdx source={post.content || "_No content provided._"} />
                </div>
            </article>

            {/* Watermark Footer */}
            <footer className="mt-16 border-t border-[rgba(255,64,64,0.2)] py-4 px-6 max-w-3xl mx-auto">
                <p className="mono text-[10px] text-[rgba(255,64,64,0.5)] text-center select-none">
                    DRAFT ACCESS LOG · Session: {ip} · {new Date().toISOString()} · Token: {token.substring(0, 8)}...
                </p>
            </footer>
        </div>
    );
}
