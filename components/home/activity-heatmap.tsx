import type { HeatDay } from "@/lib/home";

const LEVELS = ["var(--border-subtle)", "color-mix(in srgb, var(--green) 35%, transparent)", "color-mix(in srgb, var(--green) 65%, transparent)", "var(--green)"];

export function ActivityHeatmap({ days }: { days: HeatDay[] }) {
    const weeks: HeatDay[][] = [];
    for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
    const total = days.reduce((n, d) => n + d.count, 0);

    // Month label above the first week that starts in a new month.
    const labels = weeks.map((week, i) => {
        const month = new Date(week[0].date).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
        const prev = i > 0 ? new Date(weeks[i - 1][0].date).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }) : null;
        return month !== prev ? month : "";
    });

    return (
        <div>
            <div className="overflow-x-auto pb-2">
                <div className="inline-flex flex-col gap-1">
                    <div className="flex gap-[3px] pl-0 h-4">
                        {labels.map((label, i) => (
                            <span key={i} className="w-[11px] mono text-[9px] text-[var(--text-dim)] whitespace-nowrap overflow-visible">{label}</span>
                        ))}
                    </div>
                    <div className="flex gap-[3px]" role="img" aria-label={`${total} posts published in the last six months`}>
                        {weeks.map((week, i) => (
                            <div key={i} className="flex flex-col gap-[3px]">
                                {week.map((day) => (
                                    <span
                                        key={day.date}
                                        title={`${day.count} post${day.count === 1 ? "" : "s"} · ${new Date(day.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`}
                                        className="w-[11px] h-[11px] rounded-[2px]"
                                        style={{ background: LEVELS[Math.min(day.count, 3)] }}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4 mono text-[10px] text-[var(--text-dim)]">
                <span>{total} post{total === 1 ? "" : "s"} in the last 6 months</span>
                <span className="flex items-center gap-1">
                    less {LEVELS.map((c) => <span key={c} className="w-[10px] h-[10px] rounded-[2px]" style={{ background: c }} />)} more
                </span>
            </div>
        </div>
    );
}
