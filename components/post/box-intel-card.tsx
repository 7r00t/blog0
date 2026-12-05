import { Lock, ShieldCheck, Skull } from "lucide-react";
import { STAGE_LABELS, type AttackStep, type BoxIntel } from "@/lib/box-intel";

const DIFFICULTY_COLOR: Record<string, string> = {
    Easy: "var(--green)",
    Medium: "var(--orange)",
    Hard: "var(--red)",
    Insane: "var(--purple)",
};

function Field({ label, value, color }: { label: string; value: string | null; color?: string }) {
    return (
        <div className="space-y-1 min-w-0">
            <span className="mono text-[9px] text-[var(--text-dim)] uppercase tracking-widest block">{label}</span>
            <span className="mono text-xs font-bold uppercase truncate block" style={{ color: value ? color ?? "var(--text)" : "var(--text-dim)" }}>
                {value ?? "—"}
            </span>
        </div>
    );
}

export function BoxIntelCard({ intel, attackPath, redacted = false }: { intel: BoxIntel; attackPath: AttackStep[]; redacted?: boolean }) {
    const hasIntel = intel.platform || intel.difficulty || intel.os || intel.season || intel.cves.length > 0;
    if (!hasIntel && attackPath.length < 2 && !redacted) return null;

    return (
        <section aria-label="Target intel" className="mb-12 glass rounded-xl border border-[var(--border-cyan)] overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-[var(--border-cyan)] bg-[rgba(0,245,255,0.03)]">
                <span className="mono text-[10px] text-[var(--cyan)] font-black uppercase tracking-[0.2em]">Box info</span>
                <span className="mono text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 px-2 py-1 rounded border border-[var(--green)] text-[var(--green)] shadow-[0_0_12px_var(--green-glow)]">
                    <Skull size={12} /> Pwned
                </span>
            </div>

            <div className={`grid grid-cols-2 gap-4 p-5 ${intel.status ? "sm:grid-cols-5" : "sm:grid-cols-4"}`}>
                <Field label="Platform" value={intel.platform} color="var(--cyan)" />
                <Field label="Difficulty" value={intel.difficulty} color={intel.difficulty ? DIFFICULTY_COLOR[intel.difficulty] : undefined} />
                <Field label="OS" value={intel.os} />
                <Field label="Season" value={intel.season ? `S${intel.season}` : null} />
                {intel.status && (
                    <Field
                        label="Status"
                        value={intel.status}
                        color={intel.status === "ACTIVE" ? "var(--red)" : "var(--green)"}
                    />
                )}
            </div>

            {redacted && (
                <div className="mx-5 mb-5 rounded-lg border border-dashed border-[rgba(255,140,0,0.35)] bg-[rgba(255,140,0,0.04)] px-4 py-3 flex items-start gap-3">
                    <Lock size={14} className="text-[var(--orange)] shrink-0 mt-0.5" />
                    <div className="mono text-[10px] leading-relaxed">
                        <span className="block text-[var(--orange)] font-black uppercase tracking-widest">CVEs &amp; attack path classified</span>
                        <span className="block text-[var(--text-muted)] mt-1">
                            Vulnerabilities and the exploitation chain are hidden while this writeup is locked.
                        </span>
                    </div>
                </div>
            )}

            {intel.cves.length > 0 && (
                <div className="px-5 pb-5 flex flex-wrap items-center gap-2">
                    <span className="mono text-[9px] text-[var(--text-dim)] uppercase tracking-widest mr-1">CVEs</span>
                    {intel.cves.map((cve) => (
                        <a
                            key={cve}
                            href={`https://nvd.nist.gov/vuln/detail/${cve}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mono text-[10px] px-2 py-0.5 rounded border border-[rgba(255,64,64,0.35)] text-[var(--red)] hover:bg-[rgba(255,64,64,0.08)] transition-colors"
                        >
                            {cve}
                        </a>
                    ))}
                </div>
            )}

            {attackPath.length >= 2 && (
                <div className="px-5 py-4 border-t border-[var(--border-subtle)]">
                    <span className="mono text-[9px] text-[var(--text-dim)] uppercase tracking-widest block mb-3">Attack path</span>
                    <ol className="flex flex-col sm:flex-row sm:items-stretch gap-2">
                        {attackPath.map((step, i) => (
                            <li key={step.stage} className="flex sm:flex-1 items-stretch gap-2 min-w-0">
                                <a href={`#${step.anchor}`} className="flex-1 min-w-0 rounded-lg border border-[var(--border)] bg-[rgba(0,255,65,0.03)] px-3 py-2 hover:border-[var(--green)] transition-colors">
                                    <span className="mono text-[9px] text-[var(--text-dim)] block">0{i + 1}</span>
                                    <span className="mono text-[11px] font-black uppercase text-[var(--green)] block">{STAGE_LABELS[step.stage]}</span>
                                    {step.detail && (
                                        <span className="mono text-[10px] text-[var(--text-muted)] block truncate" title={step.detail}>
                                            {step.detail}
                                        </span>
                                    )}
                                </a>
                                {i < attackPath.length - 1 && (
                                    <span className="mono text-[var(--cyan)] text-xs shrink-0 self-center hidden sm:block" aria-hidden>→</span>
                                )}
                            </li>
                        ))}
                        <li className="flex items-center shrink-0">
                            <span className="mono text-[10px] font-black uppercase flex items-center gap-1 text-[var(--cyan)] px-2">
                                <ShieldCheck size={14} /> Root
                            </span>
                        </li>
                    </ol>
                </div>
            )}
        </section>
    );
}
