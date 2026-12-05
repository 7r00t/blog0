import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminPage } from "@/components/admin/admin-page";
import { AnalyticsCharts } from "./charts";

async function getAnalyticsData() {
    const [viewsAggr, commentCount, postCount] = await Promise.all([
        prisma.post.aggregate({ _sum: { views: true } }),
        prisma.comment.count(),
        prisma.post.count({ where: { status: "PUBLISHED" } }),
    ]);

    const popular = await prisma.post.findMany({
        orderBy: { views: "desc" },
        take: 5,
        select: { id: true, title: true, views: true, slug: true, category: { select: { name: true } } }
    });

    const recentViews = await prisma.post.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { title: true, views: true, createdAt: true }
    });

    return {
        stats: {
            views: viewsAggr._sum.views || 0,
            comments: commentCount,
            published: postCount,
            commentsPerPost: postCount > 0 ? (commentCount / postCount).toFixed(1) : "0",
        },
        popular,
        chartData: recentViews.map((p: any) => {
            // Axis labels drop the repeated platform prefix; the tooltip shows the full title.
            const short = p.title.replace(/^(HackTheBox|TryHackMe|HTB|THM)\s*[—–:-]\s*/i, "");
            return {
            name: short.length > 22 ? short.slice(0, 21).trimEnd() + "…" : short,
            title: p.title,
            views: p.views ?? 0,
            };
        }),
    };
}

export default async function AnalyticsPage() {
    const data = await getAnalyticsData();

    const stats = [
        { label: "Total views", value: data.stats.views.toLocaleString() },
        { label: "Published posts", value: data.stats.published.toLocaleString() },
        { label: "Comments", value: data.stats.comments.toLocaleString() },
        { label: "Comments per post", value: data.stats.commentsPerPost },
    ];

    return (
        <AdminPage title="Analytics" description="Page views and comments across your posts." width="wide">
            <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {stats.map((s) => (
                        <div key={s.label} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3">
                            <p className="text-xs text-[var(--text-dim)]">{s.label}</p>
                            <p className="text-2xl font-semibold tracking-tight mt-1 tabular-nums">{s.value}</p>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <section className="lg:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
                        <h2 className="font-medium">Views by post</h2>
                        <p className="text-xs text-[var(--text-dim)] mt-0.5 mb-4">Your 10 newest posts, newest first.</p>
                        <AnalyticsCharts data={data.chartData} />
                    </section>

                    <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)]">
                        <h2 className="font-medium px-5 pt-5 pb-3">Most viewed</h2>
                        {data.popular.length === 0 ? (
                            <p className="px-5 pb-5 text-sm text-[var(--text-dim)]">No views yet.</p>
                        ) : (
                            <ol className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
                                {data.popular.map((post: any, i: number) => (
                                    <li key={post.id}>
                                        <Link href={`/admin/posts/${post.id}/edit`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-white/[0.02] transition-colors">
                                            <span className="w-4 text-xs text-[var(--text-dim)] tabular-nums">{i + 1}</span>
                                            <span className="flex-1 min-w-0 text-sm truncate">{post.title}</span>
                                            <span className="text-sm text-[var(--text-muted)] tabular-nums">{post.views.toLocaleString()}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </div>
            </div>
        </AdminPage>
    );
}
