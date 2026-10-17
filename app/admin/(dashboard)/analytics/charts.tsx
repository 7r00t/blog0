"use client";

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export function AnalyticsCharts({ data }: { data: any[] }) {
    return (
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
                <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--green)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--green)" stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                    dataKey="name"
                    stroke="var(--text-dim)"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--text-dim)' }}
                />
                <YAxis
                    stroke="var(--text-dim)"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--text-dim)' }}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: '4px',
                        fontSize: '10px',
                        fontFamily: 'monospace',
                        color: 'var(--text)'
                    }}
                    itemStyle={{ color: 'var(--green)' }}
                />
                <Area
                    type="monotone"
                    dataKey="views"
                    stroke="var(--green)"
                    fillOpacity={1}
                    fill="url(#colorViews)"
                    strokeWidth={2}
                    animationDuration={1500}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}
