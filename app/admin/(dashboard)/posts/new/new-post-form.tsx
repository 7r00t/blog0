"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Shield, Tag, FlaskConical, Upload } from "lucide-react";
import { ExcerptField } from "@/components/admin/excerpt-field";
import { PostTypePicker } from "@/components/admin/post-type-picker";
import { MarkdownEditor } from "@/components/admin/markdown-editor";
import { CoverImageField } from "@/components/admin/cover-image-field";
import { LockControl } from "@/components/admin/lock-control";
import { resolveExcerpt, type ExcerptContext } from "@/lib/generate-excerpt";
import type { PostType } from "@/lib/post-types";

// ─── CVE Detection ─────────────────────────────────────────────────────────────
function extractCVEs(content: string): string[] {
    const matches = content.match(/CVE-\d{4}-\d{4,7}/gi) || [];
    return [...new Set(matches.map(c => c.toUpperCase()))];
}

// ─── Markdown Preview ─────────────────────────────────────────────────────────
function MarkdownPreview({ content }: { content: string }) {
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
export function NewPostForm({ initialType }: { initialType: PostType }) {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [postType, setPostType] = useState<PostType>(initialType);
    const isWriteup = postType === "WRITEUP";

    // Content/Status
    const [isLocked, setIsLocked] = useState(false);
    const [contentText, setContentText] = useState("");
    const [titleText, setTitleText] = useState("");
    const [excerptText, setExcerptText] = useState("");
    const [tagsText, setTagsText] = useState("");
    const [showPreview, setShowPreview] = useState(false);

    // Pipeline
    const [pipeline, setPipeline] = useState("DRAFT");
    const PIPELINE_STAGES = ["DRAFT", "IN_REVIEW", "READY", "PUBLISHED"] as const;
    const pipelineColors: Record<string, string> = {
        DRAFT: "var(--text-muted)",
        IN_REVIEW: "#f59e0b",
        READY: "#3b82f6",
        PUBLISHED: "var(--green)",
    };

    // Scheduling
    const [publishAt, setPublishAt] = useState<string>("");

    // HTB
    const [htbSeason, setHtbSeason] = useState("");
    const [htbStatus, setHtbStatus] = useState<string>("");
    const [platform, setPlatform] = useState<string>("");
    const [machineType, setMachineType] = useState<string>("");

    const excerptContext = (): ExcerptContext => ({
        title: titleText,
        tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        htbSeason: htbSeason ? parseInt(htbSeason, 10) : null,
        htbStatus: htbStatus || null,
        platform: platform || null,
        machineType: machineType || null,
        type: postType,
    });

    // CVE Auto-detection
    const [detectedCVEs, setDetectedCVEs] = useState<string[]>([]);

    function handleContentChange(val: string) {
        setContentText(val);
        setDetectedCVEs(extractCVEs(val));
    }

    function addCVEsToTags() {
        const existing = tagsText.split(",").map((t) => t.trim()).filter(Boolean);
        const merged = [...new Set([...existing, ...detectedCVEs])].join(", ");
        setTagsText(merged);
        setDetectedCVEs([]);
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

        const res = await fetch(`/api/admin/posts`, {
            method: "POST",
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
            const json = await res.json();
            router.push(`/admin/posts/${json.data.id}/edit`);
        } else {
            const err = await res.json();
            const msg = typeof err.error === "string" ? err.error : JSON.stringify(err.error);
            setError(msg || "Creation failed.");
        }
    }

    return (
        <div className="max-w-4xl mx-auto px-6 pt-28 pb-24">
            <div className="mb-8">
                <a href="/admin" className="mono text-[var(--text-muted)] text-sm hover:text-[var(--green)] transition-colors">← Back to admin</a>
                <div className="flex items-end justify-between mt-4">
                    <h1 className="text-3xl font-bold mono">
                        <span className="text-[var(--green)]">$</span> new {isWriteup ? "writeup" : "article"}
                    </h1>
                    <a href="/admin/posts/upload" className="mono text-[10px] px-3 py-1.5 rounded border border-[var(--cyan)] text-[var(--cyan)] hover:bg-[rgba(0,245,255,0.05)] shadow-[0_0_15px_rgba(0,245,255,0.1)] transition-all flex items-center gap-2 uppercase font-bold tracking-widest">
                        <Upload size={12} /> Switch_to_File_Upload
                    </a>
                </div>
            </div>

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
                        placeholder={isWriteup ? "HTB Planning — Season 8 | Medium | Linux" : "Why I stopped trusting default configs"}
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
                </div>
                )}

                {/* ── Lock / Access ────────────────────────────── */}
                <LockControl isLocked={isLocked} onChange={setIsLocked} noun={isWriteup ? "writeup" : "article"} />

                {/* Platform & Machine Type */}
                {isWriteup && (
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="mono text-[10px] text-[var(--text-dim)] uppercase">Platform</label>
                        <select
                            value={platform}
                            onChange={(e) => setPlatform(e.target.value)}
                            className="w-full bg-black/40 border border-[var(--border-subtle)] rounded px-3 py-2 mono text-xs text-white focus:border-[var(--cyan)] transition-colors outline-none"
                        >
                            <option value="">None</option>
                            <option value="HTB">HackTheBox</option>
                            <option value="THM">TryHackMe</option>
                            <option value="VulnHub">VulnHub</option>
                            <option value="OffSec">OffSec</option>
                            <option value="Custom">Custom</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="mono text-[10px] text-[var(--text-dim)] uppercase">Lab Type</label>
                        <select
                            value={machineType}
                            onChange={(e) => setMachineType(e.target.value)}
                            className="w-full bg-black/40 border border-[var(--border-subtle)] rounded px-3 py-2 mono text-xs text-white focus:border-[var(--cyan)] transition-colors outline-none"
                        >
                            <option value="">None</option>
                            <option value="Machine">Machine</option>
                            <option value="Fortress">Fortress</option>
                            <option value="Endgame">Endgame</option>
                            <option value="ProLab">ProLab</option>
                            <option value="Challenge">Challenge</option>
                        </select>
                    </div>
                </div>
                )}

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
                    placeholder={isWriteup ? "https://hackthebox.com/storage/avatars/box.png" : "https://… (wide image, shown at the top of the article)"}
                />

                {/* ── Category ────────────────────────────────── */}
                <div className="grid md:grid-cols-2 gap-4">
                    <div>
                        <label className="mono text-xs text-[var(--text-muted)] uppercase font-bold mb-2 block">Category</label>
                        <input
                            name="category"
                            placeholder="CTF, Web Security, Writeups..."
                            className="w-full px-4 py-3 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors"
                        />
                    </div>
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
                    <a href="/admin" className="mono text-sm text-[var(--text-muted)] hover:text-[var(--red)] transition-colors ml-auto">
                        Cancel
                    </a>
                </div>
            </form>
        </div>
    );
}
