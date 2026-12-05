"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Tag, Upload } from "lucide-react";
import { INPUT, SELECT, Field, Panel, StagePicker, MachineStatusPicker } from "@/components/admin/editor-ui";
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

    // Pipeline (workflow label; stages and colours live in StagePicker)
    const [pipeline, setPipeline] = useState("DRAFT");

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
        <form onSubmit={handleSubmit} className="min-h-screen">
            {/* Sticky action bar: saving is always one click away. */}
            <div className="sticky top-14 lg:top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg)]/90 backdrop-blur">
                <div className="max-w-6xl mx-auto px-5 md:px-8 h-14 flex items-center gap-3">
                    <Link href="/admin" className="p-1.5 -ml-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/[0.04]" aria-label="Back to dashboard">
                        <ArrowLeft size={18} />
                    </Link>
                    <h1 className="text-sm font-medium truncate">
                        New {isWriteup ? "writeup" : "article"}
                        {titleText && <span className="text-[var(--text-dim)] font-normal"> · {titleText}</span>}
                    </h1>
                    <div className="ml-auto flex items-center gap-2">
                        <Link href="/admin" className="hidden sm:inline-flex h-8 px-3 items-center rounded-md text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            value="DRAFT"
                            disabled={saving}
                            className="h-8 px-3 rounded-md border border-[var(--border)] text-sm hover:bg-white/[0.04] transition-colors disabled:opacity-50"
                        >
                            Save draft
                        </button>
                        <button
                            type="submit"
                            value="PUBLISHED"
                            disabled={saving}
                            className="h-8 px-3 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                            {saving ? "Saving…" : publishAt ? "Schedule" : "Publish"}
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-5 md:px-8 py-8">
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
                                placeholder={isWriteup ? "HackTheBox — Planning" : "Why I stopped trusting default configs"}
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
                        />
                    </div>

                    {/* ── Settings rail ───────────────────────── */}
                    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
                        <Panel>
                            <PostTypePicker value={postType} onChange={setPostType} />
                            <StagePicker value={pipeline} onChange={setPipeline} />
                        </Panel>

                        <Panel>
                            <LockControl isLocked={isLocked} onChange={setIsLocked} noun={isWriteup ? "writeup" : "article"} />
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
                                placeholder={isWriteup ? "https://…/avatars/box.png" : "https://… (wide image)"}
                            />
                            <Field label="Category" htmlFor="category">
                                <input id="category" name="category" placeholder="e.g. Web Security" className={INPUT} />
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

                        <Link href="/admin/posts/upload" className="flex items-center gap-2 px-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)]">
                            <Upload size={13} /> Import from a Markdown file instead
                        </Link>
                    </aside>
                </div>
            </div>
        </form>
    );
}
