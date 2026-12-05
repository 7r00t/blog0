"use client";

import { useState } from "react";
import { Download, Upload, Loader2 } from "lucide-react";
import { BTN, BTN_DANGER, Section } from "@/components/admin/editor-ui";

export function MaintenanceControls() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [showConfirmRestore, setShowConfirmRestore] = useState(false);
    const [restoreFile, setRestoreFile] = useState<File | null>(null);

    const handleBackup = async () => {
        setLoading(true);
        setError(null);
        setSuccess(null);
        try {
            const res = await fetch("/api/admin/system/backup");
            if (!res.ok) throw new Error("Failed to generate backup");

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            const date = new Date().toISOString().split('T')[0];
            a.download = `backup_${date}.json`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);

            setSuccess("Backup downloaded.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Backup failed");
        } finally {
            setLoading(false);
        }
    };

    const handleRestore = async () => {
        if (!restoreFile) return;
        setLoading(true);
        setError(null);
        setSuccess(null);
        setShowConfirmRestore(false);

        try {
            const text = await restoreFile.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch (e) {
                throw new Error("That file isn't valid JSON.");
            }

            const res = await fetch("/api/admin/system/restore", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || "Restore failed");
            }

            setSuccess("Restored. Reloading…");
            setTimeout(() => window.location.reload(), 2000);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Restore failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Section
                title="Backups"
                description="Download everything as JSON, or restore the site from a JSON backup."
                footer={
                    error ? <p className="text-xs text-[var(--red)]">{error}</p>
                        : success ? <p className="text-xs text-[var(--text-muted)]">{success}</p>
                            : undefined
                }
            >
                <div className="divide-y divide-[var(--border-subtle)] -my-1">
                    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                            <p className="text-sm">Download backup</p>
                            <p className="text-xs text-[var(--text-dim)] mt-0.5">Posts, settings and users in one JSON file. Use it to restore later.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <a href="/api/admin/backup" download className={BTN} title="The raw SQLite file">
                                Database file
                            </a>
                            <button type="button" onClick={handleBackup} disabled={loading} className={BTN}>
                                {loading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} JSON backup
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                            <p className="text-sm">Restore from backup</p>
                            <p className="text-xs text-[var(--text-dim)] mt-0.5">Replaces all current data with the contents of a JSON backup.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <label className={`${BTN} cursor-pointer max-w-[220px]`}>
                                <input
                                    type="file"
                                    accept=".json"
                                    className="hidden"
                                    onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
                                />
                                <Upload size={14} className="shrink-0" />
                                <span className="truncate">{restoreFile ? restoreFile.name : "Choose file"}</span>
                            </label>
                            {restoreFile && (
                                <button type="button" onClick={() => setShowConfirmRestore(true)} disabled={loading} className={BTN_DANGER}>
                                    Restore
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </Section>

            {showConfirmRestore && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70" role="dialog" aria-modal="true" aria-labelledby="restore-title">
                    <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
                        <div className="p-5 space-y-2">
                            <h3 id="restore-title" className="font-medium">Restore from {restoreFile?.name}?</h3>
                            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                                Everything currently on the site is deleted and replaced with this backup. This can&apos;t be undone, so download a backup first if you might need the current data.
                            </p>
                        </div>
                        <div className="px-5 py-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
                            <button type="button" onClick={() => setShowConfirmRestore(false)} className={BTN}>
                                Cancel
                            </button>
                            <button type="button" onClick={handleRestore} className="inline-flex items-center justify-center h-8 px-3 rounded-md bg-[var(--red)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity">
                                Replace all data
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
