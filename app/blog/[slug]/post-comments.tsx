import { formatRelative } from "@/lib/utils";
import { CommentForm } from "./comment-form";

export function PostComments({ comments, postId, slug }: { comments: any[], postId: string, slug: string }) {
    return (
        <section className="mt-16 pt-12 border-t border-[var(--border)]">
            <h2 className="mono text-xl font-bold mb-8 flex items-center gap-2">
                <span className="text-[var(--green)]">$</span> comments
                <span className="text-xs text-[var(--text-muted)] bg-[var(--surface-2)] px-2 py-0.5 rounded ml-2">{comments.length}</span>
            </h2>

            {comments.length === 0 ? (
                <p className="mono text-[var(--text-muted)] text-sm italic mb-12">// No data in stdout. Be the first to comment.</p>
            ) : (
                <div className="space-y-4 mb-12">
                    {comments.map((comment) => (
                        <div key={comment.id} className="glass p-5 border-l-2 border-l-[var(--green)]">
                            <div className="flex items-center justify-between mb-2">
                                <span className="mono text-sm font-bold text-[var(--green)]">{comment.authorName}</span>
                                <span className="mono text-[10px] text-[var(--text-muted)]">{formatRelative(comment.createdAt)}</span>
                            </div>
                            <p className="mono text-sm text-[var(--text)] leading-relaxed">{comment.body}</p>
                        </div>
                    ))}
                </div>
            )}

            <CommentForm slug={slug} postId={postId} />
        </section>
    );
}
