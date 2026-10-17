"use client";

import { useState } from "react";
import { Check, Copy, Rss } from "lucide-react";

export function SubscribeStrip({ feedUrl }: { feedUrl: string }) {
    const [copied, setCopied] = useState(false);

    async function copy() {
        try {
            await navigator.clipboard.writeText(feedUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    }

    return (
        <div className="glass rounded-2xl border border-[var(--border)] p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6 justify-between">
            <div>
                <p className="mono text-[11px] uppercase tracking-[0.2em] text-[var(--orange)] flex items-center gap-2"><Rss size={13} /> Subscribe</p>
                <h2 className="mono text-xl md:text-2xl font-black uppercase tracking-tight mt-2">Get new writeups as they drop</h2>
                <p className="mono text-xs text-[var(--text-muted)] mt-2">Add the RSS feed to your reader — new articles and unlocked writeups land there first.</p>
            </div>
            <div className="flex items-center gap-2 min-w-0">
                <code className="mono text-xs px-3 py-2.5 rounded border border-[var(--border)] bg-black/30 text-[var(--text-muted)] truncate max-w-[16rem]">{feedUrl}</code>
                <button
                    type="button"
                    onClick={copy}
                    className="mono text-xs font-bold flex items-center gap-1.5 px-4 py-2.5 rounded bg-[var(--orange)] text-black hover:opacity-90 transition-opacity shrink-0"
                >
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                </button>
            </div>
        </div>
    );
}
