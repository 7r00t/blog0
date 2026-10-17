"use client";

import { useState } from "react";
import { updateGlobalSettings } from "./settings-actions";
import { Save, Settings, AlertTriangle, CheckCircle2, Link as LinkIcon, Mail, Type } from "lucide-react";

export function SettingsEditor({ initialSettings }: { initialSettings: Record<string, string> }) {
    const [settings, setSettings] = useState(initialSettings);
    const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [message, setMessage] = useState("");

    const handleChange = (key: string, value: string) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setStatus("loading");
        setMessage("");

        const res = await updateGlobalSettings(settings);
        if (res.error) {
            setStatus("error");
            setMessage(res.error);
        } else {
            setStatus("success");
            setMessage("Global settings securely injected.");
            setTimeout(() => setStatus("idle"), 3000);
        }
    }

    return (
        <div className="glass p-6 border-l-[var(--cyan)] relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-br from-[rgba(0,245,255,0.05)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-xl blur pointer-events-none"></div>

            <h3 className="text-xl font-bold mono flex items-center justify-between gap-2 mb-6 relative z-10">
                <div className="flex items-center gap-2 text-white">
                    <Settings className="text-[var(--cyan)]" size={20} />
                    Global_Environment
                </div>
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
                <div className="space-y-2">
                    <label className="mono text-[10px] text-[var(--cyan)] uppercase tracking-widest flex items-center gap-1.5">
                        <Type size={12} /> SITE_TITLE
                    </label>
                    <input
                        type="text"
                        value={settings["SITE_TITLE"]}
                        onChange={(e) => handleChange("SITE_TITLE", e.target.value)}
                        className="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(0,245,255,0.2)] focus:border-[var(--cyan)] mono text-sm p-3 rounded text-white transition-all outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                        <label className="mono text-[10px] text-[var(--cyan)] uppercase tracking-widest flex items-center gap-1.5">
                            <LinkIcon size={12} /> GITHUB_URL
                        </label>
                        <input
                            type="text"
                            value={settings["GITHUB_URL"]}
                            onChange={(e) => handleChange("GITHUB_URL", e.target.value)}
                            className="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(0,245,255,0.2)] focus:border-[var(--cyan)] mono text-sm p-3 rounded text-white transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="mono text-[10px] text-[var(--cyan)] uppercase tracking-widest flex items-center gap-1.5">
                            <Mail size={12} /> CONTACT_EMAIL
                        </label>
                        <input
                            type="text"
                            value={settings["CONTACT_EMAIL"]}
                            onChange={(e) => handleChange("CONTACT_EMAIL", e.target.value)}
                            className="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(0,245,255,0.2)] focus:border-[var(--cyan)] mono text-sm p-3 rounded text-white transition-all outline-none"
                        />
                    </div>
                </div>

                <div className="pt-4 flex items-center gap-4">
                    <button
                        type="submit"
                        disabled={status === "loading"}
                        className="flex items-center gap-2 bg-[rgba(0,245,255,0.1)] text-[var(--cyan)] hover:bg-[var(--cyan)] hover:text-black border border-[var(--cyan)] px-5 py-2.5 rounded mono text-[10px] uppercase font-bold tracking-wider transition-all disabled:opacity-50"
                    >
                        {status === "loading" ? (
                            <span className="animate-pulse">INJECTING...</span>
                        ) : (
                            <>
                                <Save size={14} /> PUSH_GLOBALS
                            </>
                        )}
                    </button>

                    {status === "success" && (
                        <p className="text-[var(--green)] mono text-[10px] flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2">
                            <CheckCircle2 size={12} /> {message}
                        </p>
                    )}
                    {status === "error" && (
                        <p className="text-[var(--red)] mono text-[10px] flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2">
                            <AlertTriangle size={12} /> {message}
                        </p>
                    )}
                </div>
            </form>
        </div>
    );
}
