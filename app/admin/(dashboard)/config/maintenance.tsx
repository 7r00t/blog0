"use client";

import { useState } from "react";
import { Database, Download, Upload, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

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

            setSuccess("Backup generated and downloaded successfully.");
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
                throw new Error("Invalid JPEG/JSON format");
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

            setSuccess("System restored successfully. Refreshing site...");
            setTimeout(() => window.location.reload(), 2000);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Restore failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="mt-16 space-y-8">
            <div className="flex items-center gap-3 mb-6">
                <Database className="text-[var(--green)]" size={20} />
                <h2 className="mono text-xl font-bold uppercase tracking-tight">System Maintenance</h2>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {/* Backup Card */}
                <div className="glass p-8 border-l-4 border-l-[var(--green)] hover:bg-[rgba(0,255,65,0.02)] transition-all">
                    <h3 className="mono text-sm font-bold text-white mb-2 flex items-center gap-2">
                        <Download size={16} /> GENERATE_FULL_BACKUP
                    </h3>
                    <p className="mono text-[10px] text-[var(--text-muted)] mb-6 leading-relaxed">
                        Export all system records including posts, settings, and users to a JSON datastream.
                    </p>
                    <button
                        onClick={handleBackup}
                        disabled={loading}
                        className="px-6 py-2 bg-[var(--green)] text-black font-bold mono text-[11px] rounded hover:bg-[var(--green-dim)] transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                        {loading ? <Loader2 size={14} className="animate-spin" /> : "DOWNLOAD_RECORDS.JSON"}
                    </button>
                </div>

                {/* Restore Card */}
                <div className="glass p-8 border-l-4 border-l-[var(--red)] hover:bg-[rgba(255,64,64,0.02)] transition-all">
                    <h3 className="mono text-sm font-bold text-white mb-2 flex items-center gap-2">
                        <Upload size={16} /> RESTORE_SYSTEM_STATE
                    </h3>
                    <p className="mono text-[10px] text-[var(--text-muted)] mb-6 leading-relaxed text-[var(--red)]">
                        WARNING: This will overwrite ALL current data with the contents of the backup file.
                    </p>
                    <div className="flex gap-4">
                        <label className="cursor-pointer px-6 py-2 border border-[var(--border)] text-[var(--text-muted)] mono text-[11px] rounded hover:border-[var(--red)] hover:text-[var(--red)] transition-all flex items-center gap-2">
                            <input
                                type="file"
                                accept=".json"
                                className="hidden"
                                onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
                            />
                            {restoreFile ? restoreFile.name : "SELECT_BACKUP.JSON"}
                        </label>
                        {restoreFile && (
                            <button
                                onClick={() => setShowConfirmRestore(true)}
                                disabled={loading}
                                className="px-6 py-2 bg-[var(--red)] text-white font-bold mono text-[11px] rounded hover:opacity-90 transition-all"
                            >
                                INJECT_DATA
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Status Messages */}
            <AnimatePresence>
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="p-4 rounded border border-[var(--red)] bg-[rgba(255,64,64,0.05)] mono text-[11px] text-[var(--red)] flex items-center gap-3"
                    >
                        <AlertTriangle size={16} />
                        <span>[!] {error}</span>
                    </motion.div>
                )}
                {success && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="p-4 rounded border border-[var(--green)] bg-[rgba(0,255,65,0.05)] mono text-[11px] text-[var(--green)] flex items-center gap-3"
                    >
                        <CheckCircle2 size={16} />
                        <span>[+] {success}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Confirmation Overlay */}
            {showConfirmRestore && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="glass max-w-md w-full p-8 border-l-4 border-l-[var(--red)] space-y-6">
                        <div className="flex items-center gap-3 text-[var(--red)]">
                            <AlertTriangle size={24} />
                            <h3 className="text-xl font-bold mono uppercase">Critical Warning</h3>
                        </div>
                        <p className="mono text-xs text-[var(--text-muted)] leading-relaxed">
                            You are about to perform a <span className="text-[var(--red)] font-black">SYSTEM_WIPE</span> and restore from <span className="text-white font-bold">{restoreFile?.name}</span>.
                            Existing data will be permanently deleted. This action cannot be undone.
                        </p>
                        <div className="flex gap-4">
                            <button
                                onClick={handleRestore}
                                className="flex-1 px-6 py-3 bg-[var(--red)] text-white font-bold mono text-xs rounded hover:opacity-90 active:scale-95 transition-all"
                            >
                                CONFIRM_OVERWRITE
                            </button>
                            <button
                                onClick={() => setShowConfirmRestore(false)}
                                className="px-6 py-3 border border-[var(--border)] text-[var(--text-muted)] mono text-xs rounded hover:bg-[var(--surface-2)] transition-all"
                            >
                                ABORT
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
