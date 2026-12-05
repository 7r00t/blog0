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
            <label className="text-sm font-medium mb-1.5 block">{label}</label>
            <div className="flex gap-2 items-start">
                {value && (
                    <div className="relative w-9 h-9 shrink-0 rounded-md border border-[var(--border)] overflow-hidden bg-black/30">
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
                    className="flex-1 min-w-0 h-9 px-3 bg-[var(--bg)] border border-[var(--border)] rounded-md text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none focus:border-white/25 transition-colors"
                />
                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="shrink-0 h-9 text-xs flex items-center gap-1.5 px-2.5 rounded-md border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/[0.04] transition-colors disabled:opacity-50"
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
            <p className="text-xs text-[var(--text-dim)] mt-1.5">Paste a URL or an image, or upload a file.</p>
            {error && <p className="mt-1 text-xs text-[var(--red)]">{error}</p>}
        </div>
    );
}
