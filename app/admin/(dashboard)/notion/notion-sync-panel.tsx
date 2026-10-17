"use client";

import { useCallback, useEffect, useState } from "react";
import {
    RefreshCw, Database, CheckCircle2, AlertTriangle,
    Link2, Loader2, ExternalLink
} from "lucide-react";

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
            <div className="glass p-6 border-l-4 border-l-[var(--cyan)] space-y-4">
                <h3 className="mono text-sm font-bold text-white flex items-center gap-2">
                    <Database size={16} className="text-[var(--cyan)]" />
                    Connection_Status
                </h3>

                {loading ? (
                    <p className="mono text-xs text-[var(--text-muted)] flex items-center gap-2">
                        <Loader2 size={14} className="animate-spin" /> Probing Notion uplink...
                    </p>
                ) : (
                    <ul className="space-y-2 mono text-xs">
                        <li className="flex items-center gap-2">
                            {status?.hasApiKey ? (
                                <CheckCircle2 size={14} className="text-[var(--green)]" />
                            ) : (
                                <AlertTriangle size={14} className="text-[var(--red)]" />
                            )}
                            API key {status?.hasApiKey ? "configured" : "missing (set NOTION_API_KEY in .env)"}
                        </li>
                        <li className="flex items-center gap-2">
                            {status?.configured ? (
                                <CheckCircle2 size={14} className="text-[var(--green)]" />
                            ) : (
                                <AlertTriangle size={14} className="text-[var(--orange)]" />
                            )}
                            Database {status?.configured ? `linked: ${status.databaseTitle}` : (status?.reason || "not configured")}
                        </li>
                    </ul>
                )}

                {status?.previewTitles && status.previewTitles.length > 0 && (
                    <div className="pt-2 border-t border-[var(--border-subtle)]">
                        <p className="mono text-[10px] text-[var(--text-dim)] uppercase mb-2">Preview pages</p>
                        <ul className="mono text-xs text-[var(--text-muted)] space-y-1">
                            {status.previewTitles.map((t) => (
                                <li key={t}>• {t}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            <form onSubmit={saveDatabaseId} className="glass p-6 space-y-4">
                <label className="mono text-[10px] text-[var(--cyan)] uppercase tracking-widest flex items-center gap-1.5">
                    <Link2 size={12} /> NOTION_DATABASE_ID
                </label>
                <p className="mono text-[10px] text-[var(--text-dim)] leading-relaxed">
                    Paste your full Notion database URL or the ID in the path —{" "}
                    <strong>not</strong> the <code className="text-[var(--orange)]">?v=</code> part
                    (that is a view id). Example path id:{" "}
                    <code className="text-[var(--cyan)]">1a2b3c4d-5e6f-7a8b-9c0d-ef1234567890</code>.
                    Share the database with your integration first.
                </p>
                <input
                    type="text"
                    value={databaseId}
                    onChange={(e) => setDatabaseId(e.target.value)}
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    className="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(0,245,255,0.2)] focus:border-[var(--cyan)] mono text-sm p-3 rounded text-white outline-none"
                />
                <button
                    type="submit"
                    disabled={saving || !databaseId.trim()}
                    className="px-4 py-2 border border-[var(--cyan)] text-[var(--cyan)] mono text-xs rounded hover:bg-[var(--cyan-glow)] disabled:opacity-50"
                >
                    {saving ? "Saving..." : "Save database ID"}
                </button>
            </form>

            <div className="glass p-6 space-y-4">
                <h3 className="mono text-sm font-bold text-white">Sync posts</h3>
                <p className="mono text-[10px] text-[var(--text-dim)] leading-relaxed">
                    Pulls pages from your Notion database and creates or updates posts, matched by Notion page ID.
                    Only pages edited since the last sync are re-imported. Images uploaded to Notion are
                    downloaded and served from this site, because Notion&apos;s own image links expire after about an hour.
                </p>

                <div className="mono text-[10px] text-[var(--text-muted)] bg-black/30 p-4 rounded border border-[var(--border-subtle)] space-y-1">
                    <p className="text-[var(--cyan)] font-bold uppercase mb-2">Expected Notion properties</p>
                    <p><strong>Title</strong> (title) — required</p>
                    <p><strong>Status</strong> (select): Published / Draft</p>
                    <p>
                        <strong className="text-[var(--purple)]">Type</strong> (select): <strong>Writeup</strong> or <strong>Article</strong> — decides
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
                    <p className="mono text-[10px] text-[var(--text-dim)]">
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
                            <p key={i} className="mono text-[10px] text-[var(--red)] mb-1">
                                {err.title}: {err.message}
                            </p>
                        ))}
                    </div>
                )}

                <label className="flex items-start gap-3 cursor-pointer mono text-[11px] text-[var(--text-muted)]">
                    <input
                        type="checkbox"
                        checked={forceFull}
                        onChange={(e) => setForceFull(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[var(--orange)]"
                    />
                    <span>
                        <strong className="text-[var(--orange)]">Full resync</strong> — re-import every page, even unchanged ones.
                        Use this once to repair old posts with broken Notion images. Overwrites edits made here to Notion-synced posts.
                    </span>
                </label>

                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={runSync}
                        disabled={!ready || syncing}
                        className="flex items-center gap-2 px-6 py-3 bg-[var(--green)] text-black font-bold mono text-sm rounded hover:opacity-90 disabled:opacity-50"
                    >
                        {syncing ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <RefreshCw size={16} />
                        )}
                        {syncing ? "Syncing..." : forceFull ? "Full resync from Notion" : "Sync from Notion"}
                    </button>
                    <a
                        href="/blog"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-3 border border-[var(--border)] text-[var(--text-muted)] mono text-xs rounded hover:text-[var(--cyan)]"
                    >
                        View blog <ExternalLink size={12} />
                    </a>
                </div>
            </div>

            {message && (
                <p className={`mono text-xs p-3 rounded border ${
                    message.includes("complete") || message.includes("saved")
                        ? "border-[var(--green)]/30 text-[var(--green)] bg-[rgba(0,255,65,0.05)]"
                        : "border-[var(--red)]/30 text-[var(--red)] bg-[rgba(255,64,64,0.05)]"
                }`}>
                    {message}
                </p>
            )}
        </div>
    );
}
