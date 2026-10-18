import { cache } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { Lock } from "lucide-react";
import { cookies } from "next/headers";
import { UnlockForm } from "./unlock-form";
import { PostHeader } from "./post-header";
import { ArticleHeader } from "./article-header";
import Link from "next/link";
import { POST_TYPE_META, isEffectivelyLocked } from "@/lib/post-types";
import { isValidUnlock, unlockCookieName } from "@/lib/unlock-token";
import { PostComments } from "./post-comments";
import { SupportBox } from "@/components/support/support-box";
import { SafeMdx } from "@/components/post/safe-mdx";
import { TableOfContents } from "@/components/post/table-of-contents";
import { ReadingProgress } from "@/components/post/reading-progress";
import { BoxIntelCard } from "@/components/post/box-intel-card";
import { PostNav } from "@/components/post/post-nav";
import { deriveAttackPath, deriveBoxIntel, lockedSafeMarkdown, postDescription, publicTags } from "@/lib/box-intel";

const CONTENT_ID = "post-content";

const LOCKED_PLACEHOLDER = `## Reconnaissance

Initial enumeration of the target revealed several exposed services worth a closer look.

    nmap -sC -sV -p- --min-rate 5000 -oN scans/full.txt TARGET

## Foothold

The exposed service was fingerprinted and a working exploitation path identified.

## Privilege Escalation

Local enumeration surfaced a misconfiguration leading to full system compromise.`;

type Props = { params: Promise<{ slug: string }> };

async function getPost(slug: string, isAdmin = false) {
    const post = await prisma.post.findUnique({
        where: isAdmin ? { slug } : { slug, status: "PUBLISHED" },
        include: {
            author: { select: { username: true, image: true } },
            category: true,
            tags: { include: { tag: true } },
            // No authorEmail: commenters' addresses never leave the server.
            comments: { where: { approved: true }, orderBy: { createdAt: "asc" }, select: { id: true, authorName: true, body: true, createdAt: true } },
        },
    });
    if (post && post.status === "PUBLISHED") {
        await prisma.post.update({ where: { id: post.id }, data: { views: { increment: 1 } } });
    }
    return post;
}

// Separate from getPost so building metadata doesn't count as a view.
const getPostMeta = cache((slug: string) =>
    prisma.post.findUnique({
        where: { slug, status: "PUBLISHED" },
        select: {
            title: true, excerpt: true, content: true, isLocked: true, type: true, createdAt: true, updatedAt: true,
            platform: true, htbSeason: true, htbStatus: true, tags: { select: { tag: { select: { name: true } } } },
        },
    }),
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const post = await getPostMeta(slug);
    if (!post) return { title: "Not Found" };
    const title = post.title.trim();
    const description = postDescription({ ...post, isLocked: isEffectivelyLocked(post) });
    return {
        title,
        description,
        alternates: { canonical: `/blog/${slug}` },
        keywords: publicTags(post.tags, isEffectivelyLocked(post)).map((t) => t.tag.name),
        openGraph: {
            type: "article",
            title,
            description,
            url: `/blog/${slug}`,
            publishedTime: post.createdAt.toISOString(),
            modifiedTime: post.updatedAt.toISOString(),
            tags: publicTags(post.tags, isEffectivelyLocked(post)).map((t) => t.tag.name),
        },
        twitter: { card: "summary_large_image", title, description },
    };
}

// createdAt is stored as TEXT in SQLite for older rows, so date filters in SQL
// (`lt`/`gt`) misbehave. The post list is small — order it in JS instead.
async function getNeighbors(slug: string, type: string) {
    const posts = await prisma.post.findMany({
        where: { status: "PUBLISHED", type },
        select: { slug: true, title: true, createdAt: true },
    });
    posts.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const i = posts.findIndex((p) => p.slug === slug);
    if (i === -1) return { prev: null, next: null };
    return { prev: posts[i - 1] ?? null, next: posts[i + 1] ?? null };
}

export default async function PostPage({ params }: Props) {
    const { slug } = await params;
    const session = await auth();
    const isAdmin = session?.user?.role === "ADMIN";
    const post = await getPost(slug, isAdmin);
    if (!post) notFound();
    // Locked = lock switch on, or a writeup for a still-ACTIVE machine.
    const locked = isEffectivelyLocked(post);
    const cookieStore = await cookies();
    // Signed cookie set by /api/blog/[slug]/unlock — a hand-made one won't verify.
    const isUnlocked = locked && isValidUnlock(cookieStore.get(unlockCookieName(slug))?.value, slug, post.postPasswordHash);

    const requiresPassword = locked && !!post.postPasswordHash && !isUnlocked;
    const contentVisible = !locked || isUnlocked;

    const isArticle = post.type === "ARTICLE";
    const section = POST_TYPE_META[isArticle ? "ARTICLE" : "WRITEUP"];
    // While locked, CVEs and the attack path stay hidden — they are the spoiler.
    const intel = deriveBoxIntel(post, { includeContent: contentVisible, hideSensitive: !contentVisible });
    // Stage details (e.g. "Foothold — ESC13 ADCS Abuse") would leak locked content.
    const attackPath = contentVisible ? deriveAttackPath(post.content) : [];
    const visibleTags = publicTags(post.tags, !contentVisible);
    const { prev, next } = await getNeighbors(post.slug, post.type);
    const title = post.title.trim();

    return (
        <div className="max-w-6xl mx-auto px-6 pt-28 pb-24">
            {contentVisible && <ReadingProgress targetId={CONTENT_ID} />}

            <div className="max-w-4xl">
                <nav aria-label="Breadcrumb" className="mb-8 mono text-[11px] uppercase tracking-widest text-[var(--text-dim)] flex items-center gap-2 min-w-0">
                    <Link href={section.href} className="hover:text-[var(--cyan)] transition-colors shrink-0">← {section.plural}</Link>
                    <span aria-hidden>/</span>
                    <span className="truncate text-[var(--text-muted)]">{title}</span>
                </nav>
                {isAdmin && post.status === "DRAFT" && (
                    <div className="mb-6 px-4 py-3 bg-[rgba(255,165,0,0.08)] border border-[rgba(255,165,0,0.4)] rounded flex items-center justify-between gap-4">
                        <span className="mono text-xs text-[#ff8c00] font-bold uppercase tracking-widest">⚠ Draft Preview — Not visible to the public</span>
                        <a href={`/admin/posts/${post.id}/edit`} className="mono text-[10px] px-3 py-1.5 border border-[rgba(255,165,0,0.4)] text-[#ff8c00] rounded hover:bg-[rgba(255,165,0,0.1)] transition-colors uppercase tracking-widest font-bold">Edit Post →</a>
                    </div>
                )}
                {isArticle ? (
                    <ArticleHeader post={{ ...post, title, author: { username: post.author.username ?? "7r00t" } }} />
                ) : (
                    <>
                        <PostHeader post={{ ...post, tags: visibleTags, title, author: { username: post.author.username ?? "7r00t" } }} intel={intel} />
                        <BoxIntelCard intel={intel} attackPath={attackPath} redacted={!contentVisible} />
                    </>
                )}
            </div>

            {locked && (
                <div className="max-w-4xl space-y-12">
                    {/* Sanitized Intel Briefing Zone */}
                    <div className="glass p-8 border-l-4 border-l-[var(--cyan)] bg-[rgba(0,245,255,0.02)] relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                            <Lock size={120} className="text-[var(--cyan)]" />
                        </div>
                        <div className="flex items-center gap-2 mb-6">
                            <span className="w-2 h-2 rounded-full bg-[var(--cyan)] animate-pulse shadow-[0_0_10px_var(--cyan)]"></span>
                            <span className="mono text-[10px] text-[var(--cyan)] font-black uppercase tracking-[0.2em]">Intel_Briefing // [Non-Sensitive_Target_Intel]</span>
                        </div>

                        <div className="prose prose-hacker max-w-none relative z-10">
                            <SafeMdx source={lockedSafeMarkdown(post.excerpt || post.content.split("##")[0].trim())} />
                        </div>

                        {!isUnlocked && (
                            <div className="mt-10 pt-6 border-t border-[rgba(0,245,255,0.1)] flex flex-wrap items-center justify-between gap-4 mono text-[10px] uppercase tracking-[0.1em]">
                                <div className="flex items-center gap-3 bg-[rgba(0,0,0,0.4)] px-4 py-2 rounded-full border border-[rgba(0,245,255,0.1)] shadow-inner">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--cyan)] animate-pulse shadow-[0_0_5px_var(--cyan)]" />
                                    <span className="text-[var(--text-muted)]">Bitstream_Status:</span>
                                    <span className="text-white font-black">Partially_Decrypted</span>
                                </div>
                                <div className="flex items-center gap-2 text-[var(--cyan)] font-black animate-pulse bg-[rgba(0,245,255,0.05)] px-4 py-2 rounded-lg border border-[rgba(0,245,255,0.1)]">
                                    Ready_For_Full_Decryption_Uplink
                                    <span className="text-xs">→</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {!isUnlocked && (
                        <div className="relative">
                            <div className="select-none pointer-events-none opacity-10 blur-2xl overflow-hidden max-h-[300px] mask-gradient-b grayscale" aria-hidden>
                                <article className="prose prose-hacker max-w-none">
                                    {/* Decorative only: never put real locked content here — CSS blur doesn't hide it from view-source. */}
                                    <SafeMdx source={LOCKED_PLACEHOLDER} plugins={false} />
                                </article>
                            </div>

                            <div className="relative z-10 -mt-32 pb-12">
                                {requiresPassword ? (
                                    <UnlockForm slug={slug} />
                                ) : (
                                    <div className="glass p-12 text-center border-[rgba(255,64,64,0.2)] bg-[rgba(255,64,64,0.02)] max-w-2xl mx-auto shadow-[0_0_50px_rgba(255,64,64,0.1)]">
                                        <Lock size={48} className="mx-auto text-[var(--red)] mb-6 opacity-80" />
                                        <h2 className="text-3xl font-black mono text-[var(--red)] mb-4 uppercase tracking-tighter">Access_Restricted</h2>
                                        <p className="mono text-[var(--text-muted)] text-sm mb-6 max-w-lg mx-auto leading-relaxed">
                                            {isArticle
                                                ? "This article is restricted for now. Check back soon."
                                                : "Payload decryption is currently prohibited. Detailed exploitation paths are hidden until the target environment retires or system authorization is granted."}
                                        </p>
                                        <div className="inline-block px-4 py-1 rounded border border-[var(--red)] text-[var(--red)] mono text-[10px] font-bold animate-pulse">[ AUTHORIZED_PERSONNEL_ONLY ]</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {contentVisible ? (
                <div className="xl:grid xl:grid-cols-[minmax(0,56rem)_14rem] xl:gap-12">
                    <aside className="xl:col-start-2 xl:row-start-1">
                        <TableOfContents targetId={CONTENT_ID} />
                    </aside>
                    <div className="min-w-0 xl:col-start-1 xl:row-start-1">
                        <article id={CONTENT_ID} className="prose prose-hacker max-w-none">
                            <div className="flex items-center gap-2 mb-8 opacity-50 mono text-[10px] uppercase tracking-widest text-[var(--green)]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse"></span>
                                Authorization_Confirmed // Decrypted_Payload_Stream
                            </div>
                            <SafeMdx source={post.content} />
                        </article>
                        <PostNav prev={prev} next={next} noun={section.label} />
                        <SupportBox noun={isArticle ? "article" : "writeup"} />
                        <PostComments comments={post.comments} postId={post.id} slug={slug} />
                    </div>
                </div>
            ) : (
                <div className="max-w-4xl">
                    <PostNav prev={prev} next={next} noun={section.label} />
                </div>
            )}
        </div>
    );
}
