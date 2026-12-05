"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Check, ExternalLink, Loader2, Plus, Trash2 } from "lucide-react";
import { saveCurrentlyHacking } from "../actions";
import type { CurrentlyHackingConfig, HackingEntry } from "@/lib/currently-hacking";

type WriteupOption = { slug: string; title: string; status: string; isLocked: boolean };

const MAX_ENTRIES = 8;
const input = "w-full px-3 py-2 bg-[rgba(0,0,0,0.25)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors";
const label = "mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest mb-1 block";

// "HTB Silentium — Season 10 Writeup" → "Silentium"
function boxNameFromTitle(title: string) {
    return title.replace(/\b(HTB|HackTheBox|writeup)\b/gi, "").split(/\s[—–|-]\s/)[0].replace(/\s+/g, " ").trim();
}

export function CurrentlyHackingEditor({ initial, writeups, autoPreview }: {
    initial: CurrentlyHackingConfig;
    writeups: WriteupOption[];
    autoPreview: string[];
}) {
    const [config, setConfig] = useState<CurrentlyHackingConfig>(initial);
    const [saving, startSaving] = useTransition();
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

    const set = <K extends keyof CurrentlyHackingConfig>(key: K, value: CurrentlyHackingConfig[K]) =>
        setConfig((c) => ({ ...c, [key]: value }));
    const setEntries = (entries: HackingEntry[]) => set("entries", entries);
    const updateEntry = (i: number, patch: Partial<HackingEntry>) =>
        setEntries(config.entries.map((e, j) => (j === i ? { ...e, ...patch } : e)));
    const move = (i: number, dir: -1 | 1) => {
        const next = [...config.entries];
        [next[i], next[i + dir]] = [next[i + dir], next[i]];
        setEntries(next);
    };

    function linkPost(i: number, slug: string) {
        const post = writeups.find((w) => w.slug === slug);
        // Fill the name from the writeup when the box has none yet.
        updateEntry(i, { postSlug: slug, ...(post && !config.entries[i].name.trim() ? { name: boxNameFromTitle(post.title) } : {}) });
    }

    const nameCounts = config.entries.reduce<Record<string, number>>((acc, e) => {
        const key = e.name.trim().toLowerCase();
        if (key) acc[key] = (acc[key] ?? 0) + 1;
        return acc;
    }, {});
    const isDuplicate = (name: string) => (nameCounts[name.trim().toLowerCase()] ?? 0) > 1;

    function save() {
        setMessage(null);
        startSaving(async () => {
            const res = await saveCurrentlyHacking(config);
            setMessage(res.ok ? { ok: true, text: "Saved — the homepage is updated." } : { ok: false, text: res.error });
        });
    }

    const dimIfOff = config.enabled ? "" : "opacity-40 pointer-events-none";

    return (
        <div className="space-y-6">
            {/* Visibility + mode */}
            <section className="glass p-6 space-y-5">
                <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" checked={config.enabled} onChange={(e) => set("enabled", e.target.checked)} className="w-4 h-4 accent-[var(--green)]" />
                    <span className="mono text-sm font-bold">Show &quot;Currently Hacking&quot; on the homepage</span>
                </label>

                <div className={dimIfOff}>
                    <span className={label}>Mode</span>
                    <div className="grid sm:grid-cols-2 gap-3">
                        {([
                            ["auto", "Automatic", `Writeups marked ACTIVE${autoPreview.length ? ` — right now: ${autoPreview.join(", ")}` : " — none right now, so the strip is hidden"}.`],
                            ["manual", "Manual", "You pick the boxes below."],
                        ] as const).map(([value, title, desc]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => set("mode", value)}
                                aria-pressed={config.mode === value}
                                className={`text-left p-4 rounded-lg border transition-all ${config.mode === value ? "border-[var(--green)] bg-[rgba(0,255,65,0.05)]" : "border-[var(--border)] opacity-60 hover:opacity-100"}`}
                            >
                                <span className={`mono text-sm font-bold ${config.mode === value ? "text-[var(--green)]" : ""}`}>{title}</span>
                                <span className="block mono text-[10px] text-[var(--text-muted)] mt-1.5 leading-relaxed">{desc}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* Heading text */}
            <section className={`glass p-6 grid sm:grid-cols-2 gap-4 ${dimIfOff}`}>
                <div>
                    <label className={label} htmlFor="ch-title">Heading</label>
                    <input id="ch-title" className={input} value={config.title} maxLength={60} onChange={(e) => set("title", e.target.value)} placeholder="Currently Hacking" />
                </div>
                <div>
                    <label className={label} htmlFor="ch-label">Label next to “Live”</label>
                    <input id="ch-label" className={input} value={config.label} maxLength={40} onChange={(e) => set("label", e.target.value)} placeholder={config.mode === "auto" ? "Auto: Season N" : "e.g. Season 12"} />
                </div>
                <div className="sm:col-span-2">
                    <label className={label} htmlFor="ch-sub">Subtitle</label>
                    <input id="ch-sub" className={input} value={config.subtitle} maxLength={160} onChange={(e) => set("subtitle", e.target.value)} />
                </div>
            </section>

            {/* Manual boxes */}
            {config.enabled && config.mode === "manual" && (
                <section className="glass p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="mono text-sm font-bold uppercase tracking-widest">Boxes <span className="text-[var(--text-dim)]">{config.entries.length}/{MAX_ENTRIES}</span></h2>
                        <button
                            type="button"
                            onClick={() => setEntries([...config.entries, { name: "", postSlug: "" }])}
                            disabled={config.entries.length >= MAX_ENTRIES}
                            className="mono text-xs flex items-center gap-1.5 px-3 py-2 rounded border border-[var(--green)] text-[var(--green)] hover:bg-[rgba(0,255,65,0.08)] disabled:opacity-40"
                        >
                            <Plus size={14} /> Add box
                        </button>
                    </div>

                    {config.entries.length === 0 && (
                        <p className="py-8 text-center mono text-xs text-[var(--text-muted)]">No boxes yet — the strip stays hidden until you add one.</p>
                    )}

                    {config.entries.length > 0 && (
                        <div className="hidden sm:grid grid-cols-[1fr_1.4fr_auto] gap-3 px-1">
                            <span className={label}>Box name</span>
                            <span className={label}>Linked writeup (optional)</span>
                            <span className="w-[88px]" />
                        </div>
                    )}

                    {config.entries.map((entry, i) => {
                        const linked = writeups.find((w) => w.slug === entry.postSlug);
                        const dup = isDuplicate(entry.name);
                        return (
                            <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1.4fr_auto] gap-3 items-start">
                                <div>
                                    <input
                                        className={`${input} ${dup ? "border-[var(--red)]!" : ""}`}
                                        value={entry.name}
                                        maxLength={60}
                                        onChange={(e) => updateEntry(i, { name: e.target.value })}
                                        placeholder="e.g. Silentium"
                                        aria-label={`Box ${i + 1} name`}
                                    />
                                    {dup && <span className="mono text-[10px] text-[var(--red)] mt-1 block">Listed more than once</span>}
                                </div>
                                <div>
                                    <select className={input} value={entry.postSlug} onChange={(e) => linkPost(i, e.target.value)} aria-label={`Box ${i + 1} linked writeup`}>
                                        <option value="">— not linked —</option>
                                        {writeups.map((w) => (
                                            <option key={w.slug} value={w.slug}>
                                                {w.title}{w.status !== "PUBLISHED" ? " (draft)" : ""}{w.isLocked ? " 🔒" : ""}
                                            </option>
                                        ))}
                                    </select>
                                    {linked && linked.status !== "PUBLISHED" && (
                                        <span className="mono text-[10px] text-[var(--orange)] mt-1 block">Draft — the card links once it&apos;s published.</span>
                                    )}
                                    {linked && linked.status === "PUBLISHED" && (
                                        <a href={`/blog/${linked.slug}`} target="_blank" rel="noopener noreferrer" className="mono text-[10px] text-[var(--cyan)] mt-1 inline-flex items-center gap-1">
                                            open writeup <ExternalLink size={10} />
                                        </a>
                                    )}
                                </div>
                                <div className="flex items-center gap-1 sm:pt-1">
                                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30"><ArrowUp size={15} /></button>
                                    <button type="button" onClick={() => move(i, 1)} disabled={i === config.entries.length - 1} aria-label="Move down" className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-30"><ArrowDown size={15} /></button>
                                    <button type="button" onClick={() => setEntries(config.entries.filter((_, j) => j !== i))} aria-label="Remove box" className="p-1.5 text-[var(--text-muted)] hover:text-[var(--red)]"><Trash2 size={15} /></button>
                                </div>
                            </div>
                        );
                    })}

                    <p className="mono text-[10px] text-[var(--text-dim)] pt-2 border-t border-[var(--border-subtle)]">
                        Linking a writeup makes the card clickable and uses its machine avatar. Locked writeups show a 🔒 on the card.
                    </p>
                </section>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                    type="button"
                    onClick={save}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                    {saving ? "Saving…" : "Save"}
                </button>
                <a href="/" target="_blank" rel="noopener noreferrer" className="mono text-xs text-[var(--text-muted)] hover:text-[var(--cyan)] flex items-center gap-1">
                    View homepage <ExternalLink size={12} />
                </a>
                {message && (
                    <span className={`mono text-xs ${message.ok ? "text-[var(--green)]" : "text-[var(--red)]"}`}>{message.text}</span>
                )}
            </div>
        </div>
    );
}
