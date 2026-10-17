import { prisma } from "@/lib/prisma";
import { formatRelative } from "@/lib/utils";
import { MessageSquare, ExternalLink } from "lucide-react";
import Link from "next/link";
import { CommentModButtons } from "./mod-buttons";

async function getComments() {
    return prisma.comment.findMany({
        orderBy: { createdAt: "desc" },
        include: { post: { select: { title: true, slug: true } } },
    });
}

export default async function CommentsModPage() {
    const comments = await getComments();
    const pendingCount = comments.filter((c: any) => !c.approved).length;

    return (
        <div className="p-6 md:p-12">
            <header className="mb-12">
                <h1 className="text-3xl font-bold mono flex items-center gap-3">
                    <span className="text-[var(--green)]">$</span> comment_moderation
                </h1>
                <p className="mono text-xs text-[var(--text-muted)] mt-2">
                    Review and manage user engagement. {pendingCount} actions pending.
                </p>
            </header>

            <div className="space-y-4">
                {comments.length === 0 ? (
                    <div className="glass p-12 text-center border-dashed">
                        <p className="mono text-sm text-[var(--text-muted)]">No comments detected in the datastore.</p>
                    </div>
                ) : (
                    comments.map((comment: any) => (
                        <div key={comment.id} className={`glass p-6 border-l-4 transition-all hover:bg-[rgba(255,255,255,0.02)] ${comment.approved ? "border-l-[var(--green)]" : "border-l-[var(--orange)] bg-[rgba(255,180,0,0.02)]"}`}>
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <span className="mono text-sm font-bold text-[var(--text)]">{comment.authorName}</span>
                                        <span className="mono text-[10px] text-[var(--text-muted)]">({comment.authorEmail})</span>
                                        {!comment.approved && (
                                            <span className="mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--orange)] text-black font-bold">PENDING</span>
                                        )}
                                    </div>
                                    <p className="mono text-[10px] text-[var(--text-dim)] flex items-center gap-1">
                                        on <Link href={`/blog/${comment.post.slug}`} target="_blank" className="hover:text-[var(--green)] underline flex items-center gap-1">
                                            {comment.post.title} <ExternalLink size={10} />
                                        </Link> · {formatRelative(comment.createdAt)}
                                    </p>
                                </div>

                                <CommentModButtons id={comment.id} approved={comment.approved} />
                            </div>

                            <div className="mt-4 p-4 bg-[rgba(0,0,0,0.2)] rounded border border-[var(--border)] mono text-sm text-[var(--text-muted)] leading-relaxed italic">
                                &quot;{comment.body}&quot;
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
