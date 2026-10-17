"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, RotateCcw, Download } from "lucide-react";
import { DEFAULT_CONFIG } from "@/lib/default-config";

export function ConfigEditor({ initialConfig }: { initialConfig: any }) {
    const router = useRouter();
    const [json, setJson] = useState(JSON.stringify(initialConfig, null, 2));
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState({ text: "", type: "" });

    async function handleSave() {
        setIsSaving(true);
        setMessage({ text: "", type: "" });

        try {
            // Validate JSON
            const parsed = JSON.parse(json);

            const res = await fetch("/api/admin/config", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(parsed),
            });

            if (res.ok) {
                setMessage({ text: "Configuration updated successfully!", type: "success" });
                router.refresh();
            } else {
                const err = await res.json();
                setMessage({ text: err.error || "Failed to save configuration.", type: "error" });
            }
        } catch (e) {
            setMessage({ text: "Invalid JSON format. Please check your syntax.", type: "error" });
        } finally {
            setIsSaving(false);
        }
    }

    function handleReset() {
        if (confirm("Reset to factory defaults? All manual changes will be lost.")) {
            setJson(JSON.stringify(DEFAULT_CONFIG, null, 2));
        }
    }

    return (
        <div className="space-y-6">
            {message.text && (
                <div className={`p-4 rounded border mono text-sm ${message.type === "success"
                    ? "border-[var(--green)] bg-[rgba(0,255,65,0.05)] text-[var(--green)]"
                    : "border-[var(--red)] bg-[rgba(255,64,64,0.05)] text-[var(--red)]"
                    }`}>
                    {message.text}
                </div>
            )}

            <div className="glass p-6 border-[var(--border)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <span className="mono text-xs text-[var(--text-muted)] uppercase tracking-widest">homepage_config.json</span>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handleReset}
                            className="flex items-center gap-2 mono text-[10px] text-[var(--text-muted)] hover:text-[var(--orange)] transition-colors"
                        >
                            <RotateCcw size={12} /> RESTORE_DEFAULTS
                        </button>
                        <a
                            href="/api/admin/backup"
                            className="flex items-center gap-2 mono text-[10px] text-[var(--text-muted)] hover:text-[var(--blue)] transition-colors"
                            download
                        >
                            <Download size={12} /> EXPORT_DATABASE
                        </a>
                    </div>
                </div>

                <textarea
                    value={json}
                    onChange={(e) => setJson(e.target.value)}
                    rows={25}
                    className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded p-4 mono text-xs text-[var(--green)] focus:outline-none focus:border-[var(--green)] transition-all leading-relaxed resize-y"
                    spellCheck={false}
                />
            </div>

            <div className="flex justify-end">
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="px-8 py-3 bg-[var(--green)] text-black font-bold mono text-sm rounded hover:bg-[var(--green-dim)] transition-all disabled:opacity-50 flex items-center gap-2 shadow-[0_0_15px_rgba(0,255,65,0.2)]"
                >
                    <Save size={16} /> {isSaving ? "SYNCING..." : "COMMIT_CHANGES"}
                </button>
            </div>
        </div>
    );
}
