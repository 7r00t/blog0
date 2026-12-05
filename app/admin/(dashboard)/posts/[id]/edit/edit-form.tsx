"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Clock, Copy, ExternalLink, Eye, Link2, Tag } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ExcerptField } from "@/components/admin/excerpt-field";
import { PostTypePicker } from "@/components/admin/post-type-picker";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { CoverImageField } from "@/components/admin/cover-image-field";
import { LockControl } from "@/components/admin/lock-control";
import { INPUT, SELECT, Field, Panel, StagePicker, MachineStatusPicker } from "@/components/admin/editor-ui";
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
        const existing = tagsText.split(",").map(t => t.trim()).filter(Boolean);
        setTagsText([...new Set([...existing, ...detectedCVEs])].join(", "));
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

    const noun = isWriteup ? "writeup" : "article";

    return (
        <form onSubmit={handleSubmit} className="min-h-screen">
            {/* Sticky action bar: saving is always one click away. */}
            <div className="sticky top-14 lg:top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg)]/90 backdrop-blur">
                <div className="max-w-6xl mx-auto px-5 md:px-8 h-14 flex items-center gap-3">
                    <Link href="/admin" className="p-1.5 -ml-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/[0.04]" aria-label="Back to dashboard">
                        <ArrowLeft size={18} />
                    </Link>
                    <h1 className="text-sm font-medium truncate">
                        Edit {noun}
                        <span className="ml-2 inline-flex items-center gap-1.5 text-xs font-normal text-[var(--text-dim)]">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: post.status === "PUBLISHED" ? "var(--green)" : "var(--text-dim)" }} aria-hidden />
                            {post.status === "PUBLISHED" ? "Published" : "Draft"}
                        </span>
                    </h1>
                    <div className="ml-auto flex items-center gap-2">
                        {savedAt && !saving && (
                            <span className="hidden md:inline text-xs text-[var(--text-dim)]">Saved {savedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        )}
                        {post.status === "PUBLISHED" && (
                            <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex h-8 px-3 items-center gap-1.5 rounded-md text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
                                View <ExternalLink size={13} />
                            </a>
                        )}
                        <button
                            type="submit"
                            value="DRAFT"
                            disabled={saving}
                            className="h-8 px-3 rounded-md border border-[var(--border)] text-sm hover:bg-white/[0.04] transition-colors disabled:opacity-50"
                        >
                            {post.status === "PUBLISHED" ? "Unpublish" : "Save draft"}
                        </button>
                        <button
                            type="submit"
                            value="PUBLISHED"
                            disabled={saving}
                            className="h-8 px-3 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                            {saving ? "Saving…" : post.status === "PUBLISHED" ? "Update" : publishAt ? "Schedule" : "Publish"}
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-5 md:px-8 py-8">
                {post.notionPageId && (
                    <p className="mb-6 text-sm text-[var(--text-muted)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 rounded-md">
                        Synced from Notion. Changes made here are overwritten the next time the page changes in Notion.
                    </p>
                )}
                {error && (
                    <p className="mb-6 text-sm text-[var(--red)] border border-[rgba(248,113,113,0.3)] bg-[rgba(248,113,113,0.06)] px-3 py-2.5 rounded-md">{error}</p>
                )}

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
                    {/* ── Main column ─────────────────────────── */}
                    <div className="space-y-6 min-w-0">
                        <div>
                            <label htmlFor="post-title" className="sr-only">Title</label>
                            <input
                                id="post-title"
                                name="title"
                                value={titleText}
                                onChange={(e) => setTitleText(e.target.value)}
                                required
                                placeholder="Title"
                                className="w-full bg-transparent border-0 px-0 text-2xl! font-semibold tracking-tight text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none"
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <span className="text-sm font-medium">Content <span className="text-[var(--text-dim)] font-normal">· Markdown</span></span>
                                <div className="flex p-0.5 rounded-md border border-[var(--border)] text-xs">
                                    {[
                                        { key: false, label: "Write" },
                                        { key: true, label: "Preview" },
                                    ].map((t) => (
                                        <button
                                            key={t.label}
                                            type="button"
                                            onClick={() => setShowPreview(t.key)}
                                            className={`px-2.5 h-6 rounded ${showPreview === t.key ? "bg-[var(--surface-2)] text-[var(--text)]" : "text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                                        >
                                            {t.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            {showPreview ? (
                                <div className="w-full min-h-[560px] p-5 bg-[var(--surface)] border border-[var(--border)] rounded-md">
                                    <MarkdownPreview content={contentText} />
                                </div>
                            ) : (
                                <MarkdownEditor
                                    name="content"
                                    value={contentText}
                                    onChange={handleContentChange}
                                    required
                                    placeholder="Write in Markdown. Code blocks, tables and images work, and you can paste screenshots straight in."
                                    className="mono w-full h-[560px] px-4 py-3 bg-[var(--surface)] border border-[var(--border)] rounded-md text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none focus:border-white/25 transition-colors resize-y leading-relaxed"
                                />
                            )}

                            {/* CVE auto-tagger */}
                            {detectedCVEs.length > 0 && (
                                <div className="mt-2 flex items-center gap-2 flex-wrap text-xs">
                                    <span className="text-[var(--text-muted)] flex items-center gap-1"><Tag size={12} /> CVEs found:</span>
                                    {detectedCVEs.map((cve) => (
                                        <code key={cve} className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]">{cve}</code>
                                    ))}
                                    <button type="button" onClick={addCVEsToTags} className="text-[var(--green)] hover:underline underline-offset-4">
                                        Add to tags
                                    </button>
                                </div>
                            )}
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
                    </div>

                    {/* ── Settings rail ───────────────────────── */}
                    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
                        <Panel>
                            <PostTypePicker value={postType} onChange={setPostType} />
                            <StagePicker value={pipeline} onChange={setPipeline} />
                        </Panel>

                        <Panel>
                            <LockControl
                                isLocked={isLocked}
                                onChange={setIsLocked}
                                noun={noun}
                                hasExistingPassword={!!post.postPasswordHash}
                            />
                            <Field
                                label="Schedule"
                                htmlFor="publish-at"
                                hint={publishAt ? (
                                    <button type="button" onClick={() => setPublishAt("")} className="hover:text-[var(--red)]">Clear schedule</button>
                                ) : "Leave empty to publish right away."}
                            >
                                <input
                                    id="publish-at"
                                    type="datetime-local"
                                    value={publishAt}
                                    onChange={(e) => setPublishAt(e.target.value)}
                                    className={INPUT}
                                />
                            </Field>
                        </Panel>

                        {/* Share a private preview link */}
                        <Panel title="Preview link">
                            {shareToken ? (
                                <div className="space-y-3">
                                    <div className="flex items-center gap-1 h-9 pl-3 pr-1 rounded-md bg-[var(--bg)] border border-[var(--border)]">
                                        <code className="text-xs text-[var(--text-muted)] truncate flex-1 select-all">
                                            /blog/shared/{shareToken.substring(0, 10)}…
                                        </code>
                                        <button type="button" onClick={copyLink} aria-label="Copy link" className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/[0.04]">
                                            {copied ? <Check size={14} className="text-[var(--green)]" /> : <Copy size={14} />}
                                        </button>
                                    </div>
                                    <div className="space-y-1 text-xs text-[var(--text-dim)]">
                                        <p className="flex items-center gap-1.5"><Clock size={12} /> Expires {shareExpiresAt ? new Date(shareExpiresAt).toLocaleString() : "—"}</p>
                                        {shareMaxViews && (
                                            <p className="flex items-center gap-1.5"><Eye size={12} /> {shareViewCount} of {shareMaxViews} views used</p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 text-xs">
                                        <button type="button" onClick={loadAccessLogs} disabled={logsLoading} className="text-[var(--text-muted)] hover:text-[var(--text)]">
                                            {showLogs ? "Refresh log" : "Access log"}
                                        </button>
                                        <button type="button" onClick={handleRevokeShareLink} disabled={shareLoading} className="ml-auto text-[var(--red)] hover:underline underline-offset-4">
                                            Revoke
                                        </button>
                                    </div>
                                    {showLogs && (
                                        <div className="rounded-md border border-[var(--border)] bg-[var(--bg)] max-h-48 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                                            {logsLoading ? (
                                                <p className="px-3 py-2 text-xs text-[var(--text-dim)]">Loading…</p>
                                            ) : accessLogs.length === 0 ? (
                                                <p className="px-3 py-2 text-xs text-[var(--text-dim)]">No one has opened it yet.</p>
                                            ) : (
                                                accessLogs.map((log: any) => (
                                                    <div key={log.id} className="px-3 py-2 text-xs">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="font-code text-[var(--text)]">{log.ip}</span>
                                                            <span className="text-[var(--text-dim)] whitespace-nowrap">
                                                                {formatDistanceToNow(new Date(log.accessedAt), { addSuffix: true })}
                                                            </span>
                                                        </div>
                                                        <p className="text-[var(--text-dim)] truncate">{log.userAgent?.split(" ")[0]}</p>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <Field label="Expires after" htmlFor="share-duration">
                                        <select id="share-duration" value={shareDuration} onChange={(e) => setShareDuration(e.target.value)} className={SELECT}>
                                            <option value="1">1 minute</option>
                                            <option value="10">10 minutes</option>
                                            <option value="25">25 minutes</option>
                                            <option value="60">1 hour</option>
                                            <option value="360">6 hours</option>
                                            <option value="1440">24 hours</option>
                                        </select>
                                    </Field>
                                    <div className="flex items-center gap-2">
                                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={burnAfterReading}
                                                onChange={(e) => setBurnAfterReading(e.target.checked)}
                                                className="w-3.5 h-3.5 accent-[var(--green)]"
                                            />
                                            Limit views
                                        </label>
                                        {burnAfterReading && (
                                            <select
                                                aria-label="Maximum views"
                                                value={maxViews}
                                                onChange={(e) => setMaxViews(e.target.value)}
                                                className="ml-auto h-7 px-2 rounded-md bg-[var(--bg)] border border-[var(--border)] text-xs! text-[var(--text)] focus:outline-none"
                                            >
                                                <option value="1">1 view</option>
                                                <option value="3">3 views</option>
                                                <option value="5">5 views</option>
                                                <option value="10">10 views</option>
                                            </select>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleGenerateShareLink}
                                        disabled={shareLoading}
                                        className="w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border)] text-sm hover:bg-white/[0.04] transition-colors disabled:opacity-50"
                                    >
                                        <Link2 size={14} /> {shareLoading ? "Creating…" : "Create link"}
                                    </button>
                                    <p className="text-xs text-[var(--text-dim)] leading-relaxed">
                                        {`Lets someone read this ${noun} before it's public. The link expires on its own.`}
                                    </p>
                                </div>
                            )}
                        </Panel>

                        {isWriteup && (
                            <Panel title="Box details">
                                <Field label="Platform" htmlFor="platform">
                                    <select id="platform" value={platform} onChange={(e) => setPlatform(e.target.value)} className={SELECT}>
                                        <option value="">None</option>
                                        <option value="HTB">HackTheBox</option>
                                        <option value="THM">TryHackMe</option>
                                        <option value="VulnHub">VulnHub</option>
                                        <option value="OffSec">OffSec</option>
                                        <option value="Custom">Custom</option>
                                    </select>
                                </Field>
                                <div className="grid grid-cols-2 gap-3">
                                    <Field label="Lab type" htmlFor="lab-type">
                                        <select id="lab-type" value={machineType} onChange={(e) => setMachineType(e.target.value)} className={SELECT}>
                                            <option value="">None</option>
                                            <option value="Machine">Machine</option>
                                            <option value="Fortress">Fortress</option>
                                            <option value="Endgame">Endgame</option>
                                            <option value="ProLab">ProLab</option>
                                            <option value="Challenge">Challenge</option>
                                        </select>
                                    </Field>
                                    <Field label="Season" htmlFor="htb-season">
                                        <input id="htb-season" type="number" value={htbSeason} onChange={(e) => setHtbSeason(e.target.value)} min={1} placeholder="e.g. 10" className={INPUT} />
                                    </Field>
                                </div>
                                <MachineStatusPicker value={htbStatus} onChange={setHtbStatus} />
                            </Panel>
                        )}

                        <Panel title="Metadata">
                            <CoverImageField
                                name="coverImage"
                                label={isWriteup ? "Machine avatar" : "Cover image"}
                                defaultValue={post.coverImage ?? ""}
                                placeholder="https://…"
                            />
                            <Field label="Category" htmlFor="category">
                                <input id="category" name="category" defaultValue={post.category?.name ?? ""} placeholder="e.g. Web Security" className={INPUT} />
                            </Field>
                            <Field label="Tags" htmlFor="tags" hint="Comma-separated.">
                                <input
                                    id="tags"
                                    name="tags"
                                    value={tagsText}
                                    onChange={(e) => setTagsText(e.target.value)}
                                    placeholder="htb, linux, ssti, privesc"
                                    className={INPUT}
                                />
                            </Field>
                        </Panel>
                    </aside>
                </div>
            </div>
        </form>
    );
}
