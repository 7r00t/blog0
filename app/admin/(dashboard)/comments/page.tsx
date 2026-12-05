import { prisma } from "@/lib/prisma";
import { formatRelative } from "@/lib/utils";
import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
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
        <AdminPage
            title="Comments"
            description={
                comments.length === 0
                    ? "New comments wait here for approval before they appear on a post."
                    : pendingCount === 0
                        ? "All caught up. Nothing is waiting for approval."
                        : `${pendingCount} waiting for approval.`
            }
            width="medium"
        >
            {comments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--border)] py-14 text-center">
                    <MessageSquare size={20} className="mx-auto text-[var(--text-dim)]" />
                    <p className="mt-3 text-sm text-[var(--text-muted)]">No comments yet.</p>
                </div>
            ) : (
                <ul className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] divide-y divide-[var(--border-subtle)]">
                    {comments.map((comment: any) => (
                        <li key={comment.id} className="p-4 md:p-5">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm font-medium">{comment.authorName}</span>
                                        <span className="text-xs text-[var(--text-dim)]">{comment.authorEmail}</span>
                                        {!comment.approved && (
                                            <span className="inline-flex items-center gap-1.5 h-5 px-1.5 rounded border border-[var(--border)] text-xs text-[var(--text-muted)]">
                                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--orange)]" /> Pending
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-[var(--text-dim)] mt-0.5">
                                        on{" "}
                                        <Link href={`/blog/${comment.post.slug}`} target="_blank" className="text-[var(--text-muted)] hover:text-[var(--text)] underline-offset-4 hover:underline">
                                            {comment.post.title}
                                        </Link>{" "}
                                        · {formatRelative(comment.createdAt)}
                                    </p>
                                </div>
                                <CommentModButtons id={comment.id} approved={comment.approved} />
                            </div>
                            <p className="mt-3 text-sm text-[var(--text-muted)] leading-relaxed whitespace-pre-wrap">{comment.body}</p>
                        </li>
                    ))}
                </ul>
            )}
        </AdminPage>
    );
}
