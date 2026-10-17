"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Trash2, RefreshCw } from "lucide-react";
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
        if (!confirm("Are you sure you want to purge this comment? This action is irreversible.")) return;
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
        <div className="flex items-center gap-2">
            <button
                onClick={handleToggle}
                disabled={loading}
                className={`flex items-center gap-2 px-3 py-1.5 rounded mono text-[10px] font-bold transition-all disabled:opacity-50 ${approved
                        ? "bg-[rgba(255,255,255,0.05)] text-[var(--text-muted)] hover:bg-[rgba(255,255,255,0.1)]"
                        : "bg-[var(--green)] text-black hover:bg-[var(--green-dim)]"
                    }`}
            >
                {loading ? <RefreshCw size={12} className="animate-spin" /> : <Check size={12} />}
                {approved ? "UNAPPROVE" : "APPROVE"}
            </button>

            <button
                onClick={handleDelete}
                disabled={loading}
                className="flex items-center gap-2 px-3 py-1.5 bg-[rgba(255,64,64,0.1)] text-[var(--red)] hover:bg-[var(--red)] hover:text-black rounded mono text-[10px] font-bold transition-all disabled:opacity-50"
            >
                {loading ? <RefreshCw size={12} className="animate-spin" /> : <Trash2 size={12} />}
                PURGE
            </button>
        </div>
    );
}
