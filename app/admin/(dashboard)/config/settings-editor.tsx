"use client";

import { useState } from "react";
import { updateGlobalSettings } from "./settings-actions";
import { INPUT, BTN_PRIMARY, Field, Section, StatusText } from "@/components/admin/editor-ui";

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
            setMessage("Saved.");
            setTimeout(() => setStatus("idle"), 3000);
        }
    }

    const fields = [
        { key: "SITE_TITLE", label: "Site title", type: "text", span: true },
        { key: "GITHUB_URL", label: "GitHub URL", type: "url", span: false },
        { key: "CONTACT_EMAIL", label: "Contact email", type: "email", span: false },
    ];

    return (
        <form onSubmit={handleSubmit}>
            <Section
                title="General"
                description="Used in the site header, footer and metadata."
                footer={
                    <>
                        <button type="submit" disabled={status === "loading"} className={BTN_PRIMARY}>
                            {status === "loading" ? "Saving…" : "Save"}
                        </button>
                        <StatusText status={status} message={message} />
                    </>
                }
            >
                <div className="grid sm:grid-cols-2 gap-4">
                    {fields.map((f) => (
                        <div key={f.key} className={f.span ? "sm:col-span-2" : ""}>
                            <Field label={f.label} htmlFor={`setting-${f.key}`}>
                                <input
                                    id={`setting-${f.key}`}
                                    type={f.type}
                                    value={settings[f.key] ?? ""}
                                    onChange={(e) => handleChange(f.key, e.target.value)}
                                    className={INPUT}
                                />
                            </Field>
                        </div>
                    ))}
                </div>
            </Section>
        </form>
    );
}
