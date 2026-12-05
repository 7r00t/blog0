"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Trash2, RefreshCw, Undo2 } from "lucide-react";
import { BTN, BTN_PRIMARY } from "@/components/admin/editor-ui";
import { toggleCommentApproval, deleteComment } from "../actions";

export function CommentModButtons({ id, approved }: { id: string, approved: boolean }) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    async function handleToggle() {
        setLoading(true);
        try {
            await toggleCommentApproval(id);
            router.refresh();
        } catch (e) {
            alert("Action failed.");
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete() {
        if (!confirm("Delete this comment? This can't be undone.")) return;
        setLoading(true);
        try {
            await deleteComment(id);
            router.refresh();
        } catch (e) {
            alert("Delete failed.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="flex items-center gap-1.5 shrink-0">
            <button onClick={handleToggle} disabled={loading} className={approved ? BTN : BTN_PRIMARY}>
                {loading ? <RefreshCw size={13} className="animate-spin" /> : approved ? <Undo2 size={13} /> : <Check size={13} />}
                {approved ? "Unapprove" : "Approve"}
            </button>
            <button
                onClick={handleDelete}
                disabled={loading}
                aria-label="Delete comment"
                className="h-8 w-8 inline-flex items-center justify-center rounded-md text-[var(--text-dim)] hover:text-[var(--red)] hover:bg-[rgba(248,113,113,0.08)] transition-colors disabled:opacity-50"
            >
                <Trash2 size={14} />
            </button>
        </div>
    );
}
