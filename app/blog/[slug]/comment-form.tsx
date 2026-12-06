"use client";

import { useState } from "react";
import { Terminal, Send, CheckCircle2, AlertCircle } from "lucide-react";

const LABEL = "mono text-[10px] text-[var(--text-muted)] mb-2 block uppercase tracking-widest leading-none";
const FIELD = "w-full px-4 py-3 bg-[rgba(0,0,0,0.3)] border border-[var(--border)] rounded-lg mono text-sm focus:border-[var(--green)] transition-colors placeholder:opacity-40";

const FIELD_NAMES: Record<string, string> = { authorName: "Name", authorEmail: "Email", body: "Comment" };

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
                if (typeof result.error === "object" && result.error !== null) {
                    const fieldErrors: Record<string, unknown> = result.error.fieldErrors || {};
                    const errorMessage = Object.entries(fieldErrors)
                        .map(([field, msgs]) => `${FIELD_NAMES[field] ?? field}: ${Array.isArray(msgs) ? msgs.join(", ") : String(msgs)}`)
                        .join(" | ");
                    throw new Error(errorMessage || "Some fields need fixing. Check them and try again.");
                }
                throw new Error(result.error || "Your comment couldn’t be sent. Please try again in a moment.");
            }

            setStatus("success");
        } catch (err) {
            setStatus("error");
            setError(err instanceof Error ? err.message : "Your comment couldn’t be sent. Please try again in a moment.");
        }
    }

    if (status === "success") {
        return (
            <div role="status" className="glass p-12 text-center border-[var(--green)] bg-[rgba(0,255,65,0.02)] animate-in fade-in zoom-in duration-500">
                <CheckCircle2 size={48} className="mx-auto text-[var(--green)] mb-4" aria-hidden />
                <h3 className="mono text-xl font-bold text-white mb-2">Comment sent</h3>
                <p className="mono text-[var(--text-muted)] text-sm mb-6">
                    Thanks! It will appear here once it has been approved.
                </p>
                <button
                    type="button"
                    onClick={() => setStatus("idle")}
                    className="mono text-xs text-[var(--green)] border border-[var(--green)] px-4 py-2 rounded hover:bg-[var(--green-glow)] transition-colors"
                >
                    Write another
                </button>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="glass p-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity" aria-hidden>
                <Terminal size={100} />
            </div>

            <h3 className="mono text-sm font-black text-[var(--green)] mb-6 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse" aria-hidden />
                Leave a comment
            </h3>

            <div className="grid md:grid-cols-2 gap-6 mb-6">
                <div>
                    <label htmlFor="comment-name" className={LABEL}>
                        Name <span className="opacity-50 normal-case tracking-normal">(optional)</span>
                    </label>
                    <input id="comment-name" name="authorName" autoComplete="name" placeholder="Anonymous" className={FIELD} />
                </div>
                <div>
                    <label htmlFor="comment-email" className={LABEL}>
                        Email <span className="opacity-50 normal-case tracking-normal">(optional, not published)</span>
                    </label>
                    <input
                        id="comment-email"
                        name="authorEmail"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        placeholder="you@example.com"
                        className={FIELD}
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
                <label htmlFor="comment-body" className={LABEL}>
                    Comment <span className="text-[var(--red)]" aria-hidden>*</span>
                </label>
                <textarea
                    id="comment-body"
                    name="body"
                    required
                    rows={4}
                    autoComplete="off"
                    placeholder="Questions, corrections, other ways you solved it…"
                    className={`${FIELD} resize-y`}
                />
            </div>

            <div role="alert" aria-live="polite">
                {status === "error" && (
                    <div className="mb-6 p-4 bg-[rgba(255,64,64,0.05)] border border-[rgba(255,64,64,0.2)] rounded-lg flex items-start gap-3 text-[var(--red)] mono text-xs">
                        <AlertCircle size={14} className="flex-shrink-0 mt-0.5" aria-hidden />
                        <span>{error}</span>
                    </div>
                )}
            </div>

            <button
                type="submit"
                disabled={status === "loading"}
                className="w-full md:w-auto px-8 py-3 bg-[var(--green)] text-black font-black mono text-xs rounded-lg hover:bg-[var(--green-dim)] transition-colors flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed group/btn"
            >
                {status === "loading" ? (
                    <>
                        <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" aria-hidden />
                        Sending…
                    </>
                ) : (
                    <>
                        Post comment
                        <Send size={14} aria-hidden className="group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                    </>
                )}
            </button>
        </form>
    );
}
