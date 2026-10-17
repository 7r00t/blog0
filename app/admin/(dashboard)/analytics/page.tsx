import { prisma } from "@/lib/prisma";
import { BarChart2, Eye, TrendingUp, Users } from "lucide-react";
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
        select: { title: true, views: true, slug: true, category: { select: { name: true } } }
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
            engagement: postCount > 0 ? (commentCount / postCount).toFixed(2) : 0
        },
        popular,
        chartData: recentViews.reverse().map((p: any) => ({
            name: p.title.substring(0, 10) + "...",
            pv: p.views
        }))
    };
}

export default async function AnalyticsPage() {
    const data = await getAnalyticsData();

    return (
        <div className="p-6 md:p-12">
            <header className="mb-12">
                <h1 className="text-3xl font-bold mono flex items-center gap-3">
                    <span className="text-[var(--green)]">$</span> analytics_engine
                </h1>
                <p className="mono text-xs text-[var(--text-muted)] mt-2">
                    Real-time traffic analysis and content popularity metrics.
                </p>
            </header>

            <div className="space-y-8">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="glass p-4">
                        <div className="flex items-center gap-2 text-[var(--text-dim)] mono text-[10px] uppercase mb-1">
                            <Eye size={12} /> Total Views
                        </div>
                        <div className="text-2xl font-bold mono text-white">{data.stats.views.toLocaleString()}</div>
                    </div>
                    <div className="glass p-4">
                        <div className="flex items-center gap-2 text-[var(--text-dim)] mono text-[10px] uppercase mb-1">
                            <TrendingUp size={12} /> Engagement
                        </div>
                        <div className="text-2xl font-bold mono text-white">{data.stats.engagement}x</div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 glass p-6">
                        <h2 className="text-sm font-bold mono mb-6 flex items-center gap-2 text-[var(--text-muted)] uppercase tracking-widest">
                            <BarChart2 size={14} className="text-[var(--green)]" /> Traffic_Volume
                        </h2>
                        <AnalyticsCharts data={data.chartData} />
                    </div>
                    <div className="glass p-6">
                        <h2 className="text-sm font-bold mono mb-6 flex items-center gap-2 text-[var(--text-muted)] uppercase tracking-widest">
                            <Users size={14} className="text-[var(--green)]" /> Top_Payloads
                        </h2>
                        <div className="space-y-4">
                            {data.popular.map((post: any, i: number) => (
                                <div key={post.slug} className="flex items-center justify-between p-3 bg-[rgba(255,255,255,0.02)] rounded border border-[var(--border)] hover:bg-[rgba(255,255,255,0.05)] transition-all">
                                    <div className="flex items-center gap-4">
                                        <span className="mono text-xs text-[var(--text-dim)]">0{i + 1}</span>
                                        <span className="mono text-xs text-white truncate max-w-[120px]">{post.title}</span>
                                    </div>
                                    <span className="mono text-xs text-[var(--green)]">{post.views}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
