"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { BTN_PRIMARY, Section } from "@/components/admin/editor-ui";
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
                setMessage({ text: "Saved.", type: "success" });
                router.refresh();
            } else {
                const err = await res.json();
                setMessage({ text: err.error || "Failed to save configuration.", type: "error" });
            }
        } catch (e) {
            setMessage({ text: "That isn't valid JSON. Check for a missing comma or quote.", type: "error" });
        } finally {
            setIsSaving(false);
        }
    }

    function handleReset() {
        if (confirm("Replace the editor contents with the default homepage content? Nothing is saved until you click Save.")) {
            setJson(JSON.stringify(DEFAULT_CONFIG, null, 2));
        }
    }

    return (
        <Section
            title="Homepage content"
            description="Name, intro, typewriter lines and stats shown on the homepage, as JSON."
            footer={
                <>
                    <button type="button" onClick={handleSave} disabled={isSaving} className={BTN_PRIMARY}>
                        {isSaving ? "Saving…" : "Save"}
                    </button>
                    {message.text && (
                        <p className={`text-xs ${message.type === "error" ? "text-[var(--red)]" : "text-[var(--text-muted)]"}`}>{message.text}</p>
                    )}
                    <button type="button" onClick={handleReset} className="ml-auto inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text)]">
                        <RotateCcw size={12} /> Reset to defaults
                    </button>
                </>
            }
        >
            <textarea
                value={json}
                onChange={(e) => setJson(e.target.value)}
                rows={22}
                aria-label="Homepage content JSON"
                className="font-code w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-4 py-3 text-[13px]! text-[var(--text)] focus:outline-none focus:border-white/25 transition-colors leading-relaxed resize-y"
                spellCheck={false}
            />
        </Section>
    );
}
