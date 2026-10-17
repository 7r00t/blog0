"use client";

import { useTransition } from "react";
import { deletePost } from "./actions";

export function DeleteButton({ id }: { id: string }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            onClick={() => {
                if (confirm("Delete this post?")) {
                    startTransition(() => {
                        deletePost(id);
                    });
                }
            }}
            disabled={isPending}
            className="mono text-xs text-[var(--red)] hover:underline disabled:opacity-50"
        >
            {isPending ? "Deleting..." : "Delete"}
        </button>
    );
}
