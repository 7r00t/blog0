"use client";

import { useState, useTransition } from "react";
import { Loader2, Play } from "lucide-react";
import { runJobNow } from "../actions";

export function RunNowButton({ jobKey, disabled }: { jobKey: string; disabled?: boolean }) {
    const [pending, start] = useTransition();
    const [result, setResult] = useState<{ ok: boolean; summary: string } | null>(null);

    return (
        <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
            <button
                type="button"
                disabled={disabled || pending}
                onClick={() => start(async () => setResult(await runJobNow(jobKey)))}
                className="mono text-xs flex items-center gap-1.5 px-4 py-2 rounded border border-[var(--green)] text-[var(--green)] hover:bg-[rgba(0,255,65,0.08)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
                {pending ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                {pending ? "Running…" : "Run now"}
            </button>
            {result && !pending && (
                <span className={`mono text-[10px] max-w-xs sm:text-right ${result.ok ? "text-[var(--green)]" : "text-[var(--red)]"}`}>
                    {result.ok ? "Done" : "Failed"} — see below
                </span>
            )}
        </div>
    );
}
