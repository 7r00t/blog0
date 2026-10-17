"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, X, CheckCircle2, AlertCircle, Loader2, Shield, FlaskConical, Calendar, Lock, Layers } from "lucide-react";
import { PostTypePicker } from "@/components/admin/post-type-picker";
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
    const [password, setPassword] = useState("");

    // Pipeline
    const [pipeline, setPipeline] = useState("DRAFT");
    const PIPELINE_STAGES = ["DRAFT", "IN_REVIEW", "READY", "PUBLISHED"] as const;
    const pipelineColors: Record<string, string> = {
        DRAFT: "var(--text-muted)",
        IN_REVIEW: "#f59e0b",
        READY: "#3b82f6",
        PUBLISHED: "var(--green)",
    };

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

    return (
        <div className="max-w-6xl mx-auto px-6 pt-28 pb-24">
            <div className="mb-8">
                <a href="/admin" className="mono text-[var(--text-muted)] text-sm hover:text-[var(--green)] transition-colors">← Back to admin</a>
                <h1 className="text-3xl font-bold mono mt-4 uppercase tracking-tighter">
                    <span className="text-[var(--cyan)]">$</span> payload_injection
                </h1>
                <p className="mono text-[10px] text-[var(--text-dim)] mt-2 uppercase tracking-widest">{"// Automated Markdown processing engine active"}</p>
            </div>

            <div className="mb-8">
                <PostTypePicker value={postType} onChange={setPostType} />
            </div>

            {error && (
                <div className="mb-6 p-4 rounded border border-[var(--red)] bg-[rgba(255,64,64,0.05)] mono text-[11px] text-[var(--red)] flex items-start gap-4">
                    <AlertCircle size={16} className="shrink-0" />
                    <div className="flex-1">
                        <p className="font-bold mb-1">[!] INJECTION_FAILURE</p>
                        <p className="opacity-80">{error}</p>
                    </div>
                </div>
            )}

            <div className="grid lg:grid-cols-12 gap-8">
                {/* Left: Content */}
                <div className="lg:col-span-8 space-y-6">
                    {!file ? (
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className="relative h-80 rounded-xl border-2 border-dashed border-[var(--border)] hover:border-[var(--cyan)] hover:bg-[rgba(0,245,255,0.02)] flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-300"
                        >
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".md,.markdown" />
                            <div className="p-4 rounded-full bg-[var(--surface-2)] border border-[var(--border)]">
                                <Upload className="text-[var(--text-muted)]" size={32} />
                            </div>
                            <div className="text-center">
                                <p className="mono text-sm font-bold text-white uppercase">Drop research payload here</p>
                                <p className="mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest mt-1">or click to browse local datastore (.md only)</p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
                            <div className="glass p-6 border-l-4 border-l-[var(--cyan)] flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 rounded-lg bg-[rgba(0,245,255,0.1)] border border-[rgba(0,245,255,0.2)]">
                                        <FileText className="text-[var(--cyan)]" size={24} />
                                    </div>
                                    <div>
                                        <p className="mono text-sm font-bold text-white">{file.name}</p>
                                        <p className="mono text-[9px] text-[var(--text-muted)] uppercase tracking-widest">Payload ready // {(file.size / 1024).toFixed(2)} KB</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => { setFile(null); setContent(""); }}
                                    className="p-2 hover:bg-[rgba(255,64,64,0.1)] hover:text-[var(--red)] text-[var(--text-dim)] transition-all rounded-lg"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Preview */}
                            <div className="glass overflow-hidden border-[rgba(0,245,255,0.1)]">
                                <div className="bg-[var(--surface-2)] px-4 py-2 border-b border-[var(--border)] flex items-center justify-between">
                                    <span className="mono text-[9px] text-[var(--text-dim)] uppercase tracking-[0.2em]">Bitstream_Preview</span>
                                </div>
                                <div className="p-6 bg-[rgba(0,0,0,0.3)] min-h-[300px] max-h-[600px] overflow-y-auto custom-scrollbar">
                                    <pre className="mono text-[11px] text-[rgba(255,255,255,0.7)] whitespace-pre-wrap leading-relaxed">
                                        {content}
                                    </pre>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Right: Metadata */}
                <div className="lg:col-span-4 space-y-6">
                    {/* Status Pipeline */}
                    <div className="glass p-6 space-y-4">
                        <h3 className="mono text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-[0.2em] flex items-center gap-2">
                            <Shield size={12} /> // workflow_pipeline
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            {PIPELINE_STAGES.map(stage => (
                                <button
                                    key={stage}
                                    type="button"
                                    onClick={() => setPipeline(stage)}
                                    style={{
                                        borderColor: pipeline === stage ? pipelineColors[stage] : "transparent",
                                        color: pipeline === stage ? pipelineColors[stage] : "inherit"
                                    }}
                                    className={`mono text-[9px] px-3 py-1.5 rounded uppercase tracking-widest font-bold border transition-all ${pipeline === stage
                                            ? "bg-[rgba(255,255,255,0.08)]"
                                            : "bg-[var(--surface-1)] text-[var(--text-dim)] hover:border-[var(--border)]"
                                        }`}
                                >
                                    {stage.replace("_", " ")}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Labs Classification */}
                    <div className="glass p-6 space-y-4">
                        <h3 className="mono text-[10px] font-bold text-[var(--cyan)] uppercase tracking-[0.2em] flex items-center gap-2">
                            <Layers size={12} /> // lab_classification
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="mono text-[9px] text-[var(--text-dim)] uppercase">Platform</label>
                                <select
                                    value={platform}
                                    onChange={(e) => setPlatform(e.target.value)}
                                    className="w-full bg-black/40 border border-[var(--border-subtle)] rounded px-3 py-2 mono text-[10px] text-white focus:border-[var(--cyan)] transition-colors outline-none"
                                >
                                    <option value="">None</option>
                                    <option value="HTB">HackTheBox</option>
                                    <option value="THM">TryHackMe</option>
                                    <option value="VulnHub">VulnHub</option>
                                    <option value="OffSec">OffSec</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="mono text-[9px] text-[var(--text-dim)] uppercase">Type</label>
                                <select
                                    value={machineType}
                                    onChange={(e) => setMachineType(e.target.value)}
                                    className="w-full bg-black/40 border border-[var(--border-subtle)] rounded px-3 py-2 mono text-[10px] text-white focus:border-[var(--cyan)] transition-colors outline-none"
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
                    </div>

                    {/* HTB Details */}
                    <div className="glass p-6 space-y-4">
                        <h3 className="mono text-[10px] font-bold text-[var(--cyan)] uppercase tracking-[0.2em] flex items-center gap-2">
                            <FlaskConical size={12} /> // htb_metadata
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="mono text-[9px] text-[var(--text-muted)] uppercase mb-1 block">Season #</label>
                                <input
                                    type="number"
                                    value={htbSeason}
                                    onChange={e => setHtbSeason(e.target.value)}
                                    min={1}
                                    placeholder="--"
                                    className="w-full px-3 py-2 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-xs text-white focus:outline-none focus:border-[var(--cyan)] transition-colors"
                                />
                            </div>
                            <div>
                                <label className="mono text-[9px] text-[var(--text-muted)] uppercase mb-1 block">Status</label>
                                <div className="flex gap-1">
                                    {["ACTIVE", "RETIRED"].map(s => (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => setHtbStatus(s)}
                                            className={`mono text-[8px] px-2 py-1.5 rounded uppercase tracking-widest font-bold border transition-all flex-1 ${htbStatus === s
                                                ? s === "ACTIVE" ? "border-[var(--red)] text-[var(--red)] bg-[rgba(255,64,64,0.1)]" : "border-[var(--green)] text-[var(--green)] bg-[rgba(0,255,65,0.1)]"
                                                : "border-[var(--border)] text-[var(--text-dim)] hover:border-[var(--text-muted)]"
                                                }`}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Scheduling */}
                    <div className="glass p-6 space-y-4">
                        <h3 className="mono text-[10px] font-bold text-[var(--green)] uppercase tracking-[0.2em] flex items-center gap-2">
                            <Calendar size={12} /> // schedule_task
                        </h3>
                        <input
                            type="date"
                            value={publishAt}
                            onChange={e => setPublishAt(e.target.value)}
                            style={{ colorScheme: "dark" }}
                            className="w-full px-3 py-2 bg-[rgba(0,0,0,0.3)] border border-[rgba(0,255,65,0.2)] rounded mono text-xs text-[var(--green)] focus:outline-none focus:border-[var(--green)] transition-colors"
                        />
                    </div>

                    {/* Security */}
                    <div className="glass p-6 bg-[rgba(255,64,64,0.02)] border-[rgba(255,64,64,0.1)] space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="mono text-[10px] font-bold text-[var(--red)] uppercase tracking-[0.2em] flex items-center gap-2">
                                <Lock size={12} /> // security_protocol
                            </h3>
                            <button
                                onClick={() => setIsLocked(!isLocked)}
                                className={`mono text-[9px] px-3 py-1 rounded uppercase font-bold border transition-all ${isLocked ? "bg-[var(--red)] text-white border-[var(--red)]" : "border-[var(--border)] text-[var(--text-dim)]"
                                    }`}
                            >
                                {isLocked ? "Locked" : "Public"}
                            </button>
                        </div>
                        {isLocked && (
                            <input
                                type="password"
                                autoComplete="new-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Optional unlock password"
                                className="w-full px-4 py-3 bg-[rgba(0,0,0,0.3)] border border-[rgba(255,64,64,0.2)] rounded mono text-[10px] text-[var(--red)] focus:outline-none focus:border-[var(--red)]"
                            />
                        )}
                    </div>

                    {/* Commit Button */}
                    <button
                        onClick={handleSubmit}
                        disabled={uploading || !content}
                        className="w-full py-4 bg-[var(--cyan)] text-black font-black mono text-sm rounded shadow-[0_0_20px_var(--cyan-glow)] hover:shadow-[0_0_40px_var(--cyan-glow)] transition-all disabled:opacity-50 uppercase tracking-tighter"
                    >
                        {uploading ? (
                            <span className="flex items-center justify-center gap-3">
                                <Loader2 size={18} className="animate-spin" />
                                Injecting_Payload...
                            </span>
                        ) : (
                            "Confirm Injection →"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
