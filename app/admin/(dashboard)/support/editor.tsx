"use client";

import { useState, useTransition } from "react";
import { Bitcoin, Check, Coffee, CreditCard, Loader2, Smartphone, X } from "lucide-react";
import { saveSupportConfig } from "../actions";
import type { SupportConfig } from "@/lib/support";

const input = "w-full px-3 py-2 bg-[rgba(0,0,0,0.25)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors";
const label = "mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1 block";

export function SupportEditor({ initial, mpesaStatus, mpesaLive }: { initial: SupportConfig; mpesaStatus: string; mpesaLive: boolean }) {
    const [config, setConfig] = useState<SupportConfig>(initial);
    const [newAmount, setNewAmount] = useState("");
    const [saving, startSaving] = useTransition();
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

    const set = <K extends keyof SupportConfig>(key: K, value: SupportConfig[K]) => setConfig((c) => ({ ...c, [key]: value }));

    function addAmount() {
        const n = Number(newAmount);
        if (!Number.isInteger(n) || n < 10 || n > 150_000 || config.presetAmounts.includes(n) || config.presetAmounts.length >= 6) return;
        set("presetAmounts", [...config.presetAmounts, n].sort((a, b) => a - b));
        setNewAmount("");
    }

    function save() {
        setMessage(null);
        startSaving(async () => {
            const res = await saveSupportConfig(config);
            setMessage(res.ok ? { ok: true, text: "Saved — live on all posts." } : { ok: false, text: res.error });
        });
    }

    return (
        <div className="space-y-6">
            <section className="glass p-6 space-y-4">
                <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={config.enabled} onChange={(e) => set("enabled", e.target.checked)} className="w-4 h-4 accent-[var(--green)]" />
                    <span className="mono text-sm font-bold">Show the Support box on posts</span>
                </label>
                <div>
                    <label className={label} htmlFor="sp-heading">Heading</label>
                    <input id="sp-heading" className={input} maxLength={80} value={config.heading} onChange={(e) => set("heading", e.target.value)} />
                </div>
                <div>
                    <label className={label} htmlFor="sp-message">Message</label>
                    <textarea id="sp-message" rows={3} className={`${input} resize-none`} maxLength={400} value={config.message} onChange={(e) => set("message", e.target.value)} />
                </div>
            </section>

            <section className="glass p-6 space-y-4">
                <h2 className="mono text-sm font-bold uppercase tracking-widest">Links</h2>
                <div>
                    <label className={`${label} flex items-center gap-1.5`} htmlFor="sp-coffee"><Coffee size={12} /> Buy Me a Coffee</label>
                    <input id="sp-coffee" className={input} value={config.coffeeUrl} onChange={(e) => set("coffeeUrl", e.target.value)} placeholder="https://buymeacoffee.com/…  (empty = hidden)" />
                </div>
                <div>
                    <label className={`${label} flex items-center gap-1.5`} htmlFor="sp-paypal"><CreditCard size={12} /> PayPal</label>
                    <input id="sp-paypal" className={input} value={config.paypalUrl} onChange={(e) => set("paypalUrl", e.target.value)} placeholder="https://paypal.me/…  (empty = hidden)" />
                </div>
                <div>
                    <label className={`${label} flex items-center gap-1.5`} htmlFor="sp-btc"><Bitcoin size={12} /> Bitcoin address</label>
                    <input id="sp-btc" className={input} value={config.btcAddress} onChange={(e) => set("btcAddress", e.target.value.trim())} placeholder="bc1…  (empty = hidden)" spellCheck={false} />
                    <span className="mono text-[10px] text-[var(--text-dim)] mt-1 block">Shown with a QR code and a Copy button. Double-check it — donations sent to a wrong address are lost.</span>
                </div>
            </section>

            <section className="glass p-6 space-y-4">
                <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={config.mpesaEnabled} onChange={(e) => set("mpesaEnabled", e.target.checked)} className="w-4 h-4 accent-[#52B043]" />
                    <span className="mono text-sm font-bold flex items-center gap-2"><Smartphone size={14} className="text-[#52B043]" /> M-Pesa (STK push)</span>
                </label>
                <p className={`mono text-[11px] ${mpesaLive ? "text-[var(--green)]" : "text-[var(--orange)]"}`}>{mpesaStatus}</p>
                <div>
                    <span className={label}>Suggested amounts (KES)</span>
                    <div className="flex flex-wrap items-center gap-2">
                        {config.presetAmounts.map((a) => (
                            <span key={a} className="mono text-xs px-2.5 py-1.5 rounded border border-[#52B043] text-[#52B043] flex items-center gap-1.5">
                                {a.toLocaleString()}
                                <button type="button" aria-label={`Remove ${a}`} onClick={() => set("presetAmounts", config.presetAmounts.filter((x) => x !== a))} className="hover:text-[var(--red)]"><X size={12} /></button>
                            </span>
                        ))}
                        {config.presetAmounts.length < 6 && (
                            <span className="flex items-center gap-1">
                                <input
                                    className="w-24 px-2 py-1.5 bg-[rgba(0,0,0,0.25)] border border-[var(--border)] rounded mono text-xs text-white focus:outline-none focus:border-[#52B043]"
                                    inputMode="numeric"
                                    value={newAmount}
                                    onChange={(e) => setNewAmount(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addAmount())}
                                    placeholder="e.g. 2000"
                                />
                                <button type="button" onClick={addAmount} className="mono text-xs px-2 py-1.5 rounded border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]">Add</button>
                            </span>
                        )}
                    </div>
                    <span className="mono text-[10px] text-[var(--text-dim)] mt-1 block">KES 10–150,000. Donors can still type any amount in that range.</span>
                </div>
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
                {message && <span className={`mono text-xs ${message.ok ? "text-[var(--green)]" : "text-[var(--red)]"}`}>{message.text}</span>}
            </div>
        </div>
    );
}
