import Link from "next/link";

type Stat = { label: string; value: string | number };

export function SectionHero({
    prompt, title, accent, description, stats = [], aside,
}: {
    prompt: string;
    title: string;
    accent: string;
    description: string;
    stats?: Stat[];
    aside?: { href: string; label: string };
}) {
    return (
        <header className="mb-12 md:mb-16">
            <p className="mono text-[11px] tracking-[0.2em] uppercase mb-4" style={{ color: accent }}>$ {prompt}</p>
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                <div className="max-w-2xl">
                    <h1 className="text-4xl md:text-6xl font-black mono uppercase tracking-tighter text-[var(--text)]">
                        {title}<span style={{ color: accent }}>_</span>
                    </h1>
                    <p className="mt-4 text-[var(--text-muted)] leading-relaxed">{description}</p>
                </div>
                {(stats.length > 0 || aside) && (
                    <div className="flex items-end gap-6">
                        {stats.map((s) => (
                            <div key={s.label} className="text-right">
                                <div className="mono text-3xl font-black text-[var(--text)]">{s.value}</div>
                                <div className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)]">{s.label}</div>
                            </div>
                        ))}
                        {aside && (
                            <Link href={aside.href} className="mono text-[11px] uppercase tracking-widest px-3 py-2 rounded border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--cyan)] hover:border-[var(--cyan)] transition-colors whitespace-nowrap">
                                {aside.label} →
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </header>
    );
}
