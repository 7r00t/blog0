import { formatDate } from "@/lib/utils";
import { BoxAvatar } from "@/components/post/box-avatar";
import type { BoxIntel } from "@/lib/box-intel";

type PostHeaderProps = {
    post: {
        id: string;
        title: string;
        coverImage: string | null;
        createdAt: Date;
        readTime: number;
        views: number;
        author: { username: string };
        tags: { tag: { id: string; name: string; slug: string } }[];
    }
}

export function PostHeader({ post, intel }: PostHeaderProps & { intel: Pick<BoxIntel, "name" | "difficulty" | "os" | "platform"> }) {
    return (
        <div className="mb-12 flex flex-col md:flex-row gap-10 items-center md:items-start">
            {post.coverImage ? (
                <div className="relative group shrink-0">
                    <div className="w-56 h-56 rounded-3xl overflow-hidden border-2 border-[var(--cyan)] shadow-[0_0_40px_var(--cyan-glow)] transition-all duration-700 bg-[var(--surface-2)]">
                        <img src={post.coverImage} alt="Machine Avatar" className="w-full h-full object-cover" />
                    </div>
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
                        <span className="mono text-[9px] text-[var(--cyan)] font-black tracking-[0.3em] uppercase bg-[var(--background)] px-2 py-1 border border-[var(--cyan)] shadow-[0_0_10px_var(--cyan-glow)] rounded">Target_Profile</span>
                    </div>
                </div>
            ) : (
                // No uploaded avatar: generated feature image from the box's intel.
                <div className="relative shrink-0">
                    <div className="w-56 h-56 rounded-3xl overflow-hidden border-2 border-[var(--border-cyan)] shadow-[0_0_40px_var(--cyan-glow)]">
                        <BoxAvatar name={intel.name} difficulty={intel.difficulty} os={intel.os} platform={intel.platform} />
                    </div>
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
                        <span className="mono text-[9px] text-[var(--cyan)] font-black tracking-[0.3em] uppercase bg-[var(--background)] px-2 py-1 border border-[var(--cyan)] shadow-[0_0_10px_var(--cyan-glow)] rounded">Target_Profile</span>
                    </div>
                </div>
            )}

            <div className="flex-1 space-y-6">
                <div className="space-y-2 text-center md:text-left">
                    <div className="flex items-center gap-3 justify-center md:justify-start">
                        <span className="h-[1px] w-8 bg-[var(--cyan)]"></span>
                        <span className="mono text-[10px] text-[var(--cyan)] tracking-[0.2em] uppercase font-bold">Research_Payload // Ident: {post.id.slice(-8).toUpperCase()}</span>
                    </div>
                    <h1 className="text-3xl md:text-5xl font-black mono text-white leading-tight tracking-tighter uppercase">{post.title}</h1>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 glass border-[rgba(0,245,255,0.1)]">
                    <div className="space-y-1">
                        <span className="mono text-[9px] text-[var(--text-dim)] uppercase block">Author</span>
                        <span className="mono text-xs text-[var(--cyan)] font-bold">@{post.author.username}</span>
                    </div>
                    <div className="space-y-1">
                        <span className="mono text-[9px] text-[var(--text-dim)] uppercase block">Discovery_Date</span>
                        <span className="mono text-xs text-white uppercase">{formatDate(post.createdAt)}</span>
                    </div>
                    <div className="space-y-1">
                        <span className="mono text-[9px] text-[var(--text-dim)] uppercase block">Intel_Volume</span>
                        <span className="mono text-xs text-white">{post.readTime} min read</span>
                    </div>
                    <div className="space-y-1">
                        <span className="mono text-[9px] text-[var(--text-dim)] uppercase block">Global_Hits</span>
                        <span className="mono text-xs text-white">{post.views}</span>
                    </div>
                </div>

                {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                        {post.tags.map(({ tag }) => (
                            <a key={tag.id} href={`/blog?tag=${tag.slug}`} className="mono text-[10px] px-2 py-0.5 rounded border border-[rgba(0,245,255,0.1)] text-[var(--text-dim)] hover:border-[var(--cyan)] hover:text-[var(--cyan)] transition-all bg-white/5">
                                #{tag.name}
                            </a>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
