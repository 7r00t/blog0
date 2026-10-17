"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { CardPost } from "@/lib/post-cards";
import { ArticleCard, WriteupCard } from "./cards";

type Props = {
    posts: CardPost[];
    variant: "writeup" | "article";
    emptyMessage: React.ReactNode;
    initialQuery?: string;
};

export function PostListing({ posts, variant, emptyMessage, initialQuery = "" }: Props) {
    const [query, setQuery] = useState(initialQuery);

    const filtered = useMemo(() => {
        const q = query.toLowerCase().trim();
        if (!q) return posts;
        return posts.filter((p) =>
            [p.title, p.name, p.summary, p.category, p.difficulty, p.os, p.platform, ...p.tags]
                .filter(Boolean)
                .some((s) => s!.toLowerCase().includes(q)),
        );
    }, [posts, query]);

    const [featured, ...rest] = filtered;
    const showFeatured = variant === "article" && !query && featured;

    return (
        <>
            {posts.length > 0 && (
                <div className="relative max-w-xl mb-10">
                    <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-dim)]" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={variant === "writeup" ? "grep box, CVE, tag…" : "search articles…"}
                        aria-label="Search posts"
                        className="w-full pl-11 pr-11 py-3 bg-[var(--surface)] border border-[var(--border)] rounded-lg mono text-sm text-[var(--text)] focus:outline-none focus:border-[var(--green)] transition-colors placeholder:text-[var(--text-dim)]"
                    />
                    {query && (
                        <button onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-dim)] hover:text-[var(--red)]">
                            <X size={16} />
                        </button>
                    )}
                </div>
            )}

            {showFeatured && (
                <div className="mb-8">
                    <ArticleCard post={featured} featured />
                </div>
            )}

            <div className={`grid grid-cols-1 md:grid-cols-2 ${variant === "writeup" ? "lg:grid-cols-3 gap-5" : "gap-6"}`}>
                {(showFeatured ? rest : filtered).map((post) =>
                    variant === "writeup" ? <WriteupCard key={post.id} post={post} /> : <ArticleCard key={post.id} post={post} />,
                )}
            </div>

            {filtered.length === 0 && (
                <div className="py-20 text-center glass rounded-xl border border-dashed border-[var(--border)] mono text-sm text-[var(--text-muted)]">
                    {posts.length === 0 ? emptyMessage : `No matches for "${query}".`}
                </div>
            )}
        </>
    );
}
