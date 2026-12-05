import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Neighbor = { slug: string; title: string } | null;

export function PostNav({ prev, next, noun = "Writeup" }: { prev: Neighbor; next: Neighbor; noun?: string }) {
    if (!prev && !next) return null;
    return (
        <nav aria-label="More writeups" className="mt-16 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prev ? (
                <Link href={`/blog/${prev.slug}`} className="group glass rounded-xl p-5 border border-[var(--border)] hover:border-[var(--cyan)] transition-colors">
                    <span className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] flex items-center gap-1">
                        <ChevronLeft size={12} /> Older {noun.toLowerCase()}
                    </span>
                    <span className="mono text-sm font-bold text-[var(--text)] group-hover:text-[var(--cyan)] block mt-2">{prev.title.trim()}</span>
                </Link>
            ) : <div className="hidden sm:block" />}
            {next && (
                <Link href={`/blog/${next.slug}`} className="group glass rounded-xl p-5 border border-[var(--border)] hover:border-[var(--cyan)] transition-colors sm:text-right">
                    <span className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] flex items-center gap-1 sm:justify-end">
                        Newer {noun.toLowerCase()} <ChevronRight size={12} />
                    </span>
                    <span className="mono text-sm font-bold text-[var(--text)] group-hover:text-[var(--cyan)] block mt-2">{next.title.trim()}</span>
                </Link>
            )}
        </nav>
    );
}
