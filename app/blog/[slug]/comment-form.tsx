"use client";

import { useState } from "react";
import { Terminal, Send, CheckCircle2, AlertCircle } from "lucide-react";

export function CommentForm({ slug, postId }: { slug: string, postId: string }) {
    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [error, setError] = useState<string | null>(null);
    // Bot trap: humans take more than a few seconds between opening and sending.
    const [renderedAt] = useState(() => Date.now());

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setStatus("loading");
        setError(null);

        const formData = new FormData(e.currentTarget);
        const data = {
            authorName: formData.get("authorName") || undefined,
            authorEmail: formData.get("authorEmail") || undefined,
            body: formData.get("body"),
            postId: postId,
            website: formData.get("website") || undefined,
            renderedAt,
        };

        try {
            const res = await fetch(`/api/posts/${slug}/comments`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            const result = await res.json();
            if (!res.ok) {
                if (typeof result.error === 'object' && result.error !== null) {
                    const fieldErrors = result.error.fieldErrors || {};
                    const errorMessage = Object.entries(fieldErrors)
                        .map(([field, msgs]: [string, any]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
                        .join(' | ');
                    throw new Error(errorMessage || "Tactical validation failure");
                }
                throw new Error(result.error || "Uplink synchronization failed");
            }

            setStatus("success");
            // Optional: window.location.reload() to show new comment, but success message is nicer
        } catch (err: any) {
            setStatus("error");
            setError(err.message);
        }
    }

    if (status === "success") {
        return (
            <div className="glass p-12 text-center border-[var(--green)] bg-[rgba(0,255,65,0.02)] animate-in fade-in zoom-in duration-500">
                <CheckCircle2 size={48} className="mx-auto text-[var(--green)] mb-4" />
                <h3 className="mono text-xl font-bold text-white mb-2">Comment_Transmitted</h3>
                <p className="mono text-[var(--text-muted)] text-sm mb-6">
                    Authorization pending. Your intelligence has been logged and will appear following manual verification.
                </p>
                <button
                    onClick={() => setStatus("idle")}
                    className="mono text-xs text-[var(--green)] border border-[var(--green)] px-4 py-2 rounded hover:bg-[var(--green-glow)] transition-all"
                >
                    POST_ANOTHER_BITSTREAM
                </button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="glass p-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                <Terminal size={100} />
            </div>

            <h3 className="mono text-sm font-black text-[var(--green)] mb-6 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse" />
                // TRANSMIT_INTELLIGENCE
            </h3>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div>
                    <label className="mono text-[10px] text-[var(--text-muted)] mb-2 block uppercase tracking-widest leading-none">
                        Operator_Name <span className="opacity-30 italic">(Optional)</span>
                    </label>
                    <input
                        name="authorName"
                        placeholder="Anonymous"
                        className="w-full px-4 py-3 bg-[rgba(0,0,0,0.3)] border border-[var(--border)] rounded-lg mono text-sm focus:outline-none focus:border-[var(--green)] transition-all placeholder:opacity-20"
                    />
                </div>
                <div>
                    <label className="mono text-[10px] text-[var(--text-muted)] mb-2 block uppercase tracking-widest leading-none">
                        Uplink_Email <span className="opacity-30 italic">(Optional)</span>
                    </label>
                    <input
                        name="authorEmail"
                        type="email"
                        placeholder="null"
                        className="w-full px-4 py-3 bg-[rgba(0,0,0,0.3)] border border-[var(--border)] rounded-lg mono text-sm focus:outline-none focus:border-[var(--green)] transition-all placeholder:opacity-20"
                    />
                </div>
            </div>

            {/* Honeypot: invisible to people, irresistible to form-filling bots. */}
            <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                <label>
                    Website
                    <input name="website" type="text" tabIndex={-1} autoComplete="off" />
                </label>
            </div>

            <div className="mb-6">
                <label className="mono text-[10px] text-[var(--text-muted)] mb-2 block uppercase tracking-widest leading-none">
                    Payload_Body <span className="text-[var(--red)]">*</span>
                </label>
                <textarea
                    name="body"
                    required
                    rows={4}
                    placeholder="Enter technical observations..."
                    className="w-full px-4 py-3 bg-[rgba(0,0,0,0.3)] border border-[var(--border)] rounded-lg mono text-sm focus:outline-none focus:border-[var(--green)] transition-all resize-none placeholder:opacity-20"
                />
            </div>

            {status === "error" && (
                <div className="mb-6 p-4 bg-[rgba(255,64,64,0.05)] border border-[rgba(255,64,64,0.2)] rounded-lg flex items-start gap-3 text-[var(--red)] mono text-[10px] uppercase tracking-wider">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    <span>Error: {error}</span>
                </div>
            )}

            <button
                type="submit"
                disabled={status === "loading"}
                className="w-full md:w-auto px-8 py-3 bg-[var(--green)] text-black font-black mono text-xs rounded-lg hover:bg-[var(--green-dim)] transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed group/btn"
            >
                {status === "loading" ? (
                    <>
                        <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                        UPLINKING...
                    </>
                ) : (
                    <>
                        EXECUTE_UPLINK
                        <Send size={14} className="group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                    </>
                )}
            </button>
        </form>
    );
}
