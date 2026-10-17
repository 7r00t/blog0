"use client";

import { useRef, useState, type ClipboardEvent, type DragEvent } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { IMAGE_ACCEPT, imageFilesFrom, uploadImage } from "@/lib/upload-client";

type Props = {
    value: string;
    onChange: (value: string) => void;
    name?: string;
    placeholder?: string;
    required?: boolean;
    className?: string;
};

let uploadSeq = 0;

function altText(file: File) {
    const base = file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    // Clipboard pastes are usually just "image.png".
    return !base || /^image$/i.test(base) ? "screenshot" : base.replace(/[[\]]/g, "");
}

// Markdown textarea that uploads pasted / dropped / picked images and inserts
// `![alt](/media/…)` at the cursor.
export function MarkdownEditor({ value, onChange, name, placeholder, required, className }: Props) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    // Uploads finish asynchronously; always edit the latest text, not the text at paste time.
    const valueRef = useRef(value);
    valueRef.current = value;
    const [pending, setPending] = useState(0);
    const [dragging, setDragging] = useState(false);
    const [error, setError] = useState("");

    function replaceText(search: string, replacement: string) {
        const next = valueRef.current.replace(search, replacement);
        valueRef.current = next;
        onChange(next);
    }

    async function insertImages(files: File[]) {
        if (files.length === 0) return;
        setError("");
        const el = textareaRef.current;
        const start = el?.selectionStart ?? valueRef.current.length;
        const end = el?.selectionEnd ?? start;

        const jobs = files.map((file) => ({ file, marker: `![Uploading ${altText(file)} #${++uploadSeq}…]()` }));
        const before = valueRef.current.slice(0, start);
        const after = valueRef.current.slice(end);
        // Images go on their own lines so markdown renders them as blocks.
        const lead = before && !before.endsWith("\n") ? "\n" : "";
        const block = jobs.map((j) => j.marker).join("\n\n");
        const next = `${before}${lead}${block}\n${after}`;
        valueRef.current = next;
        onChange(next);

        requestAnimationFrame(() => {
            const caret = before.length + lead.length + block.length + 1;
            el?.focus();
            el?.setSelectionRange(caret, caret);
        });

        setPending((n) => n + jobs.length);
        await Promise.all(
            jobs.map(async ({ file, marker }) => {
                try {
                    const url = await uploadImage(file);
                    replaceText(marker, `![${altText(file)}](${url})`);
                } catch (err) {
                    replaceText(`${marker}\n`, "");
                    replaceText(marker, "");
                    setError(err instanceof Error ? err.message : "Upload failed.");
                } finally {
                    setPending((n) => n - 1);
                }
            }),
        );
    }

    function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
        const files = imageFilesFrom(e.clipboardData.files);
        if (files.length === 0) return; // plain text paste — let the browser handle it
        e.preventDefault();
        insertImages(files);
    }

    function onDrop(e: DragEvent<HTMLTextAreaElement>) {
        setDragging(false);
        const files = imageFilesFrom(e.dataTransfer.files);
        if (files.length === 0) return;
        e.preventDefault();
        // Put the caret where the files were dropped when the browser supports it.
        const el = textareaRef.current;
        const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offset: number } | null };
        const pos = doc.caretPositionFromPoint?.(e.clientX, e.clientY);
        if (el && pos && pos.offset >= 0) el.setSelectionRange(pos.offset, pos.offset);
        insertImages(files);
    }

    return (
        <div>
            <div className="relative">
                <textarea
                    ref={textareaRef}
                    name={name}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onPaste={onPaste}
                    onDrop={onDrop}
                    onDragOver={(e) => {
                        if (Array.from(e.dataTransfer.types).includes("Files")) {
                            e.preventDefault();
                            setDragging(true);
                        }
                    }}
                    onDragLeave={() => setDragging(false)}
                    required={required}
                    placeholder={placeholder}
                    className={`${className ?? ""} ${dragging ? "border-[var(--cyan)]! bg-[rgba(0,245,255,0.04)]!" : ""}`}
                />
                {dragging && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded border-2 border-dashed border-[var(--cyan)]">
                        <span className="mono text-sm text-[var(--cyan)] bg-black/70 px-4 py-2 rounded">Drop images to upload</span>
                    </div>
                )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mono text-[10px] flex items-center gap-1.5 px-3 py-1.5 rounded border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--cyan)] hover:border-[var(--cyan)] transition-colors"
                >
                    <ImagePlus size={12} /> Insert image
                </button>
                <span className="mono text-[10px] text-[var(--text-dim)]">or paste / drag screenshots straight into the editor (max 10MB each)</span>
                {pending > 0 && (
                    <span className="mono text-[10px] text-[var(--cyan)] flex items-center gap-1.5">
                        <Loader2 size={12} className="animate-spin" /> Uploading {pending} image{pending > 1 ? "s" : ""}…
                    </span>
                )}
                <input
                    ref={fileInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    multiple
                    hidden
                    onChange={(e) => {
                        insertImages(imageFilesFrom(e.target.files));
                        e.target.value = "";
                    }}
                />
            </div>
            {error && <p className="mt-2 mono text-[11px] text-[var(--red)]">{error}</p>}
        </div>
    );
}
