import { prisma } from "@/lib/prisma";
import Link from "next/link";
import * as React from "react";
import { Search, Pencil, ExternalLink, Plus } from "lucide-react";
import { formatRelative } from "@/lib/utils";
import { DeleteButton } from "./delete-button";
import { StatusToggleButton, LockToggleButton, TypeToggleButton, FeaturedToggleButton } from "./toggle-buttons";
import { getFeaturedPostId } from "@/lib/home";
import { isEffectivelyLocked } from "@/lib/post-types";
import { AuditTrail } from "./components/audit-trail";
import { ThreatIntel } from "./components/threat-intel";

async function getStats() {
    const [posts, comments, drafts, viewsAggr] = await Promise.all([
        prisma.post.count({ where: { status: "PUBLISHED" } }),
        prisma.comment.count(),
        prisma.post.count({ where: { status: "DRAFT" } }),
        prisma.post.aggregate({ _sum: { views: true } }),
    ]);
    return { posts, comments, drafts, views: viewsAggr._sum.views || 0 };
}

async function getRecentPosts() {
    const posts = await prisma.post.findMany({
        include: { category: true, _count: { select: { comments: true } } },
    });
    // createdAt is TEXT for older rows; sort in JS.
    return posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

const TABS = [
    { key: "all", label: "All" },
    { key: "WRITEUP", label: "Writeups" },
    { key: "ARTICLE", label: "Articles" },
] as const;

const STATUSES = [
    { key: "", label: "Any status" },
    { key: "published", label: "Published" },
    { key: "draft", label: "Drafts" },
    { key: "locked", label: "Locked" },
] as const;

type Search = { type?: string; q?: string; status?: string };

// Builds a dashboard URL that keeps the other filters.
function hrefWith(current: Search, change: Partial<Search>) {
    const params = new URLSearchParams();
    const next = { ...current, ...change };
    if (next.type && next.type !== "all") params.set("type", next.type);
    if (next.q) params.set("q", next.q);
    if (next.status) params.set("status", next.status);
    const qs = params.toString();
    return qs ? `/admin?${qs}` : "/admin";
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
    const search = await searchParams;
    const activeTab = TABS.find((t) => t.key === search.type)?.key ?? "all";
    const query = (search.q ?? "").trim();
    const status = STATUSES.find((s) => s.key === search.status)?.key ?? "";

    const [stats, allPosts, featuredId] = await Promise.all([
        getStats().catch(() => ({ posts: 0, comments: 0, drafts: 0, views: 0 })),
        getRecentPosts().catch(() => []),
        getFeaturedPostId().catch(() => null),
    ]);

    const byType = (p: (typeof allPosts)[number], tab: string) =>
        tab === "all" || (tab === "ARTICLE" ? p.type === "ARTICLE" : p.type !== "ARTICLE");
    const counts: Record<string, number> = {
        all: allPosts.length,
        WRITEUP: allPosts.filter((p) => byType(p, "WRITEUP")).length,
        ARTICLE: allPosts.filter((p) => byType(p, "ARTICLE")).length,
    };
    const posts = allPosts.filter((p) => {
        if (!byType(p, activeTab)) return false;
        if (query && !p.title.toLowerCase().includes(query.toLowerCase())) return false;
        if (status === "published" && p.status !== "PUBLISHED") return false;
        if (status === "draft" && p.status === "PUBLISHED") return false;
        if (status === "locked" && !isEffectivelyLocked(p)) return false;
        return true;
    });
    const filtered = !!query || !!status;

    const STATS = [
        { label: "Published", value: stats.posts },
        { label: "Drafts", value: stats.drafts, href: hrefWith(search, { status: "draft" }) },
        { label: "Total views", value: stats.views.toLocaleString() },
        { label: "Comments", value: stats.comments, href: "/admin/comments" },
    ];

    return (
        <div className="px-5 py-8 md:px-10 md:py-10">
            <div className="max-w-6xl mx-auto">
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                        <p className="text-sm text-[var(--text-muted)] mt-1">Your posts, at a glance.</p>
                    </div>
                    <div className="flex gap-2">
                        <Link
                            href="/admin/posts/new?type=ARTICLE"
                            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[var(--border)] text-sm hover:bg-white/[0.04] transition-colors"
                        >
                            <Plus size={15} /> Article
                        </Link>
                        <Link
                            href="/admin/posts/new?type=WRITEUP"
                            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity"
                        >
                            <Plus size={15} /> Writeup
                        </Link>
                    </div>
                </header>

                {/* Stats */}
                <dl className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {STATS.map((s) => {
                        const body = (
                            <>
                                <dt className="text-sm text-[var(--text-muted)]">{s.label}</dt>
                                <dd className="text-2xl font-semibold mt-1 tabular-nums">{s.value}</dd>
                            </>
                        );
                        const cls = "block rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3.5";
                        return s.href ? (
                            <Link key={s.label} href={s.href} className={`${cls} hover:border-[var(--border)] transition-colors`}>{body}</Link>
                        ) : (
                            <div key={s.label} className={cls}>{body}</div>
                        );
                    })}
                </dl>

                {/* Posts */}
                <section className="mt-10">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)]">
                        <nav className="flex gap-5" role="tablist">
                            {TABS.map((tab) => (
                                <Link
                                    key={tab.key}
                                    href={hrefWith(search, { type: tab.key })}
                                    role="tab"
                                    aria-selected={activeTab === tab.key}
                                    className={`text-sm pb-2.5 -mb-px border-b-2 transition-colors ${activeTab === tab.key ? "border-[var(--text)] text-[var(--text)] font-medium" : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                                >
                                    {tab.label} <span className="text-[var(--text-dim)] tabular-nums">{counts[tab.key]}</span>
                                </Link>
                            ))}
                        </nav>

                        {/* Plain GET form: filters live in the URL, no client JS needed. */}
                        <form action="/admin" className="flex items-center gap-2 pb-2">
                            {activeTab !== "all" && <input type="hidden" name="type" value={activeTab} />}
                            <label className="relative">
                                <span className="sr-only">Search posts</span>
                                <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-dim)]" />
                                <input
                                    type="search"
                                    name="q"
                                    defaultValue={query}
                                    placeholder="Search titles"
                                    className="h-8 w-48 pl-8 pr-2 rounded-md bg-[var(--surface)] border border-[var(--border)] text-sm placeholder:text-[var(--text-dim)] focus:outline-none focus:border-white/25"
                                />
                            </label>
                            <select
                                name="status"
                                defaultValue={status}
                                aria-label="Filter by status"
                                className="h-8 px-2 rounded-md bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text-muted)] focus:outline-none focus:border-white/25"
                            >
                                {STATUSES.map((s) => (
                                    <option key={s.key} value={s.key}>{s.label}</option>
                                ))}
                            </select>
                            <button type="submit" className="h-8 px-3 rounded-md border border-[var(--border)] text-sm hover:bg-white/[0.04] transition-colors">
                                Filter
                            </button>
                        </form>
                    </div>

                    <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] overflow-x-auto">
                        <table className="w-full text-left text-sm min-w-[760px]">
                            <thead>
                                <tr className="text-xs text-[var(--text-dim)] border-b border-[var(--border-subtle)]">
                                    <th className="font-medium px-4 py-2.5 w-8"><span className="sr-only">Featured</span></th>
                                    <th className="font-medium px-2 py-2.5">Title</th>
                                    <th className="font-medium px-4 py-2.5">Type</th>
                                    <th className="font-medium px-4 py-2.5">Status</th>
                                    <th className="font-medium px-4 py-2.5">Access</th>
                                    <th className="font-medium px-4 py-2.5 text-right">Views</th>
                                    <th className="font-medium px-4 py-2.5 text-right">Comments</th>
                                    <th className="px-4 py-2.5"><span className="sr-only">Actions</span></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-subtle)]">
                                {posts.map((post) => (
                                    <tr key={post.id} className="hover:bg-white/[0.02] transition-colors">
                                        <td className="pl-3 pr-0 py-2.5">
                                            <FeaturedToggleButton id={post.id} isFeatured={post.id === featuredId} isPublished={post.status === "PUBLISHED"} />
                                        </td>
                                        <td className="px-2 py-2.5 max-w-[340px]">
                                            <Link href={`/admin/posts/${post.id}/edit`} className="block font-medium truncate hover:underline underline-offset-4 decoration-white/30">
                                                {post.title}
                                            </Link>
                                            <span className="text-xs text-[var(--text-dim)]">
                                                {formatRelative(post.createdAt)}
                                                {post.notionPageId && " · from Notion"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2.5"><TypeToggleButton id={post.id} type={post.type} /></td>
                                        <td className="px-4 py-2.5"><StatusToggleButton id={post.id} currentStatus={post.status} /></td>
                                        <td className="px-4 py-2.5"><LockToggleButton id={post.id} isLocked={post.isLocked} autoLocked={isEffectivelyLocked(post)} /></td>
                                        <td className="px-4 py-2.5 text-right tabular-nums text-[var(--text-muted)]">{post.views.toLocaleString()}</td>
                                        <td className="px-4 py-2.5 text-right tabular-nums text-[var(--text-muted)]">{post._count.comments}</td>
                                        <td className="px-3 py-2.5">
                                            <div className="flex items-center justify-end gap-0.5">
                                                {post.status === "PUBLISHED" && (
                                                    <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" title="View on site" aria-label="View on site" className="p-1.5 rounded-md text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-white/[0.04] transition-colors">
                                                        <ExternalLink size={15} />
                                                    </a>
                                                )}
                                                <Link href={`/admin/posts/${post.id}/edit`} title="Edit" aria-label="Edit" className="p-1.5 rounded-md text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-white/[0.04] transition-colors">
                                                    <Pencil size={15} />
                                                </Link>
                                                <DeleteButton id={post.id} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {posts.length === 0 && (
                            <div className="px-6 py-16 text-center">
                                {filtered ? (
                                    <>
                                        <p className="text-sm text-[var(--text-muted)]">No posts match these filters.</p>
                                        <Link href={hrefWith({ type: search.type }, {})} className="text-sm text-[var(--green)] hover:underline underline-offset-4 mt-2 inline-block">
                                            Clear filters
                                        </Link>
                                    </>
                                ) : (
                                    <>
                                        <p className="text-sm text-[var(--text-muted)]">No posts yet.</p>
                                        <Link href={`/admin/posts/new?type=${activeTab === "ARTICLE" ? "ARTICLE" : "WRITEUP"}`} className="text-sm text-[var(--green)] hover:underline underline-offset-4 mt-2 inline-block">
                                            Write your first {activeTab === "ARTICLE" ? "article" : "writeup"}
                                        </Link>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </section>

                {/* Activity + news */}
                <section className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <AuditTrail />
                    <React.Suspense fallback={<div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-5 h-[360px] text-sm text-[var(--text-dim)]">Loading security news…</div>}>
                        <ThreatIntel />
                    </React.Suspense>
                </section>
            </div>
        </div>
    );
}
