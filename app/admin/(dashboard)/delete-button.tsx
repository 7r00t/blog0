"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deletePost } from "./actions";

export function DeleteButton({ id }: { id: string }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            onClick={() => {
                if (confirm("Delete this post? This can't be undone.")) {
                    startTransition(() => {
                        deletePost(id);
                    });
                }
            }}
            disabled={isPending}
            title="Delete post"
            aria-label="Delete post"
            className="p-1.5 rounded-md text-[var(--text-dim)] hover:text-[var(--red)] hover:bg-white/[0.04] transition-colors disabled:opacity-50"
        >
            <Trash2 size={15} />
        </button>
    );
}
