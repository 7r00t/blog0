"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function AdminError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error("[Admin Error]:", error);
    }, [error]);

    return (
        <div className="min-h-screen flex items-center justify-center p-6">
            <div className="max-w-md w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
                <div className="flex items-center gap-2.5">
                    <AlertTriangle className="text-[var(--red)]" size={18} />
                    <h1 className="font-medium">Something went wrong</h1>
                </div>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {error.message || "This page hit an unexpected error."}
                </p>
                {error.digest && (
                    <p className="font-code text-xs text-[var(--text-dim)]">Digest {error.digest}</p>
                )}
                <button
                    onClick={reset}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-[var(--border)] text-sm hover:bg-white/[0.04] transition-colors"
                >
                    <RefreshCw size={13} /> Try again
                </button>
            </div>
        </div>
    );
}
