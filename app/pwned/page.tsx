import type { Metadata } from "next";
import Link from "next/link";
import { Award, Bug, Lock, Skull, Terminal } from "lucide-react";
import { getPwnedBoxes, getSiteConfig, type PwnedBox } from "@/lib/pwned";

export const metadata: Metadata = {
    title: "Pwned Log",
    description: "Every machine rooted and documented — difficulty, OS, CVEs and certifications.",
    alternates: { canonical: "/pwned" },
};

const DIFFICULTY_COLOR: Record<string, string> = {
    Easy: "var(--green)",
    Medium: "var(--orange)",
    Hard: "var(--red)",
    Insane: "var(--purple)",
};

function countBy(boxes: PwnedBox[], key: (b: PwnedBox) => string | null) {
    const counts = new Map<string, number>();
    for (const b of boxes) {
        const k = key(b) ?? "Unknown";
        counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return counts;
}

function groupByMonth(boxes: PwnedBox[]) {
    const groups: { label: string; boxes: PwnedBox[] }[] = [];
    for (const box of boxes) {
        const label = box.date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
        const last = groups[groups.length - 1];
        if (last?.label === label) last.boxes.push(box);
        else groups.push({ label, boxes: [box] });
    }
    return groups;
}

export default async function PwnedPage() {
    const [boxes, config] = await Promise.all([getPwnedBoxes(), getSiteConfig()]);
    const cves = new Set(boxes.flatMap((b) => b.cves));
    const byDifficulty = countBy(boxes, (b) => b.difficulty);
    const byOs = countBy(boxes, (b) => b.os);
    const difficulties = ["Easy", "Medium", "Hard", "Insane"].filter((d) => byDifficulty.has(d));
    const unknownDifficulty = byDifficulty.get("Unknown") ?? 0;

    const tiles = [
        { label: "Boxes_Rooted", value: boxes.length, icon: <Skull size={16} />, color: "var(--green)" },
        { label: "CVEs_Exploited", value: cves.size, icon: <Bug size={16} />, color: "var(--red)" },
        { label: "Linux", value: byOs.get("Linux") ?? 0, icon: <Terminal size={16} />, color: "var(--cyan)" },
        { label: "Windows", value: (byOs.get("Windows") ?? 0) + (byOs.get("Windows AD") ?? 0), icon: <Terminal size={16} />, color: "var(--blue)" },
    ];

    return (
        <div className="max-w-5xl mx-auto px-6 pt-28 pb-24">
            <header className="mb-12">
                <div className="flex items-center gap-3 mb-3">
                    <span className="h-[1px] w-8 bg-[var(--cyan)]" />
                    <span className="mono text-[10px] text-[var(--cyan)] tracking-[0.2em] uppercase font-bold">Operator_Record // {config.motto}</span>
                </div>
                <h1 className="text-4xl md:text-6xl font-black mono text-[var(--text)] uppercase tracking-tighter">
                    Pwned<span className="text-[var(--green)]">_</span>Log
                </h1>
                <p className="mono text-sm text-[var(--text-muted)] mt-4 max-w-2xl">
                    Every machine rooted and written up, newest first. Click a box to read the full attack chain.
                </p>
            </header>

            <section aria-label="Stats" className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {tiles.map((t) => (
                    <div key={t.label} className="glass rounded-xl p-5 border border-[var(--border)]">
                        <div className="flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[var(--text-dim)]" style={{ color: t.color }}>
                            {t.icon} {t.label}
                        </div>
                        <div className="mono text-4xl font-black text-[var(--text)] mt-3">{t.value}</div>
                    </div>
                ))}
            </section>

            {boxes.length > 0 && (
                <section aria-label="Difficulty split" className="glass rounded-xl p-5 border border-[var(--border)] mb-16">
                    <div className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] mb-3">Difficulty_Distribution</div>
                    <div className="flex h-3 rounded-full overflow-hidden bg-[var(--border-subtle)] gap-[2px]">
                        {difficulties.map((d) => (
                            <div key={d} style={{ flexGrow: byDifficulty.get(d), background: DIFFICULTY_COLOR[d] }} title={`${d}: ${byDifficulty.get(d)}`} />
                        ))}
                        {unknownDifficulty > 0 && <div style={{ flexGrow: unknownDifficulty }} className="bg-[var(--text-dim)] opacity-40" title={`Unrated: ${unknownDifficulty}`} />}
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3">
                        {difficulties.map((d) => (
                            <span key={d} className="mono text-[11px] flex items-center gap-2 text-[var(--text-muted)]">
                                <span className="w-2 h-2 rounded-full" style={{ background: DIFFICULTY_COLOR[d] }} />
                                {d} <span className="text-[var(--text)] font-bold">{byDifficulty.get(d)}</span>
                            </span>
                        ))}
                        {unknownDifficulty > 0 && (
                            <span className="mono text-[11px] flex items-center gap-2 text-[var(--text-muted)]">
                                <span className="w-2 h-2 rounded-full bg-[var(--text-dim)] opacity-40" />
                                Unrated <span className="text-[var(--text)] font-bold">{unknownDifficulty}</span>
                            </span>
                        )}
                    </div>
                </section>
            )}

            <section aria-label="Timeline" className="mb-20">
                <h2 className="mono text-xl font-bold text-[var(--cyan)] uppercase tracking-tight mb-8 flex items-center gap-3">
                    <span className="w-1.5 h-1.5 bg-[var(--cyan)]" /> Timeline
                </h2>
                {boxes.length === 0 && <p className="mono text-sm text-[var(--text-dim)]">No machines logged yet.</p>}
                <div className="space-y-10">
                    {groupByMonth(boxes).map((group) => (
                        <div key={group.label}>
                            <div className="mono text-[11px] uppercase tracking-[0.2em] text-[var(--text-dim)] mb-4">{group.label}</div>
                            <ol className="relative border-l border-[var(--border)] ml-2 space-y-3">
                                {group.boxes.map((box) => (
                                    <li key={box.slug} className="pl-6 relative">
                                        <span
                                            className="absolute -left-[5px] top-5 w-2.5 h-2.5 rounded-full"
                                            style={{ background: box.difficulty ? DIFFICULTY_COLOR[box.difficulty] : "var(--text-dim)" }}
                                        />
                                        <Link
                                            href={`/blog/${box.slug}`}
                                            className="group glass rounded-lg px-4 py-3 border border-[var(--border-subtle)] hover:border-[var(--cyan)] transition-colors flex flex-wrap items-center gap-x-4 gap-y-2"
                                        >
                                            <span className="mono font-bold text-[var(--text)] group-hover:text-[var(--cyan)] uppercase">{box.name}</span>
                                            <span className="flex flex-wrap gap-2">
                                                {box.platform && <Badge color="var(--cyan)">{box.platform}</Badge>}
                                                {box.difficulty && <Badge color={DIFFICULTY_COLOR[box.difficulty]}>{box.difficulty}</Badge>}
                                                {box.os && <Badge color="var(--text-muted)">{box.os}</Badge>}
                                                {box.season && <Badge color="var(--purple)">S{box.season}</Badge>}
                                                {box.cves.length > 0 && <Badge color="var(--red)">{box.cves.length} CVE</Badge>}
                                            </span>
                                            <span className="ml-auto mono text-[10px] text-[var(--text-dim)] flex items-center gap-2">
                                                {box.isLocked && <Lock size={11} className="text-[var(--orange)]" />}
                                                {box.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    ))}
                </div>
            </section>

            {config.certs?.length > 0 && (
                <section aria-label="Certifications">
                    <h2 className="mono text-xl font-bold text-[var(--cyan)] uppercase tracking-tight mb-8 flex items-center gap-3">
                        <span className="w-1.5 h-1.5 bg-[var(--cyan)]" /> Certifications
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {config.certs.map((cert: { name: string; full: string; color: string; url?: string }) => {
                            const body = (
                                <>
                                    <Award size={22} style={{ color: cert.color }} className="shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                        <div className="mono font-black uppercase" style={{ color: cert.color }}>{cert.name}</div>
                                        <div className="mono text-[11px] text-[var(--text-muted)] mt-1">{cert.full}</div>
                                        {cert.url && <div className="mono text-[10px] text-[var(--cyan)] mt-2">Verify credential ↗</div>}
                                    </div>
                                </>
                            );
                            const className = "glass rounded-xl p-5 border border-[var(--border-subtle)] flex items-start gap-4";
                            return cert.url ? (
                                <a key={cert.name} href={cert.url} target="_blank" rel="noopener noreferrer" className={`${className} hover:border-[var(--cyan)] transition-colors`}>{body}</a>
                            ) : (
                                <div key={cert.name} className={className}>{body}</div>
                            );
                        })}
                    </div>
                </section>
            )}
        </div>
    );
}

function Badge({ color, children }: { color: string; children: React.ReactNode }) {
    return (
        <span className="mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border" style={{ color, borderColor: `color-mix(in srgb, ${color} 40%, transparent)` }}>
            {children}
        </span>
    );
}
