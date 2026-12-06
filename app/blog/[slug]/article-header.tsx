/* eslint-disable @next/next/no-img-element */
import { Clock, Eye } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { stripMarkdown } from "@/lib/generate-excerpt";

type Props = {
    post: {
        title: string;
        excerpt: string | null;
        coverImage: string | null;
        createdAt: Date;
        readTime: number;
        views: number;
        author: { username: string };
        category: { name: string } | null;
        tags: { tag: { id: string; name: string } }[];
    };
};

export function ArticleHeader({ post }: Props) {
    return (
        <header className="mb-12">
            <div className="flex flex-wrap items-center gap-3 mono text-[11px] uppercase tracking-widest text-[var(--text-dim)]">
                {post.category && <span className="text-[var(--green)] font-bold">{post.category.name}</span>}
                <span>{formatDate(post.createdAt)}</span>
                <span className="flex items-center gap-1"><Clock size={12} /> {post.readTime} min read</span>
                <span className="flex items-center gap-1"><Eye size={12} /> {post.views.toLocaleString()}</span>
            </div>

            <h1 className="mt-5 text-4xl md:text-6xl font-black tracking-tight leading-[1.05] text-[var(--text)]">{post.title}</h1>

            {post.excerpt && <p className="mt-6 text-lg md:text-xl text-[var(--text-muted)] leading-relaxed max-w-3xl">{stripMarkdown(post.excerpt)}</p>}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-[var(--green-glow)] border border-[var(--green)] flex items-center justify-center mono text-xs font-black text-[var(--green)]">7r</span>
                    <div className="leading-tight">
                        <div className="mono text-sm font-bold text-[var(--text)]">@{post.author.username}</div>
                        <div className="mono text-[10px] text-[var(--text-dim)] uppercase tracking-widest">Security researcher</div>
                    </div>
                </div>
                {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {post.tags.map(({ tag }) => (
                            <span key={tag.id} className="mono text-[10px] px-2 py-1 rounded border border-[var(--border-subtle)] text-[var(--text-dim)]">#{tag.name}</span>
                        ))}
                    </div>
                )}
            </div>

            {post.coverImage && (
                <div className="mt-10 rounded-2xl overflow-hidden border border-[var(--border-subtle)]">
                    <img src={post.coverImage} alt="" width={1200} height={630} fetchPriority="high" className="w-full h-auto max-h-[480px] object-cover" />
                </div>
            )}
        </header>
    );
}
