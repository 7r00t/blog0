"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Upload, FileText, X, Loader2 } from "lucide-react";
import { PostTypePicker } from "@/components/admin/post-type-picker";
import { LockControl } from "@/components/admin/lock-control";
import { INPUT, SELECT, Field, Panel, StagePicker, MachineStatusPicker } from "@/components/admin/editor-ui";
import type { PostType } from "@/lib/post-types";

export default function UploadPostPage() {
    const router = useRouter();
    // A `type: article` line in the file's frontmatter overrides this.
    const [postType, setPostType] = useState<PostType>("WRITEUP");
    const [file, setFile] = useState<File | null>(null);
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [content, setContent] = useState("");
    const [avatarUrl, setAvatarUrl] = useState("");
    const [avatarBase64, setAvatarBase64] = useState("");
    const [uploading, setUploading] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);

    // Pipeline
    const [pipeline, setPipeline] = useState("DRAFT");

    // Classification
    const [platform, setPlatform] = useState<string>("");
    const [machineType, setMachineType] = useState<string>("");
    const [htbSeason, setHtbSeason] = useState("");
    const [htbStatus, setHtbStatus] = useState<string>("");
    const [publishAt, setPublishAt] = useState<string>("");

    const [error, setError] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [isDraggingAvatar, setIsDraggingAvatar] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const avatarInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) handleFile(selectedFile);
    };

    const handleFile = (selectedFile: File) => {
        setFile(selectedFile);
        setError("");
        const reader = new FileReader();
        reader.onload = (e) => {
            setContent(e.target?.result as string);
        };
        reader.readAsText(selectedFile);
    };

    const handleAvatarFile = (selectedFile: File) => {
        if (!selectedFile.type.startsWith("image/")) {
            setError("Invalid avatar type. Only images are allowed.");
            return;
        }
        setAvatarFile(selectedFile);
        setError("");
        const reader = new FileReader();
        reader.onload = (e) => {
            setAvatarBase64(e.target?.result as string);
        };
        reader.readAsDataURL(selectedFile);
    };

    const handleSubmit = async () => {
        if (!content) return;
        setUploading(true);
        setError("");
        // LockControl owns the password input; read it from the form.
        const password = formRef.current ? (new FormData(formRef.current).get("password") as string | null) : null;

        try {
            const res = await fetch("/api/admin/posts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type: postType,
                    content: content,
                    coverImage: avatarBase64 || avatarUrl || undefined,
                    title: file?.name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ") || "Uploaded Post",
                    isLocked,
                    password: isLocked ? password || undefined : undefined,
                    pipeline,
                    publishAt: publishAt || null,
                    htbSeason: htbSeason ? parseInt(htbSeason) : null,
                    htbStatus: htbStatus || null,
                    platform: platform || null,
                    machineType: machineType || null,
                    status: pipeline === "PUBLISHED" ? "PUBLISHED" : "DRAFT"
                }),
            });

            if (res.ok) {
                const json = await res.json();
                router.push(`/admin/posts/${json.data.id}/edit`);
            } else {
                let msg = "Upload failed.";
                try {
                    const err = await res.json();
                    msg = typeof err.error === "string" ? err.error : JSON.stringify(err.error) || msg;
                } catch {
                    msg = `Server Error (${res.status})`;
                }
                setError(msg);
            }
        } catch (err) {
            setError("Network error. Could not reach server.");
        } finally {
            setUploading(false);
        }
    };

    const isWriteup = postType === "WRITEUP";

    return (
        <form ref={formRef} onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="min-h-screen">
            <div className="sticky top-14 lg:top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg)]/90 backdrop-blur">
                <div className="max-w-6xl mx-auto px-5 md:px-8 h-14 flex items-center gap-3">
                    <Link href="/admin" className="p-1.5 -ml-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/[0.04]" aria-label="Back to dashboard">
                        <ArrowLeft size={18} />
                    </Link>
                    <h1 className="text-sm font-medium truncate">Import from Markdown</h1>
                    <div className="ml-auto flex items-center gap-2">
                        <Link href="/admin" className="hidden sm:inline-flex h-8 px-3 items-center rounded-md text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={uploading || !content}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                            {uploading && <Loader2 size={14} className="animate-spin" />}
                            {uploading ? "Importing…" : "Import"}
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-5 md:px-8 py-8">
                {error && (
                    <p className="mb-6 text-sm text-[var(--red)] border border-[rgba(248,113,113,0.3)] bg-[rgba(248,113,113,0.06)] px-3 py-2.5 rounded-md">{error}</p>
                )}

                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
                    <div className="space-y-4 min-w-0">
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".md,.markdown" />
                        {!file ? (
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setIsDragging(false);
                                    const dropped = e.dataTransfer.files?.[0];
                                    if (dropped) handleFile(dropped);
                                }}
                                className={`w-full h-72 rounded-lg border border-dashed flex flex-col items-center justify-center gap-3 transition-colors ${isDragging ? "border-white/30 bg-white/[0.03]" : "border-[var(--border)] hover:border-white/20 hover:bg-white/[0.02]"}`}
                            >
                                <Upload className="text-[var(--text-dim)]" size={22} />
                                <span className="text-sm font-medium">Drop a Markdown file here</span>
                                <span className="text-xs text-[var(--text-dim)]">or click to choose one (.md)</span>
                            </button>
                        ) : (
                            <>
                                <div className="flex items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3">
                                    <FileText className="text-[var(--text-muted)] shrink-0" size={18} />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium truncate">{file.name}</p>
                                        <p className="text-xs text-[var(--text-dim)]">{(file.size / 1024).toFixed(1)} KB · the title comes from the file name</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => { setFile(null); setContent(""); }}
                                        aria-label="Remove file"
                                        className="p-1.5 rounded-md text-[var(--text-dim)] hover:text-[var(--text)] hover:bg-white/[0.04]"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)]">
                                    <p className="px-4 py-2 border-b border-[var(--border-subtle)] text-xs text-[var(--text-dim)]">Preview</p>
                                    <pre className="font-code p-4 text-xs text-[var(--text-muted)] whitespace-pre-wrap leading-relaxed min-h-[300px] max-h-[600px] overflow-y-auto">
                                        {content}
                                    </pre>
                                </div>
                            </>
                        )}
                        <p className="text-xs text-[var(--text-dim)]">
                            A <code className="font-code">type: article</code> line in the file’s frontmatter overrides the type picked here.
                        </p>
                    </div>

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
                                <input id="publish-at" type="date" value={publishAt} onChange={(e) => setPublishAt(e.target.value)} className={INPUT} />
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
                    </aside>
                </div>
            </div>
        </form>
    );
}
