"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Bell, Check, KeyRound, Loader2, Mail, Plus, Send, Server, X } from "lucide-react";
import { saveEmailSettingsAction, testEmailSettingsAction } from "../actions";
import { NOTIFY_EVENTS, SMTP_PRESETS, type EmailSettingsView, type NotifyEvent } from "@/lib/email/settings";

const input = "w-full px-3 py-2 bg-[rgba(0,0,0,0.25)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors";
const label = "mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1 block";

type Form = Omit<EmailSettingsView, "hasPassword" | "passwordUnreadable"> & { password: string; clearPassword: boolean };

export function EmailEditor({ initial }: { initial: EmailSettingsView }) {
    const { hasPassword, passwordUnreadable, ...rest } = initial;
    const [form, setForm] = useState<Form>({ ...rest, password: "", clearPassword: false });
    const [newRecipient, setNewRecipient] = useState("");
    const [testTo, setTestTo] = useState(initial.notifyTo[0] ?? "");
    const [presetNote, setPresetNote] = useState("");
    const [saving, startSaving] = useTransition();
    const [testing, startTesting] = useTransition();
    const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);

    const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

    function applyPreset(p: (typeof SMTP_PRESETS)[number]) {
        setForm((f) => ({ ...f, host: p.host, port: p.port, security: p.security }));
        setPresetNote(p.note);
    }

    function addRecipient() {
        const v = newRecipient.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || form.notifyTo.includes(v) || form.notifyTo.length >= 5) return;
        set("notifyTo", [...form.notifyTo, v]);
        if (!testTo) setTestTo(v);
        setNewRecipient("");
    }

    function save() {
        setSaveMsg(null);
        startSaving(async () => {
            const res = await saveEmailSettingsAction(form);
            if (res.ok) setForm((f) => ({ ...f, password: "", clearPassword: false }));
            setSaveMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error });
        });
    }

    function test() {
        setTestMsg(null);
        startTesting(async () => {
            const res = await testEmailSettingsAction(form, testTo);
            setTestMsg(res.ok ? { ok: true, text: res.text } : { ok: false, text: res.error });
        });
    }

    const passwordState = form.clearPassword
        ? "Will be removed on save."
        : form.password
            ? "New password — saved encrypted when you press Save."
            : hasPassword
                ? passwordUnreadable
                    ? "⚠ Saved password can't be decrypted (the site's AUTH_SECRET changed) — enter it again."
                    : "A password is saved (encrypted). Leave blank to keep it."
                : "No password saved yet.";

    return (
        <div className="space-y-6">
            {/* Contact email */}
            <section className="glass p-6 space-y-3">
                <h2 className="mono text-sm font-bold uppercase tracking-widest flex items-center gap-2"><Mail size={14} /> Public contact email</h2>
                <input className={input} value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} placeholder="contact@yourdomain.com" />
                <p className="mono text-[10px] text-[var(--text-dim)]">Shown on the homepage &quot;Contact&quot; buttons and contact card.</p>
            </section>

            {/* SMTP */}
            <section className="glass p-6 space-y-5">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <h2 className="mono text-sm font-bold uppercase tracking-widest flex items-center gap-2"><Server size={14} /> SMTP server</h2>
                    <label className="flex items-center gap-2 cursor-pointer mono text-xs">
                        <input type="checkbox" checked={form.enabled} onChange={(e) => set("enabled", e.target.checked)} className="w-4 h-4 accent-[var(--green)]" />
                        Send email
                    </label>
                </div>

                <div>
                    <span className={label}>Quick setup</span>
                    <div className="flex flex-wrap gap-2">
                        {SMTP_PRESETS.map((p) => (
                            <button key={p.name} type="button" onClick={() => applyPreset(p)} className="mono text-[11px] px-3 py-1.5 rounded border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--green)] hover:border-[var(--green)]">
                                {p.name}
                            </button>
                        ))}
                    </div>
                    {presetNote && <p className="mono text-[10px] text-[var(--cyan)] mt-2">{presetNote}</p>}
                </div>

                <div className="grid sm:grid-cols-[1fr_110px_150px] gap-3">
                    <div>
                        <label className={label} htmlFor="em-host">Host</label>
                        <input id="em-host" className={input} value={form.host} onChange={(e) => set("host", e.target.value)} placeholder="smtp.gmail.com" />
                    </div>
                    <div>
                        <label className={label} htmlFor="em-port">Port</label>
                        <input id="em-port" className={input} inputMode="numeric" value={form.port} onChange={(e) => set("port", Number(e.target.value) || 0)} />
                    </div>
                    <div>
                        <label className={label} htmlFor="em-sec">Security</label>
                        <select id="em-sec" className={input} value={form.security} onChange={(e) => set("security", e.target.value as Form["security"])}>
                            <option value="starttls">STARTTLS (587)</option>
                            <option value="ssl">SSL/TLS (465)</option>
                            <option value="none">None (not recommended)</option>
                        </select>
                    </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                        <label className={label} htmlFor="em-user">Username</label>
                        <input id="em-user" className={input} value={form.username} onChange={(e) => set("username", e.target.value)} autoComplete="off" placeholder="you@gmail.com" />
                    </div>
                    <div>
                        <label className={`${label} flex items-center gap-1`} htmlFor="em-pass"><KeyRound size={11} /> Password / app password</label>
                        <input
                            id="em-pass"
                            className={input}
                            type="password"
                            autoComplete="new-password"
                            value={form.password}
                            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value, clearPassword: false }))}
                            placeholder={hasPassword ? "•••••••• (saved)" : ""}
                        />
                        <span className={`mono text-[10px] mt-1 block ${passwordUnreadable && !form.password ? "text-[var(--orange)]" : "text-[var(--text-dim)]"}`}>
                            {passwordState}
                            {hasPassword && !form.password && !form.clearPassword && (
                                <button type="button" onClick={() => set("clearPassword", true)} className="ml-2 underline hover:text-[var(--red)]">remove</button>
                            )}
                        </span>
                    </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                        <label className={label} htmlFor="em-fromname">From name</label>
                        <input id="em-fromname" className={input} value={form.fromName} onChange={(e) => set("fromName", e.target.value)} />
                    </div>
                    <div>
                        <label className={label} htmlFor="em-from">From address</label>
                        <input id="em-from" className={input} value={form.fromAddress} onChange={(e) => set("fromAddress", e.target.value)} placeholder="noreply@yourdomain.com" />
                        <span className="mono text-[10px] text-[var(--text-dim)] mt-1 block">Most providers only allow your own (verified) address here.</span>
                    </div>
                </div>

                {/* Test */}
                <div className="rounded-lg border border-[var(--border-subtle)] p-4 space-y-3">
                    <span className={label}>Test these settings (before or after saving)</span>
                    <div className="flex gap-2 flex-wrap">
                        <input className={`${input} flex-1 min-w-[200px]`} value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="send test to…" />
                        <button
                            type="button"
                            onClick={test}
                            disabled={testing || !form.host || !testTo}
                            className="mono text-xs flex items-center gap-1.5 px-4 py-2 rounded border border-[var(--cyan)] text-[var(--cyan)] hover:bg-[rgba(0,245,255,0.08)] disabled:opacity-40"
                        >
                            {testing ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                            {testing ? "Connecting…" : "Send test email"}
                        </button>
                    </div>
                    {testMsg && (
                        <p className={`mono text-xs flex items-start gap-2 ${testMsg.ok ? "text-[var(--green)]" : "text-[var(--red)]"}`}>
                            {testMsg.ok ? <Check size={14} className="shrink-0 mt-0.5" /> : <AlertTriangle size={14} className="shrink-0 mt-0.5" />} {testMsg.text}
                        </p>
                    )}
                </div>
            </section>

            {/* Notifications */}
            <section className="glass p-6 space-y-5">
                <h2 className="mono text-sm font-bold uppercase tracking-widest flex items-center gap-2"><Bell size={14} /> Notifications</h2>

                <div>
                    <span className={label}>Send notifications to</span>
                    <div className="flex flex-wrap items-center gap-2">
                        {form.notifyTo.map((addr) => (
                            <span key={addr} className="mono text-xs px-2.5 py-1.5 rounded border border-[var(--green)] text-[var(--green)] flex items-center gap-1.5">
                                {addr}
                                <button type="button" aria-label={`Remove ${addr}`} onClick={() => set("notifyTo", form.notifyTo.filter((a) => a !== addr))} className="hover:text-[var(--red)]"><X size={12} /></button>
                            </span>
                        ))}
                        {form.notifyTo.length < 5 && (
                            <span className="flex items-center gap-1">
                                <input
                                    className="w-56 px-2 py-1.5 bg-[rgba(0,0,0,0.25)] border border-[var(--border)] rounded mono text-xs text-white focus:outline-none focus:border-[var(--green)]"
                                    value={newRecipient}
                                    onChange={(e) => setNewRecipient(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addRecipient())}
                                    placeholder="you@example.com"
                                />
                                <button type="button" onClick={addRecipient} className="mono text-xs px-2 py-1.5 rounded border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] flex items-center gap-1"><Plus size={12} /> Add</button>
                            </span>
                        )}
                    </div>
                </div>

                <div className="space-y-3">
                    {(Object.keys(NOTIFY_EVENTS) as NotifyEvent[]).map((key) => (
                        <label key={key} className="flex items-start gap-3 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.notify[key]}
                                onChange={(e) => set("notify", { ...form.notify, [key]: e.target.checked })}
                                className="w-4 h-4 mt-0.5 accent-[var(--green)]"
                            />
                            <span>
                                <span className="mono text-sm text-[var(--text)] block">{NOTIFY_EVENTS[key].label}</span>
                                <span className="mono text-[10px] text-[var(--text-dim)]">{NOTIFY_EVENTS[key].hint}</span>
                            </span>
                        </label>
                    ))}
                </div>
                <p className="mono text-[10px] text-[var(--text-dim)]">At most 10 emails per type per hour. Sent and failed emails appear in the dashboard audit log.</p>
            </section>

            <div className="flex flex-wrap items-center gap-4">
                <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                    {saving ? "Saving…" : "Save"}
                </button>
                {saveMsg && <span className={`mono text-xs ${saveMsg.ok ? "text-[var(--green)]" : "text-[var(--red)]"}`}>{saveMsg.text}</span>}
            </div>
        </div>
    );
}
