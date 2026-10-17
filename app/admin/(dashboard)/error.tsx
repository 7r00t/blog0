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
            <div className="glass p-8 max-w-lg w-full border border-[var(--red)] space-y-4">
                <div className="flex items-center gap-3">
                    <AlertTriangle className="text-[var(--red)]" size={24} />
                    <h1 className="mono text-lg font-bold text-[var(--red)]">SYSTEM_ERROR</h1>
                </div>
                <p className="mono text-sm text-[var(--text-muted)] leading-relaxed">
                    {error.message || "An unexpected runtime error occurred in the admin module."}
                </p>
                {error.digest && (
                    <p className="mono text-[10px] text-[var(--text-dim)]">digest: {error.digest}</p>
                )}
                <button
                    onClick={reset}
                    className="flex items-center gap-2 px-4 py-2 bg-[rgba(255,64,64,0.1)] border border-[var(--red)] text-[var(--red)] mono text-xs rounded hover:bg-[rgba(255,64,64,0.2)] transition-colors"
                >
                    <RefreshCw size={12} /> RETRY
                </button>
            </div>
        </div>
    );
}
