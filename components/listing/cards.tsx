/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowUpRight, Clock, Eye, Lock } from "lucide-react";
import type { CardPost } from "@/lib/post-cards";
import { BoxAvatar } from "@/components/post/box-avatar";

const DIFFICULTY_COLOR: Record<string, string> = {
    Easy: "var(--green)",
    Medium: "var(--orange)",
    Hard: "var(--red)",
    Insane: "var(--purple)",
};

function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Chip({ color, children }: { color: string; children: React.ReactNode }) {
    return (
        <span
            className="mono text-[10px] font-bold uppercase px-2 py-0.5 rounded border whitespace-nowrap"
            style={{ color, borderColor: `color-mix(in srgb, ${color} 40%, transparent)`, background: `color-mix(in srgb, ${color} 6%, transparent)` }}
        >
            {children}
        </span>
    );
}

export function WriteupCard({ post }: { post: CardPost }) {
    const diffColor = post.difficulty ? DIFFICULTY_COLOR[post.difficulty] : "var(--text-dim)";
    return (
        <Link
            href={`/blog/${post.slug}`}
            className="group relative flex flex-col glass rounded-xl border border-[var(--border-subtle)] hover:border-[var(--cyan)] transition-all duration-300 overflow-hidden hover:-translate-y-0.5 hover:shadow-[0_10px_40px_-10px_var(--cyan-glow)]"
        >
            <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: diffColor }} aria-hidden />
            <div className="p-5 flex items-start gap-4">
                <div className="w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-[var(--border-cyan)] bg-[var(--surface-2)]">
                    {post.coverImage ? (
                        <img src={post.coverImage} alt="" className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                        <BoxAvatar name={post.name} difficulty={post.difficulty} size="sm" />
                    )}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mono text-[10px] text-[var(--text-dim)] uppercase tracking-widest">
                        {post.platform ?? "CTF"}
                        {post.season && <span>· S{post.season}</span>}
                        {post.isLocked && (
                            <span className="ml-auto flex items-center gap-1 text-[var(--orange)]" title="Locked until the machine retires">
                                <Lock size={11} /> Locked
                            </span>
                        )}
                    </div>
                    <h3 className="mono text-lg font-black uppercase text-[var(--text)] group-hover:text-[var(--cyan)] transition-colors truncate mt-1">
                        {post.name}
                    </h3>
                </div>
            </div>

            <p className="px-5 text-[13px] leading-relaxed text-[var(--text-muted)] line-clamp-2 flex-1">{post.summary}</p>

            <div className="px-5 pt-4 flex flex-wrap gap-1.5">
                {post.difficulty && <Chip color={diffColor}>{post.difficulty}</Chip>}
                {post.os && <Chip color="var(--cyan)">{post.os}</Chip>}
                {post.cveCount > 0 && <Chip color="var(--red)">{post.cveCount} CVE</Chip>}
                {post.status && <Chip color={post.status === "ACTIVE" ? "var(--red)" : "var(--text-muted)"}>{post.status}</Chip>}
            </div>

            <div className="mt-4 px-5 py-3 border-t border-[var(--border-subtle)] flex items-center gap-4 mono text-[10px] text-[var(--text-dim)]">
                <span>{formatDate(post.date)}</span>
                <span className="flex items-center gap-1"><Eye size={11} /> {post.views.toLocaleString()}</span>
                <span className="ml-auto flex items-center gap-1 text-[var(--cyan)] opacity-0 group-hover:opacity-100 transition-opacity">
                    {post.isLocked ? "Preview" : "Read"} <ArrowUpRight size={12} />
                </span>
            </div>
        </Link>
    );
}

// Deterministic gradient so articles without a cover still look intentional.
function coverGradient(seed: string) {
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return `radial-gradient(circle at 20% 20%, hsl(${h} 90% 55% / 0.35), transparent 55%), radial-gradient(circle at 80% 80%, hsl(${(h + 120) % 360} 90% 55% / 0.25), transparent 55%), #0a0d12`;
}

export function ArticleCard({ post, featured = false, featuredLabel = "Latest" }: { post: CardPost; featured?: boolean; featuredLabel?: string }) {
    return (
        <Link
            href={`/blog/${post.slug}`}
            className={`group glass rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--green)] overflow-hidden transition-all duration-300 hover:-translate-y-0.5 flex ${featured ? "flex-col lg:flex-row" : "flex-col"}`}
        >
            <div
                className={`relative overflow-hidden shrink-0 ${featured ? "aspect-[16/9] lg:aspect-auto lg:w-1/2" : "aspect-[16/9]"}`}
                style={post.coverImage ? undefined : { background: coverGradient(post.slug) }}
            >
                {post.coverImage ? (
                    <img src={post.coverImage} alt="" className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" loading="lazy" />
                ) : (
                    <span className="absolute inset-0 flex items-center justify-center mono text-5xl font-black text-white/10 select-none">{"</>"}</span>
                )}
                {featured && (
                    <span className="absolute top-4 left-4 mono text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded bg-[var(--green)] text-black">{featuredLabel}</span>
                )}
            </div>
            <div className={`flex flex-col flex-1 ${featured ? "p-8 lg:p-10 justify-center" : "p-6"}`}>
                <div className="flex items-center gap-3 mono text-[10px] uppercase tracking-widest text-[var(--text-dim)]">
                    {post.category && <span className="text-[var(--green)] font-bold">{post.category}</span>}
                    <span>{formatDate(post.date)}</span>
                </div>
                <h3 className={`font-bold text-[var(--text)] group-hover:text-[var(--green)] transition-colors mt-3 leading-snug ${featured ? "text-2xl md:text-4xl" : "text-xl"}`}>
                    {post.title}
                </h3>
                <p className={`text-[var(--text-muted)] leading-relaxed mt-3 ${featured ? "text-base line-clamp-4" : "text-sm line-clamp-3"}`}>{post.summary}</p>
                <div className="mt-auto pt-5 flex items-center gap-4 mono text-[10px] text-[var(--text-dim)]">
                    <span className="flex items-center gap-1 whitespace-nowrap shrink-0"><Clock size={11} /> {post.readTime} min read</span>
                    {/* One line only: tags that don't fit are cut off rather than wrapping the row. */}
                    {post.tags.length > 0 && (
                        <span className="hidden sm:block min-w-0 truncate">
                            {post.tags.slice(0, 3).map((t) => `#${t}`).join("  ")}
                        </span>
                    )}
                    <span className="ml-auto shrink-0 flex items-center gap-1 text-[var(--green)] font-bold">
                        Read <ArrowUpRight size={12} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </span>
                </div>
            </div>
        </Link>
    );
}
