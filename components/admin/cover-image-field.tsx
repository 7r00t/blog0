"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { IMAGE_ACCEPT, imageFilesFrom, uploadImage } from "@/lib/upload-client";

type Props = {
    name: string;
    label: string;
    defaultValue?: string;
    placeholder?: string;
};

// URL input for a cover/avatar image that can also upload (button or paste).
export function CoverImageField({ name, label, defaultValue = "", placeholder }: Props) {
    const [value, setValue] = useState(defaultValue);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    async function upload(file: File | undefined) {
        if (!file) return;
        setError("");
        setUploading(true);
        try {
            setValue(await uploadImage(file));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed.");
        } finally {
            setUploading(false);
        }
    }

    return (
        <div>
            <label className="mono text-xs text-[var(--text-muted)] uppercase font-bold mb-2 block">{label}</label>
            <div className="flex gap-3 items-start">
                {value && (
                    <div className="relative w-14 h-14 shrink-0 rounded border border-[var(--border)] overflow-hidden bg-black/30">
                        <img src={value} alt="" className="w-full h-full object-cover" />
                        <button
                            type="button"
                            onClick={() => setValue("")}
                            aria-label="Remove image"
                            className="absolute top-0.5 right-0.5 bg-black/70 rounded p-0.5 text-white hover:text-[var(--red)]"
                        >
                            <X size={10} />
                        </button>
                    </div>
                )}
                <input
                    name={name}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onPaste={(e) => {
                        const [file] = imageFilesFrom(e.clipboardData.files);
                        if (file) {
                            e.preventDefault();
                            upload(file);
                        }
                    }}
                    placeholder={placeholder}
                    className="flex-1 min-w-0 px-4 py-3 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors"
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="shrink-0 mono text-xs flex items-center gap-1.5 px-3 py-3 rounded border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--cyan)] hover:border-[var(--cyan)] transition-colors disabled:opacity-50"
                >
                    {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                    Upload
                </button>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    hidden
                    onChange={(e) => {
                        upload(e.target.files?.[0]);
                        e.target.value = "";
                    }}
                />
            </div>
            <p className="mono text-[10px] text-[var(--text-dim)] mt-1">Paste a URL, paste an image, or upload a file.</p>
            {error && <p className="mt-1 mono text-[11px] text-[var(--red)]">{error}</p>}
        </div>
    );
}
