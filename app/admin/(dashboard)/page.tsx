import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { formatRelative } from "@/lib/utils";
import { DeleteButton } from "./delete-button";
import { StatusToggleButton, LockToggleButton, TypeToggleButton, FeaturedToggleButton } from "./toggle-buttons";
import { getFeaturedPostId } from "@/lib/home";
import { isEffectivelyLocked } from "@/lib/post-types";
import * as React from "react";
import {
    FileText, MessageSquare, EyeOff, Shield, Activity,
    BarChart2, Database, TrendingUp, Terminal, BookOpen
} from "lucide-react";
import { AuditTrail } from "./components/audit-trail";
import { ThreatIntel } from "./components/threat-intel";

async function getStats() {
    const [posts, comments, drafts, viewsAggr] = await Promise.all([
        prisma.post.count({ where: { status: "PUBLISHED" } }),
        prisma.comment.count(),
        prisma.post.count({ where: { status: "DRAFT" } }),
        prisma.post.aggregate({ _sum: { views: true } })
    ]);
    return {
        posts,
        comments,
        drafts,
        views: viewsAggr._sum.views || 0
    };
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

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
    const { type: typeParam } = await searchParams;
    const activeTab = TABS.find((t) => t.key === typeParam)?.key ?? "all";
    const [stats, allPosts, featuredId] = await Promise.all([
        getStats().catch(() => ({ posts: 0, comments: 0, drafts: 0, views: 0 })),
        getRecentPosts().catch(() => []),
        getFeaturedPostId().catch(() => null),
    ]);
    const counts: Record<string, number> = {
        all: allPosts.length,
        WRITEUP: allPosts.filter((p) => p.type !== "ARTICLE").length,
        ARTICLE: allPosts.filter((p) => p.type === "ARTICLE").length,
    };
    const posts = activeTab === "all"
        ? allPosts
        : allPosts.filter((p) => (activeTab === "ARTICLE" ? p.type === "ARTICLE" : p.type !== "ARTICLE"));

    return (
        <div className="p-6 md:p-12">
            <div className="max-w-7xl mx-auto space-y-12">
                <header className="mb-12">
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <span className="text-[var(--green)] animate-pulse">$</span> system_dashboard
                    </h1>
                    <p className="mono text-[10px] text-[var(--text-muted)] mt-2 uppercase tracking-widest">
                        // Status: Operational | Environment: Production
                    </p>
                </header>

                <section>
                    <h2 className="text-xl font-bold mono mb-6 flex items-center gap-2">
                        <Activity size={18} className="text-[var(--green)]" /> Operational_Intelligence
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                        <div className="glass p-6 border-l-2 border-l-[var(--green)]">
                            <p className="mono text-[10px] text-[var(--text-dim)] uppercase mb-2">Published</p>
                            <p className="text-4xl font-black mono text-white">{stats.posts}</p>
                        </div>
                        <div className="glass p-6 border-l-2 border-l-[var(--orange)]">
                            <p className="mono text-[10px] text-[var(--text-dim)] uppercase mb-2">Drafts</p>
                            <p className="text-4xl font-black mono text-white">{stats.drafts}</p>
                        </div>
                        <div className="glass p-6 border-l-2 border-l-[var(--blue)]">
                            <p className="mono text-[10px] text-[var(--text-dim)] uppercase mb-2">Total Hits</p>
                            <p className="text-4xl font-black mono text-white">{stats.views.toLocaleString()}</p>
                        </div>
                        <div className="glass p-6 border-l-2 border-l-purple-500">
                            <p className="mono text-[10px] text-[var(--text-dim)] uppercase mb-2">Comments</p>
                            <p className="text-4xl font-black mono text-white">{stats.comments}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div className="h-[400px]">
                            <AuditTrail />
                        </div>
                        <div className="h-[400px]">
                            <React.Suspense fallback={<div className="glass p-6 h-full flex items-center justify-center mono text-[var(--text-muted)] animate-pulse">Establishing uplink to intelligence feeds...</div>}>
                                <ThreatIntel />
                            </React.Suspense>
                        </div>
                    </div>
                </section>

                <section>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 text-2xl font-bold mono ">
                        <h2 className="flex items-center gap-2">
                            <Database size={18} className="text-[var(--green)]" /> Content_Datastore
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            <Link
                                href="/admin/posts/new?type=WRITEUP"
                                className="px-4 py-2.5 bg-[var(--green)] text-black font-bold mono text-xs rounded hover:bg-[var(--green-dim)] transition-colors flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,255,65,0.2)]"
                            >
                                <Terminal size={14} /> New writeup
                            </Link>
                            <Link
                                href="/admin/posts/new?type=ARTICLE"
                                className="px-4 py-2.5 border border-[var(--purple)] text-[var(--purple)] font-bold mono text-xs rounded hover:bg-[rgba(168,85,247,0.1)] transition-colors flex items-center justify-center gap-2"
                            >
                                <BookOpen size={14} /> New article
                            </Link>
                        </div>
                    </div>

                    <div className="flex gap-1 mb-4 border-b border-[var(--border)]" role="tablist">
                        {TABS.map((tab) => (
                            <Link
                                key={tab.key}
                                href={tab.key === "all" ? "/admin" : `/admin?type=${tab.key}`}
                                role="tab"
                                aria-selected={activeTab === tab.key}
                                className={`mono text-xs px-4 py-2.5 -mb-px border-b-2 transition-colors ${activeTab === tab.key ? "border-[var(--green)] text-[var(--green)]" : "border-transparent text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                            >
                                {tab.label} <span className="opacity-60">{counts[tab.key]}</span>
                            </Link>
                        ))}
                    </div>

                    <div className="glass border-[var(--border)] overflow-hidden rounded-xl overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[800px]">
                            <thead>
                                <tr className="bg-[var(--surface-2)] mono text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-bold border-b border-[var(--border)]">
                                    <th className="p-4">Payload_Identifier</th>
                                    <th className="p-4">Status & Security</th>
                                    <th className="p-4 text-right">Metrics</th>
                                    <th className="p-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-subtle)]">
                                {posts.map((post: any) => (
                                    <tr key={post.id} className="hover:bg-[rgba(255,255,255,0.02)] transition-colors group">
                                        <td className="p-4">
                                            <div className="font-bold text-white group-hover:text-[var(--green)] transition-colors truncate max-w-[300px]">
                                                {post.title}
                                            </div>
                                            <div className="mono text-[9px] text-[var(--text-dim)] mt-1">
                                                Deployed: {formatRelative(post.createdAt)}
                                                {post.notionPageId && <span className="ml-2 text-[var(--cyan)]">· Notion</span>}
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-2">
                                                <FeaturedToggleButton id={post.id} isFeatured={post.id === featuredId} isPublished={post.status === "PUBLISHED"} />
                                                <TypeToggleButton id={post.id} type={post.type} />
                                                <StatusToggleButton id={post.id} currentStatus={post.status} />
                                                <LockToggleButton id={post.id} isLocked={post.isLocked} autoLocked={isEffectivelyLocked(post)} />
                                            </div>
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="mono text-[10px] text-[var(--text-muted)] space-y-1">
                                                <div className="flex items-center justify-end gap-1"><BarChart2 size={10} /> {post.views}</div>
                                                <div className="flex items-center justify-end gap-1"><MessageSquare size={10} /> {post._count.comments}</div>
                                            </div>
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex items-center justify-end gap-4">
                                                <Link
                                                    href={`/admin/posts/${post.id}/edit`}
                                                    className="mono text-xs text-[var(--green)] hover:underline"
                                                >
                                                    [EDIT]
                                                </Link>
                                                <DeleteButton id={post.id} />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {posts.length === 0 && (
                            <div className="p-20 text-center mono">
                                <p className="text-[var(--text-muted)] text-sm mb-4">NO_DATA_DISCOVERED</p>
                                <Link href={`/admin/posts/new?type=${activeTab === "ARTICLE" ? "ARTICLE" : "WRITEUP"}`} className="text-[var(--green)] hover:underline underline-offset-4">
                                    &gt; EXECUTE_INITIAL_INJECTION
                                </Link>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}

// FORCE_TURBOPACK_INVALIDATION_FIX_001
