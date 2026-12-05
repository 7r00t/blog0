"use client";

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

type Row = { name: string; title: string; views: number };

function ViewsTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
    if (!active || !payload?.length) return null;
    const row = payload[0].payload;
    return (
        <div className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs shadow-lg">
            <p className="text-[var(--text)] max-w-[260px]">{row.title}</p>
            <p className="text-[var(--text-muted)] mt-0.5">{row.views.toLocaleString()} views</p>
        </div>
    );
}

// Views per post, one bar each (newest post first).
export function AnalyticsCharts({ data }: { data: Row[] }) {
    if (data.length === 0) {
        return <p className="text-sm text-[var(--text-dim)] py-10 text-center">No posts yet.</p>;
    }
    return (
        <div style={{ height: Math.max(160, data.length * 34) }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap={8}>
                    <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.06)" />
                    <XAxis
                        type="number"
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                        fontSize={11}
                        tick={{ fill: "var(--text-dim)" }}
                    />
                    <YAxis
                        type="category"
                        dataKey="name"
                        width={170}
                        tickLine={false}
                        axisLine={false}
                        fontSize={12}
                        tick={{ fill: "var(--text-muted)" }}
                    />
                    <Tooltip content={<ViewsTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                    <Bar dataKey="views" fill="var(--green)" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
