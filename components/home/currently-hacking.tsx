/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowUpRight, Lock, Radio } from "lucide-react";
import type { HackingCard } from "@/lib/currently-hacking";

type Props = { label: string; title: string; subtitle: string; cards: HackingCard[] };

// Stable hue per box name so initials avatars stay the same colour across visits.
function hue(name: string) {
    let h = 0;
    for (const ch of name.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return h;
}

function Avatar({ card }: { card: HackingCard }) {
    const h = hue(card.name);
    return (
        <div className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-white/10 transition-transform duration-500 group-hover:scale-105">
            {card.image ? (
                <img src={card.image} alt="" className="w-full h-full object-cover" loading="lazy" />
            ) : (
                <div
                    className="w-full h-full flex items-center justify-center mono font-black text-lg text-white"
                    style={{ background: `linear-gradient(135deg, hsl(${h} 70% 38%), hsl(${(h + 50) % 360} 80% 22%))` }}
                >
                    {card.name.slice(0, 2).toUpperCase()}
                </div>
            )}
            {/* live pulse */}
            <span className="absolute top-1 right-1 flex w-2.5 h-2.5" aria-hidden>
                <span className="absolute inline-flex w-full h-full rounded-full bg-[var(--red)] opacity-75 animate-ping" />
                <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-[var(--red)] border border-black/40" />
            </span>
        </div>
    );
}

function Card({ card }: { card: HackingCard }) {
    const body = (
        <>
            {/* scan sweep on hover */}
            <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-[rgba(255,64,64,0.08)] to-transparent -skew-x-12 opacity-0 group-hover:opacity-100 group-hover:translate-x-[300%] transition-all duration-1000" aria-hidden />
            <Avatar card={card} />
            <div className="min-w-0 flex-1">
                <h3 className="mono text-lg md:text-xl font-black uppercase tracking-tight text-[var(--text)] truncate group-hover:text-[var(--red)] transition-colors">
                    {card.name}
                </h3>
                {card.href ? (
                    card.locked ? (
                        <span className="mono text-[10px] uppercase tracking-widest text-[var(--orange)] flex items-center gap-1.5 mt-1">
                            <Lock size={11} /> Writeup locked
                        </span>
                    ) : (
                        <span className="mono text-[10px] uppercase tracking-widest text-[var(--cyan)] flex items-center gap-1 mt-1">
                            Read writeup <ArrowUpRight size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </span>
                    )
                ) : null}
            </div>
        </>
    );

    const className =
        "group relative overflow-hidden flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-black/25 p-4 transition-all duration-300";
    return card.href ? (
        <Link href={card.href} className={`${className} hover:border-[rgba(255,64,64,0.5)] hover:bg-[rgba(255,64,64,0.04)] hover:-translate-y-0.5`}>
            {body}
        </Link>
    ) : (
        <div className={className}>{body}</div>
    );
}

export function CurrentlyHacking({ label, title, subtitle, cards }: Props) {
    if (cards.length === 0) return null;
    const cols = cards.length === 1 ? "" : cards.length === 2 ? "sm:grid-cols-2" : cards.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4";

    return (
        <div className="glass rounded-2xl border border-[rgba(255,64,64,0.25)] p-6 md:p-8 relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-[rgba(255,64,64,0.08)] blur-3xl pointer-events-none" aria-hidden />
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6 relative">
                <div>
                    <p className="mono text-[11px] uppercase tracking-[0.2em] text-[var(--red)] flex items-center gap-2">
                        <Radio size={13} className="animate-pulse" /> Live{label ? ` · ${label}` : ""}
                    </p>
                    <h2 className="mono text-2xl md:text-3xl font-black uppercase tracking-tight mt-2">{title}</h2>
                </div>
                {subtitle && <p className="mono text-xs text-[var(--text-muted)] max-w-sm md:text-right">{subtitle}</p>}
            </div>
            <div className={`grid grid-cols-1 ${cols} gap-3 relative`}>
                {cards.map((card) => (
                    <Card key={card.name} card={card} />
                ))}
            </div>
        </div>
    );
}
