"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Share2, Clock, Copy, Trash2, CheckCircle2, Eye, AlertTriangle, Calendar, Shield, Tag, FlaskConical } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ExcerptField } from "@/components/admin/excerpt-field";
import { PostTypePicker } from "@/components/admin/post-type-picker";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { CoverImageField } from "@/components/admin/cover-image-field";
import { LockControl } from "@/components/admin/lock-control";
import { resolveExcerpt, type ExcerptContext } from "@/lib/generate-excerpt";
import { toPostType, type PostType } from "@/lib/post-types";

// ─── CVE Detection ─────────────────────────────────────────────────────────────
function extractCVEs(content: string): string[] {
    const matches = content.match(/CVE-\d{4}-\d{4,7}/gi) || [];
    return [...new Set(matches.map(c => c.toUpperCase()))];
}

// ─── Markdown Preview ─────────────────────────────────────────────────────────
function MarkdownPreview({ content }: { content: string }) {
    // Very lightweight preview using a simple HTML render
    const lines = content.split("\n");
    const html = lines.map(line => {
        const img = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/);
        if (img) return `<img src="${img[2].replace(/["<>]/g, "")}" alt="${img[1].replace(/["<>]/g, "")}" class="max-w-full rounded border border-[var(--border)] my-3" />`;
        if (line.startsWith("## ")) return `<h2 class="text-lg font-bold text-[var(--cyan)] mt-4 mb-2">${line.slice(3)}</h2>`;
        if (line.startsWith("# ")) return `<h1 class="text-xl font-bold text-[var(--green)] mt-4 mb-2">${line.slice(2)}</h1>`;
        if (line.startsWith("### ")) return `<h3 class="font-bold text-white mt-3 mb-1">${line.slice(4)}</h3>`;
        if (line.startsWith("```")) return line === "```" ? "</pre>" : `<pre class="bg-black rounded p-3 text-xs text-[var(--green)] overflow-x-auto my-2">`;
        if (line.startsWith("- ")) return `<li class="text-[var(--text-muted)] text-sm ml-4">• ${line.slice(2)}</li>`;
        if (line.trim() === "") return "<br/>";
        return `<p class="text-[rgba(255,255,255,0.8)] text-sm leading-relaxed">${line.replace(/`([^`]+)`/g, '<code class="bg-[rgba(0,255,65,0.1)] text-[var(--green)] px-1 rounded text-xs">$1</code>').replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>`;
    }).join("\n");
    return <div className="mono text-sm space-y-1 max-h-full overflow-y-auto" dangerouslySetInnerHTML={{ __html: html }} />;
}

// ─── Component ─────────────────────────────────────────────────────────────────
export function EditPostForm({ post }: { post: any }) {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [savedAt, setSavedAt] = useState<Date | null>(null);
    const [error, setError] = useState("");

    const [postType, setPostType] = useState<PostType>(toPostType(post.type) ?? "WRITEUP");
    const isWriteup = postType === "WRITEUP";

    // Content/Status
    const [isLocked, setIsLocked] = useState(post.isLocked);
    const [contentText, setContentText] = useState(post.content || "");
    const [titleText, setTitleText] = useState(post.title || "");
    const [excerptText, setExcerptText] = useState(post.excerpt || "");
    const [tagsText, setTagsText] = useState<string>(
        post.tags?.map((t: { tag?: { name: string } }) => t.tag?.name).filter(Boolean).join(", ") ?? ""
    );
    const [showPreview, setShowPreview] = useState(false);

    // Pipeline
    const [pipeline, setPipeline] = useState(post.pipeline || "DRAFT");
    const PIPELINE_STAGES = ["DRAFT", "IN_REVIEW", "READY", "PUBLISHED"] as const;
    const pipelineColors: Record<string, string> = {
        DRAFT: "var(--text-muted)",
        IN_REVIEW: "#f59e0b",
        READY: "#3b82f6",
        PUBLISHED: "var(--green)",
    };

    // Scheduling
    const [publishAt, setPublishAt] = useState<string>(post.publishAt ? new Date(post.publishAt).toISOString().split('T')[0] : "");

    // HTB
    const [htbSeason, setHtbSeason] = useState(post.htbSeason?.toString() || "");
    const [htbStatus, setHtbStatus] = useState(post.htbStatus || "");
    const [platform, setPlatform] = useState<string>(post.platform || "");
    const [machineType, setMachineType] = useState<string>(post.machineType || "");

    const excerptContext = (): ExcerptContext => ({
        title: titleText,
        tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        htbSeason: htbSeason ? parseInt(htbSeason, 10) : null,
        htbStatus: htbStatus || null,
        platform: platform || null,
        machineType: machineType || null,
        type: postType,
    });

    // Share Link State
    const [shareToken, setShareToken] = useState<string | null>(post.shareToken || null);
    const [shareExpiresAt, setShareExpiresAt] = useState<string | null>(post.shareExpiresAt || null);
    const [shareMaxViews, setShareMaxViews] = useState<number | null>(post.shareMaxViews || null);
    const [shareViewCount, setShareViewCount] = useState<number>(post.shareViewCount || 0);
    const [shareLoading, setShareLoading] = useState(false);
    const [shareDuration, setShareDuration] = useState("60");
    const [burnAfterReading, setBurnAfterReading] = useState(false);
    const [maxViews, setMaxViews] = useState("3");
    const [copied, setCopied] = useState(false);

    // Access Logs
    const [accessLogs, setAccessLogs] = useState<any[]>([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [showLogs, setShowLogs] = useState(false);

    // CVE Auto-detection
    const [detectedCVEs, setDetectedCVEs] = useState<string[]>([]);

    function handleContentChange(val: string) {
        setContentText(val);
        setDetectedCVEs(extractCVEs(val));
    }

    function addCVEsToTags() {
        const tagsInput = document.querySelector<HTMLInputElement>('input[name="tags"]');
        if (!tagsInput) return;
        const existing = tagsInput.value.split(",").map(t => t.trim()).filter(Boolean);
        const merged = [...new Set([...existing, ...detectedCVEs])].join(", ");
        tagsInput.value = merged;
        setDetectedCVEs([]);
    }

    async function loadAccessLogs() {
        setLogsLoading(true);
        setShowLogs(true);
        const res = await fetch(`/api/admin/posts/${post.id}/share-logs`);
        if (res.ok) {
            const data = await res.json();
            setAccessLogs(data.logs || []);
            setShareViewCount(data.viewCount || 0);
        }
        setLogsLoading(false);
    }

    async function handleGenerateShareLink() {
        setShareLoading(true);
        const res = await fetch(`/api/admin/posts/${post.id}/share`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                expiresInMinutes: parseInt(shareDuration),
                maxViews: burnAfterReading ? parseInt(maxViews) : null
            }),
        });
        setShareLoading(false);
        if (res.ok) {
            const data = await res.json();
            setShareToken(data.shareToken);
            setShareExpiresAt(data.shareExpiresAt);
            setShareMaxViews(data.shareMaxViews);
            setShareViewCount(0);
        } else {
            alert("Failed to generate share link.");
        }
    }

    async function handleRevokeShareLink() {
        setShareLoading(true);
        const res = await fetch(`/api/admin/posts/${post.id}/share`, { method: "DELETE" });
        setShareLoading(false);
        if (res.ok) {
            setShareToken(null);
            setShareExpiresAt(null);
            setShareMaxViews(null);
            setShareViewCount(0);
            setAccessLogs([]);
            setShowLogs(false);
        } else {
            alert("Failed to revoke share link.");
        }
    }

    function copyLink() {
        if (!shareToken) return;
        const url = `${window.location.origin}/blog/shared/${shareToken}`;
        navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        // Read the clicked button directly — a setState in its onClick isn't visible here yet.
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const status = submitter?.value === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
        setSaving(true);
        setError("");
        const form = e.currentTarget;
        const data = new FormData(form);

        const res = await fetch(`/api/admin/posts/${post.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                type: postType,
                title: data.get("title"),
                content: contentText,
                excerpt: resolveExcerpt(
                    excerptText || (data.get("excerpt") as string),
                    contentText,
                    excerptContext()
                ),
                status,
                isLocked,
                // The password field only exists while locked; never send null.
                password: isLocked ? (data.get("password") as string | null) || undefined : undefined,
                coverImage: data.get("coverImage"),
                category: data.get("category"),
                tags: (data.get("tags") as string)?.split(",").map(t => t.trim()).filter(Boolean),
                pipeline,
                publishAt: publishAt || null,
                htbSeason: isWriteup && htbSeason ? parseInt(htbSeason) : null,
                htbStatus: isWriteup ? htbStatus || null : null,
                platform: isWriteup ? platform || null : null,
                machineType: isWriteup ? machineType || null : null,
            }),
        });

        setSaving(false);
        if (res.ok) {
            setSavedAt(new Date());
            router.refresh();
        } else {
            const err = await res.json();
            const msg = typeof err.error === "string" ? err.error : JSON.stringify(err.error);
            setError(msg || "Update failed.");
        }
    }

    return (
        <div className="max-w-4xl mx-auto px-6 py-8">
            <div className="flex items-center justify-between mb-8">
                <h1 className="mono text-2xl font-bold text-[var(--green)]">
                    <span className="text-[var(--text-dim)]">{"// "}</span>edit {isWriteup ? "writeup" : "article"}
                </h1>
                <div className="flex items-center gap-4">
                    {post.status === "PUBLISHED" && (
                        <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" className="mono text-xs text-[var(--cyan)] hover:underline">
                            View live ↗
                        </a>
                    )}
                    <a href="/admin" className="mono text-xs text-[var(--text-muted)] hover:text-[var(--red)] transition-colors">
                        ← Back to admin
                    </a>
                </div>
            </div>

            {post.notionPageId && (
                <p className="mb-6 mono text-[11px] p-3 rounded border border-[var(--border-cyan)] text-[var(--cyan)] bg-[rgba(0,245,255,0.04)]">
                    This post is synced from Notion. Edits made here will be overwritten the next time it changes in Notion.
                </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">

                <PostTypePicker value={postType} onChange={setPostType} />

                {/* ── Pipeline Status ─────────────────────────── */}
                <div className="glass p-5 space-y-3">
                    <h3 className="mono text-xs text-[var(--text-dim)] uppercase font-bold tracking-widest flex items-center gap-2">
                        <Shield size={12} /> Workflow Pipeline
                    </h3>
                    <div className="flex items-center gap-2 flex-wrap">
                        {PIPELINE_STAGES.map(stage => (
                            <button
                                key={stage}
                                type="button"
                                onClick={() => setPipeline(stage)}
                                style={{ borderColor: pipeline === stage ? pipelineColors[stage] : undefined, color: pipeline === stage ? pipelineColors[stage] : undefined }}
                                className={`mono text-[10px] px-3 py-1.5 rounded uppercase tracking-widest font-bold border transition-all ${pipeline === stage ? "bg-[rgba(255,255,255,0.08)]" : "border-[var(--border)] text-[var(--text-dim)] hover:border-[var(--text-muted)]"}`}
                            >
                                {stage === "IN_REVIEW" ? "IN REVIEW" : stage}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Title ───────────────────────────────────── */}
                <div>
                    <label className="mono text-xs text-[var(--text-muted)] uppercase font-bold mb-2 block">Title *</label>
                    <input
                        name="title"
                        value={titleText}
                        onChange={(e) => setTitleText(e.target.value)}
                        required
                        className="w-full px-4 py-3 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors"
                    />
                </div>

                {/* ── HTB Season Badge ─────────────────────────── */}
                {isWriteup && (
                <div className="glass p-5 space-y-3">
                    <h3 className="mono text-xs text-[var(--text-dim)] uppercase font-bold tracking-widest flex items-center gap-2">
                        <FlaskConical size={12} /> HTB Machine Metadata
                    </h3>
                    <div className="flex items-center gap-4 flex-wrap">
                        <div>
                            <label className="mono text-[10px] text-[var(--text-muted)] uppercase mb-1 block">Season #</label>
                            <input
                                type="number"
                                value={htbSeason}
                                onChange={e => setHtbSeason(e.target.value)}
                                min={1}
                                placeholder="e.g. 10"
                                className="w-24 px-3 py-2 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--cyan)] transition-colors"
                            />
                        </div>
                        <div>
                            <label className="mono text-[10px] text-[var(--text-muted)] uppercase mb-1 block">Machine Status</label>
                            <div className="flex gap-2">
                                {["ACTIVE", "RETIRED"].map(s => (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => setHtbStatus(s)}
                                        className={`mono text-[10px] px-3 py-1.5 rounded uppercase tracking-widest font-bold border transition-all ${htbStatus === s
                                            ? s === "ACTIVE"
                                                ? "border-[var(--red)] text-[var(--red)] bg-[rgba(255,64,64,0.1)]"
                                                : "border-[var(--green)] text-[var(--green)] bg-[rgba(0,255,65,0.1)]"
                                            : "border-[var(--border)] text-[var(--text-dim)] hover:border-[var(--text-muted)]"
                                            }`}
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {htbSeason && (
                            <div className="flex items-center gap-2 px-3 py-1.5 bg-[rgba(0,245,255,0.05)] border border-[rgba(0,245,255,0.2)] rounded">
                                <span className="mono text-[10px] text-[var(--cyan)]">Season {htbSeason}</span>
                                <span className="w-1 h-1 rounded-full bg-[var(--text-dim)]" />
                                <span className={`mono text-[10px] font-bold ${htbStatus === "ACTIVE" ? "text-[var(--red)]" : "text-[var(--green)]"}`}>
                                    {htbStatus}
                                </span>
                            </div>
                        )}
                    </div>
                    <p className="mono text-[10px] text-[var(--text-muted)]">
                        Shows a season and Active/Retired badge on the writeup. Locking is separate — choose it below.
                    </p>
                </div>
                )}

                {/* ── Lock / Access ────────────────────────────── */}
                <LockControl
                    isLocked={isLocked}
                    onChange={setIsLocked}
                    noun={isWriteup ? "writeup" : "article"}
                    hasExistingPassword={!!post.postPasswordHash}
                />

                {/* ── Share Draft ──────────────────────────────── */}
                <div className="p-4 bg-[rgba(0,245,255,0.05)] border border-[rgba(0,245,255,0.2)] rounded space-y-4">
                    <div className="flex items-center gap-3">
                        <Share2 size={16} className="text-[var(--cyan)]" />
                        <span className="mono text-sm text-[var(--cyan)] font-bold">SHARE DRAFT PREVIEW</span>
                    </div>

                    {shareToken ? (
                        <div className="space-y-3 pl-7">
                            {/* Link + copy */}
                            <div className="flex items-center gap-2 bg-[rgba(0,0,0,0.3)] p-2 rounded border border-[rgba(0,245,255,0.2)]">
                                <code className="text-xs text-white mono truncate flex-1 select-all">
                                    {typeof window !== "undefined" ? window.location.origin : ""}/blog/shared/{shareToken.substring(0, 8)}...
                                </code>
                                <button type="button" onClick={copyLink} className="text-[var(--cyan)] hover:text-white transition-colors p-1">
                                    {copied ? <CheckCircle2 size={14} className="text-[var(--green)]" /> : <Copy size={14} />}
                                </button>
                            </div>
                            {/* Meta row */}
                            <div className="flex flex-wrap items-center gap-3 text-[10px] mono text-[var(--text-dim)]">
                                <span className="flex items-center gap-1"><Clock size={10} /> Exp: {shareExpiresAt ? new Date(shareExpiresAt).toLocaleString() : "—"}</span>
                                {shareMaxViews && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 bg-[rgba(255,64,64,0.1)] border border-[rgba(255,64,64,0.2)] rounded text-[var(--red)]">
                                        <Eye size={10} /> {shareViewCount}/{shareMaxViews} views
                                    </span>
                                )}
                                <button type="button" onClick={loadAccessLogs} disabled={logsLoading} className="flex items-center gap-1 text-[var(--cyan)] hover:underline ml-auto">
                                    <Eye size={10} /> {showLogs ? "Refresh" : "View"} Access Log
                                </button>
                                <button type="button" onClick={handleRevokeShareLink} disabled={shareLoading} className="text-[var(--red)] hover:underline flex items-center gap-1">
                                    <Trash2 size={10} /> REVOKE
                                </button>
                            </div>
                            {/* Access Logs */}
                            {showLogs && (
                                <div className="bg-[rgba(0,0,0,0.4)] border border-[rgba(0,245,255,0.1)] rounded p-3 space-y-2 max-h-48 overflow-y-auto">
                                    <div className="mono text-[10px] text-[var(--cyan)] uppercase font-bold mb-2">Access Log</div>
                                    {logsLoading ? (
                                        <div className="mono text-[10px] text-[var(--text-muted)]">Loading...</div>
                                    ) : accessLogs.length === 0 ? (
                                        <div className="mono text-[10px] text-[var(--text-muted)]">No accesses yet.</div>
                                    ) : (
                                        accessLogs.map((log: any) => (
                                            <div key={log.id} className="flex items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.04)] pb-1.5 last:border-0">
                                                <span className="mono text-[10px] font-bold text-white">{log.ip}</span>
                                                <span className="mono text-[9px] text-[var(--text-muted)] truncate max-w-[180px]">{log.userAgent?.split(" ")[0]}</span>
                                                <span className="mono text-[9px] text-[var(--text-dim)] whitespace-nowrap">
                                                    {formatDistanceToNow(new Date(log.accessedAt), { addSuffix: true })}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="pl-7 space-y-3">
                            <div className="flex items-center gap-3 flex-wrap">
                                <select
                                    className="bg-[rgba(0,0,0,0.3)] border border-[rgba(0,245,255,0.2)] text-[var(--cyan)] mono text-xs p-2 rounded focus:outline-none"
                                    value={shareDuration}
                                    onChange={e => setShareDuration(e.target.value)}
                                >
                                    <option value="1">1 Minute</option>
                                    <option value="10">10 Minutes</option>
                                    <option value="25">25 Minutes</option>
                                    <option value="60">1 Hour</option>
                                    <option value="360">6 Hours</option>
                                    <option value="1440">24 Hours</option>
                                </select>
                                <button
                                    type="button"
                                    onClick={handleGenerateShareLink}
                                    disabled={shareLoading}
                                    className="px-4 py-2 bg-[rgba(0,245,255,0.1)] hover:bg-[var(--cyan)] text-[var(--cyan)] hover:text-black border border-[var(--cyan)] rounded mono text-[10px] uppercase font-bold tracking-wider transition-all disabled:opacity-50"
                                >
                                    {shareLoading ? "GENERATING..." : "GENERATE SECURE LINK"}
                                </button>
                            </div>
                            {/* Burn After Reading */}
                            <label className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={burnAfterReading}
                                    onChange={e => setBurnAfterReading(e.target.checked)}
                                    className="w-3.5 h-3.5 accent-[var(--red)]"
                                />
                                <span className="mono text-[10px] text-[var(--red)] font-bold flex items-center gap-1.5">
                                    <AlertTriangle size={11} /> BURN AFTER READING
                                </span>
                                {burnAfterReading && (
                                    <select
                                        value={maxViews}
                                        onChange={e => setMaxViews(e.target.value)}
                                        className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,64,64,0.3)] text-[var(--red)] mono text-[10px] p-1 rounded focus:outline-none"
                                    >
                                        <option value="1">1 view</option>
                                        <option value="3">3 views</option>
                                        <option value="5">5 views</option>
                                        <option value="10">10 views</option>
                                    </select>
                                )}
                            </label>
                        </div>
                    )}
                    <p className="mono text-xs text-[var(--text-muted)] ml-7">
                        Generate a cryptographically secure preview link. Expires automatically. Optional burn-after-reading limits total views.
                    </p>
                </div>

                {/* ── Content Editor ───────────────────────────── */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="mono text-xs text-[var(--text-muted)] uppercase font-bold">Content — Markdown supported *</label>
                        <button
                            type="button"
                            onClick={() => setShowPreview(v => !v)}
                            className="mono text-[10px] text-[var(--cyan)] border border-[rgba(0,245,255,0.3)] px-3 py-1 rounded hover:bg-[rgba(0,245,255,0.08)] transition-colors"
                        >
                            {showPreview ? "⟵ EDITOR" : "PREVIEW ⟶"}
                        </button>
                    </div>
                    {showPreview ? (
                        <div className="w-full min-h-[600px] p-4 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded">
                            <MarkdownPreview content={contentText} />
                        </div>
                    ) : (
                        <MarkdownEditor
                            name="content"
                            value={contentText}
                            onChange={handleContentChange}
                            required
                            placeholder="// supports code blocks, tables, images — paste screenshots directly"
                            className="w-full h-[600px] px-4 py-3 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors resize-none font-mono leading-relaxed"
                        />
                    )}

                    {/* CVE Auto-Tagger */}
                    {detectedCVEs.length > 0 && (
                        <div className="mt-2 flex items-center gap-3 flex-wrap">
                            <span className="mono text-[10px] text-[var(--cyan)] flex items-center gap-1"><Tag size={11} /> Auto-detected:</span>
                            {detectedCVEs.map(cve => (
                                <span key={cve} className="mono text-[10px] px-2 py-0.5 bg-[rgba(0,245,255,0.1)] border border-[rgba(0,245,255,0.2)] text-[var(--cyan)] rounded">{cve}</span>
                            ))}
                            <button
                                type="button"
                                onClick={addCVEsToTags}
                                className="mono text-[10px] text-[var(--green)] border border-[rgba(0,255,65,0.3)] px-2 py-0.5 rounded hover:bg-[rgba(0,255,65,0.08)] transition-colors"
                            >
                                + Add to Tags
                            </button>
                        </div>
                    )}
                </div>

                {/* ── Cover Image ─────────────────────────────── */}
                <CoverImageField
                    name="coverImage"
                    label={isWriteup ? "Machine avatar" : "Cover image"}
                    defaultValue={post.coverImage ?? ""}
                    placeholder="https://…"
                />

                {/* ── Category ────────────────────────────────── */}
                <div>
                    <label className="mono text-xs text-[var(--text-muted)] uppercase font-bold mb-2 block">Category</label>
                    <input
                        name="category"
                        defaultValue={post.category?.name ?? ""}
                        placeholder="CTF, Web Security, Writeups..."
                        className="w-full px-4 py-3 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors"
                    />
                </div>

                {/* ── Tags ────────────────────────────────────── */}
                <div>
                    <label className="mono text-xs text-[var(--text-muted)] uppercase font-bold mb-2 block">Tags (comma-separated)</label>
                    <input
                        name="tags"
                        value={tagsText}
                        onChange={(e) => setTagsText(e.target.value)}
                        placeholder="htb, linux, ssti, privesc"
                        className="w-full px-4 py-3 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors"
                    />
                </div>

                <ExcerptField
                    content={contentText}
                    title={titleText}
                    value={excerptText}
                    onChange={setExcerptText}
                    tags={tagsText}
                    htbSeason={htbSeason}
                    htbStatus={htbStatus}
                    platform={platform}
                    machineType={machineType}
                    postType={postType}
                    initialManual={!!post.excerpt}
                />

                {/* ── Schedule Publishing ─────────────────────── */}
                <div className="p-4 bg-[rgba(0,255,65,0.03)] border border-[rgba(0,255,65,0.2)] rounded space-y-3">
                    <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-[var(--green)]" />
                        <span className="mono text-xs text-[var(--green)] font-bold uppercase tracking-wider">Schedule Publishing</span>
                    </div>
                    <input
                        type="datetime-local"
                        value={publishAt}
                        onChange={e => setPublishAt(e.target.value)}
                        style={{ colorScheme: "dark" }}
                        className="px-3 py-2 bg-[rgba(0,0,0,0.3)] border border-[rgba(0,255,65,0.2)] rounded mono text-sm text-[var(--green)] focus:outline-none focus:border-[var(--green)] transition-colors"
                    />
                    {publishAt && (
                        <button type="button" onClick={() => setPublishAt("")} className="mono text-[10px] text-[var(--text-muted)] hover:text-[var(--red)]">
                            ✕ Clear Schedule
                        </button>
                    )}
                    <p className="mono text-[10px] text-[var(--text-muted)]">
                        The post will automatically publish at this date/time. Leave empty to publish manually.
                    </p>
                </div>

                {/* ── Action Buttons ───────────────────────────── */}
                {error && (
                    <p className="mono text-sm text-[var(--red)] border border-[rgba(255,64,64,0.3)] p-3 rounded">{error}</p>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                        type="submit"
                        value="PUBLISHED"
                        disabled={saving}
                        className="px-8 py-3 bg-[var(--green)] text-black mono text-sm font-bold rounded hover:bg-[rgba(0,255,65,0.8)] transition-colors disabled:opacity-50"
                    >
                        {saving ? "SAVING..." : "Publish & Save"}
                    </button>
                    <button
                        type="submit"
                        value="DRAFT"
                        disabled={saving}
                        className="px-8 py-3 border border-[var(--border)] text-[var(--text-muted)] mono text-sm rounded hover:border-[var(--green)] hover:text-[var(--green)] transition-colors disabled:opacity-50"
                    >
                        Save as Draft
                    </button>
                    {savedAt && !saving && (
                        <span className="mono text-xs text-[var(--green)]">✓ Saved {savedAt.toLocaleTimeString()}</span>
                    )}
                    <a href="/admin" className="mono text-sm text-[var(--text-muted)] hover:text-[var(--red)] transition-colors ml-auto">
                        Cancel
                    </a>
                </div>
            </form>
        </div>
    );
}
