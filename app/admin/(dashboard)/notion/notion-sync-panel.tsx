"use client";

import { useCallback, useEffect, useState } from "react";
import {
    RefreshCw,
    Loader2, ExternalLink
} from "lucide-react";
import { INPUT, BTN } from "@/components/admin/editor-ui";

type StatusResponse = {
    hasApiKey: boolean;
    configured?: boolean;
    reason?: string;
    databaseId?: string;
    dataSourceId?: string;
    databaseTitle?: string;
    lastSyncedAt?: string | null;
    lastResult?: {
        created: number;
        updated: number;
        skipped: number;
        unchanged?: number;
        imagesMirrored?: number;
        errors: { title: string; message: string }[];
    } | null;
    previewTitles?: string[];
};

export function NotionSyncPanel() {
    const [databaseId, setDatabaseId] = useState("");
    const [status, setStatus] = useState<StatusResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [forceFull, setForceFull] = useState(false);
    const [message, setMessage] = useState("");

    const loadStatus = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/notion/status");
            const data = await res.json();
            setStatus(data);
            if (data.databaseId) setDatabaseId(data.databaseId);
        } catch {
            setMessage("Failed to load Notion status.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadStatus();
    }, [loadStatus]);

    async function saveDatabaseId(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setMessage("");
        try {
            const res = await fetch("/api/admin/notion/config", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ databaseId: databaseId.trim() }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Save failed");
            setMessage("Database ID saved.");
            await loadStatus();
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "Save failed");
        } finally {
            setSaving(false);
        }
    }

    async function runSync() {
        setSyncing(true);
        setMessage("");
        try {
            const res = await fetch("/api/admin/notion/sync", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ force: forceFull }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Sync failed");
            const s = data.data;
            setMessage(
                `Sync complete: ${s.created} created, ${s.updated} updated, ${s.unchanged ?? 0} unchanged` +
                    (s.skipped ? `, ${s.skipped} skipped (no title)` : "") +
                    (s.imagesMirrored ? `, ${s.imagesMirrored} images saved` : "") +
                    (s.errors?.length ? `, ${s.errors.length} errors` : "") + "."
            );
            setForceFull(false);
            await loadStatus();
        } catch (err) {
            setMessage(err instanceof Error ? err.message : "Sync failed");
        } finally {
            setSyncing(false);
        }
    }

    const ready = status?.hasApiKey && status?.configured;

    return (
        <div className="space-y-8">
            <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-5 space-y-4">
                <h3 className="font-medium">Connection</h3>

                {loading ? (
                    <p className="text-sm text-[var(--text-muted)] flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin" /> Checking Notion…
                    </p>
                ) : (
                    <ul className="space-y-2 text-sm">
                        <li className="flex items-center gap-2.5">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status?.hasApiKey ? "bg-[var(--green)]" : "bg-[var(--red)]"}`} />
                            <span className="text-[var(--text-muted)]">
                                {status?.hasApiKey ? "API key set" : <>API key missing. Set <code className="font-code text-xs text-[var(--text)]">NOTION_API_KEY</code> in <code className="font-code text-xs text-[var(--text)]">.env</code>.</>}
                            </span>
                        </li>
                        <li className="flex items-center gap-2.5">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${status?.configured ? "bg-[var(--green)]" : "bg-[var(--orange)]"}`} />
                            <span className="text-[var(--text-muted)]">
                                {status?.configured
                                    ? <>Linked to <span className="text-[var(--text)]">{status.databaseTitle}</span></>
                                    : !status?.hasApiKey ? "Database not checked until the API key is set." : (status?.reason || "Database not linked yet.")}
                            </span>
                        </li>
                    </ul>
                )}

                {status?.previewTitles && status.previewTitles.length > 0 && (
                    <div className="pt-3 border-t border-[var(--border-subtle)]">
                        <p className="text-xs text-[var(--text-dim)] mb-2">Pages in the database</p>
                        <ul className="text-sm text-[var(--text-muted)] space-y-1">
                            {status.previewTitles.map((t) => (
                                <li key={t} className="truncate">{t}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </section>

            <form onSubmit={saveDatabaseId} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-5 space-y-3">
                <label htmlFor="notion-db" className="block font-medium">Database</label>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    Paste the database URL, or the ID from its path. Not the <code className="font-code text-xs text-[var(--text)]">?v=</code> part, which is a view ID.
                    Share the database with your integration first.
                </p>
                <div className="flex gap-2">
                    <input
                        id="notion-db"
                        type="text"
                        value={databaseId}
                        onChange={(e) => setDatabaseId(e.target.value)}
                        placeholder="https://www.notion.so/…  or  1a2b3c4d-5e6f-…"
                        className={`${INPUT} flex-1`}
                    />
                    <button type="submit" disabled={saving || !databaseId.trim()} className={BTN}>
                        {saving ? "Saving…" : "Save"}
                    </button>
                </div>
            </form>

            <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-5 space-y-4">
                <h3 className="font-medium">Sync posts</h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    Pulls pages from your Notion database and creates or updates posts, matched by Notion page ID.
                    Only pages edited since the last sync are re-imported. Images uploaded to Notion are
                    downloaded and served from this site, because Notion&apos;s own image links expire after about an hour.
                </p>

                <div className="text-xs text-[var(--text-muted)] bg-[var(--bg)] p-4 rounded-md border border-[var(--border-subtle)] space-y-1.5 leading-relaxed">
                    <p className="text-sm font-medium text-[var(--text)] mb-2">Notion properties it reads</p>
                    <p><strong>Title</strong> (title) — required</p>
                    <p><strong>Status</strong> (select): Published / Draft</p>
                    <p>
                        <strong>Type</strong> (select): <strong>Writeup</strong> or <strong>Article</strong> — decides
                        whether it lands in /writeups or /blog. If missing, new pages with HTB/CTF metadata become writeups, others articles;
                        existing posts keep the type set in the admin.
                    </p>
                    <p><strong>Slug</strong>, <strong>Excerpt</strong>, <strong>Category</strong>, <strong>Tags</strong> — optional</p>
                    <p><strong>Cover</strong> (URL or files), <strong>Locked</strong> (checkbox)</p>
                    <p><strong>Platform</strong>, <strong>Machine Type</strong>, <strong>HTB Season</strong>, <strong>HTB Status</strong> — writeups only</p>
                    <p className="pt-2 text-[var(--text-dim)]">
                        Notion callouts become coloured boxes (⚠️ warning, 💡 tip, 🚩 flag, 🚨 danger), toggles become collapsible sections, and tables are kept.
                    </p>
                </div>

                {status?.lastSyncedAt && (
                    <p className="text-xs text-[var(--text-dim)]">
                        Last sync: {new Date(status.lastSyncedAt).toLocaleString()}
                        {status.lastResult && (
                            <> — {status.lastResult.created} created, {status.lastResult.updated} updated
                                {status.lastResult.unchanged !== undefined && <>, {status.lastResult.unchanged} unchanged</>}</>
                        )}
                    </p>
                )}

                {status?.lastResult?.errors && status.lastResult.errors.length > 0 && (
                    <div className="p-3 border border-[var(--red)]/30 rounded bg-[rgba(255,64,64,0.05)] max-h-40 overflow-y-auto">
                        {status.lastResult.errors.map((err, i) => (
                            <p key={i} className="text-xs text-[var(--red)] mb-1">
                                {err.title}: {err.message}
                            </p>
                        ))}
                    </div>
                )}

                <label className="flex items-start gap-3 cursor-pointer text-sm text-[var(--text-muted)]">
                    <input
                        type="checkbox"
                        checked={forceFull}
                        onChange={(e) => setForceFull(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[var(--green)]"
                    />
                    <span>
                        <strong className="text-[var(--text)] font-medium">Full resync.</strong> Re-import every page, even unchanged ones.
                        Use this once to repair old posts with broken Notion images. Overwrites edits made here to Notion-synced posts.
                    </span>
                </label>

                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={runSync}
                        disabled={!ready || syncing}
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                        {syncing ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <RefreshCw size={16} />
                        )}
                        {syncing ? "Syncing…" : forceFull ? "Full resync from Notion" : "Sync from Notion"}
                    </button>
                    <a
                        href="/blog"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-[var(--border)] text-sm text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/[0.04] transition-colors"
                    >
                        View blog <ExternalLink size={12} />
                    </a>
                </div>
            </section>

            {message && (
                <p className={`text-sm px-3 py-2.5 rounded-md border ${
                    message.includes("complete") || message.includes("saved")
                        ? "border-[var(--border)] text-[var(--text-muted)] bg-[var(--surface)]"
                        : "border-[rgba(248,113,113,0.3)] text-[var(--red)] bg-[rgba(248,113,113,0.06)]"
                }`}>
                    {message}
                </p>
            )}
        </div>
    );
}
