"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Award, Check, ExternalLink, Loader2, Plus, Trash2 } from "lucide-react";
import { saveCertifications } from "../actions";
import { CERT_COLORS, type Cert } from "@/lib/certs";

const MAX = 20;
const input = "w-full px-3 py-2 bg-[rgba(0,0,0,0.25)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors";
const label = "mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1 block";

function Badge({ cert }: { cert: Cert }) {
    return (
        <span
            title={cert.full || cert.name}
            className="mono text-[10px] font-bold uppercase px-2.5 py-1 rounded border inline-flex items-center gap-1"
            style={{ color: cert.color, borderColor: `color-mix(in srgb, ${cert.color} 40%, transparent)` }}
        >
            {cert.name || "—"}
            {cert.url && <ExternalLink size={9} />}
        </span>
    );
}

export function CertificationsEditor({ initial }: { initial: Cert[] }) {
    const [certs, setCerts] = useState<Cert[]>(initial);
    const [saving, startSaving] = useTransition();
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

    const update = (i: number, patch: Partial<Cert>) => setCerts((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));
    const move = (i: number, dir: -1 | 1) =>
        setCerts((cs) => {
            const next = [...cs];
            [next[i], next[i + dir]] = [next[i + dir], next[i]];
            return next;
        });
    const add = () =>
        setCerts((cs) => [...cs, { name: "", full: "", color: CERT_COLORS[cs.length % CERT_COLORS.length], url: "" }]);

    const counts = certs.reduce<Record<string, number>>((acc, c) => {
        const k = c.name.trim().toLowerCase();
        if (k) acc[k] = (acc[k] ?? 0) + 1;
        return acc;
    }, {});

    function save() {
        setMessage(null);
        startSaving(async () => {
            const res = await saveCertifications(certs);
            setMessage(res.ok ? { ok: true, text: "Saved — homepage and /pwned are updated." } : { ok: false, text: res.error });
        });
    }

    return (
        <div className="space-y-6">
            {/* Live preview */}
            <section className="glass p-5">
                <span className={label}>Preview</span>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] mr-1 flex items-center gap-1.5"><Award size={12} /> Certified</span>
                    {certs.filter((c) => c.name.trim()).map((c, i) => <Badge key={i} cert={c} />)}
                    {certs.every((c) => !c.name.trim()) && <span className="mono text-[10px] text-[var(--text-dim)]">No certifications — the row is hidden on the site.</span>}
                </div>
            </section>

            <section className="glass p-6 space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="mono text-sm font-bold uppercase tracking-widest">Certifications <span className="text-[var(--text-dim)]">{certs.length}/{MAX}</span></h2>
                    <button
                        type="button"
                        onClick={add}
                        disabled={certs.length >= MAX}
                        className="mono text-xs flex items-center gap-1.5 px-3 py-2 rounded border border-[var(--green)] text-[var(--green)] hover:bg-[rgba(0,255,65,0.08)] disabled:opacity-40"
                    >
                        <Plus size={14} /> Add certification
                    </button>
                </div>

                {certs.length === 0 && <p className="py-8 text-center mono text-xs text-[var(--text-muted)]">None yet.</p>}

                {certs.map((cert, i) => {
                    const dup = (counts[cert.name.trim().toLowerCase()] ?? 0) > 1;
                    return (
                        <div key={i} className="rounded-lg border border-[var(--border-subtle)] p-4 space-y-3" style={{ borderLeft: `3px solid ${cert.color}` }}>
                            <div className="grid sm:grid-cols-[1fr_2fr] gap-3">
                                <div>
                                    <label className={label}>Badge name *</label>
                                    <input className={`${input} ${dup ? "border-[var(--red)]!" : ""}`} value={cert.name} maxLength={30} onChange={(e) => update(i, { name: e.target.value })} placeholder="e.g. CPTS" />
                                    {dup && <span className="mono text-[10px] text-[var(--red)] mt-1 block">Listed more than once</span>}
                                </div>
                                <div>
                                    <label className={label}>Full name (shown on hover)</label>
                                    <input className={input} value={cert.full} maxLength={120} onChange={(e) => update(i, { full: e.target.value })} placeholder="e.g. Certified Penetration Testing Specialist – HackTheBox" />
                                </div>
                            </div>
                            <div className="grid sm:grid-cols-[1fr_2fr_auto] gap-3 items-end">
                                <div>
                                    <span className={label}>Colour</span>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {CERT_COLORS.map((c) => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => update(i, { color: c })}
                                                aria-label={`Colour ${c}`}
                                                className={`w-5 h-5 rounded-full border-2 ${cert.color.toLowerCase() === c.toLowerCase() ? "border-white" : "border-transparent"}`}
                                                style={{ background: c }}
                                            />
                                        ))}
                                        <input type="color" value={cert.color} onChange={(e) => update(i, { color: e.target.value })} aria-label="Custom colour" className="w-6 h-6 bg-transparent border-0 p-0 cursor-pointer" />
                                    </div>
                                </div>
                                <div>
                                    <label className={label}>Credential link (optional)</label>
                                    <input className={input} value={cert.url} maxLength={300} onChange={(e) => update(i, { url: e.target.value })} placeholder="https://www.credly.com/badges/…" />
                                </div>
                                <div className="flex items-center gap-1">
                                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30"><ArrowUp size={15} /></button>
                                    <button type="button" onClick={() => move(i, 1)} disabled={i === certs.length - 1} aria-label="Move down" className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30"><ArrowDown size={15} /></button>
                                    <button type="button" onClick={() => setCerts((cs) => cs.filter((_, j) => j !== i))} aria-label="Remove certification" className="p-1.5 text-[var(--text-muted)] hover:text-[var(--red)]"><Trash2 size={15} /></button>
                                </div>
                            </div>
                        </div>
                    );
                })}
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
