"use client";

// Shared building blocks for the post editor (new + edit), in the admin's neutral style.

export const INPUT =
    "w-full h-9 px-3 rounded-md bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none focus:border-white/25 transition-colors";

export const SELECT = `${INPUT} pr-8`;

export const BTN =
    "inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md border border-[var(--border)] text-sm text-[var(--text)] hover:bg-white/[0.04] transition-colors disabled:opacity-50 disabled:pointer-events-none";

export const BTN_PRIMARY =
    "inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:pointer-events-none";

export const BTN_DANGER =
    "inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-md border border-[rgba(248,113,113,0.35)] text-sm text-[var(--red)] hover:bg-[rgba(248,113,113,0.08)] transition-colors disabled:opacity-50 disabled:pointer-events-none";

// A settings section: title + optional description on top, content below.
export function Section({ title, description, children, footer }: { title: string; description?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
    return (
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)]">
            <div className="p-5 space-y-4">
                <div>
                    <h2 className="font-medium">{title}</h2>
                    {description && <p className="text-sm text-[var(--text-muted)] mt-1">{description}</p>}
                </div>
                {children}
            </div>
            {footer && <div className="px-5 py-3 border-t border-[var(--border-subtle)] flex items-center gap-3">{footer}</div>}
        </section>
    );
}

export function StatusText({ status, message }: { status: "idle" | "loading" | "success" | "error"; message: string }) {
    if (status !== "success" && status !== "error") return null;
    return <p className={`text-xs ${status === "error" ? "text-[var(--red)]" : "text-[var(--text-muted)]"}`}>{message}</p>;
}

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: React.ReactNode; children: React.ReactNode }) {
    return (
        <div>
            <label htmlFor={htmlFor} className="block text-sm font-medium mb-1.5">{label}</label>
            {children}
            {hint && <p className="text-xs text-[var(--text-dim)] mt-1.5 leading-relaxed">{hint}</p>}
        </div>
    );
}

// A card in the editor's right-hand settings rail.
export function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
    return (
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] p-4 space-y-4">
            {title && <h2 className="text-xs font-medium text-[var(--text-dim)]">{title}</h2>}
            {children}
        </section>
    );
}

export const PIPELINE_STAGES = ["DRAFT", "IN_REVIEW", "READY", "PUBLISHED"] as const;

const STAGE_LABEL: Record<string, string> = { DRAFT: "Draft", IN_REVIEW: "In review", READY: "Ready", PUBLISHED: "Published" };
const STAGE_COLOR: Record<string, string> = { DRAFT: "var(--text-dim)", IN_REVIEW: "#f59e0b", READY: "#60a5fa", PUBLISHED: "var(--green)" };

// Workflow stage (an internal label; publishing is done with the Publish button).
export function StagePicker({ value, onChange }: { value: string; onChange: (stage: string) => void }) {
    return (
        <div>
            <p className="text-sm font-medium mb-1.5">Stage</p>
            <div className="grid grid-cols-2 gap-1">
                {PIPELINE_STAGES.map((stage) => {
                    const active = value === stage;
                    return (
                        <button
                            key={stage}
                            type="button"
                            onClick={() => onChange(stage)}
                            aria-pressed={active}
                            className={`flex items-center gap-2 h-8 px-2.5 rounded-md border text-sm transition-colors ${active ? "border-white/20 bg-[var(--surface-2)] text-[var(--text)]" : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                        >
                            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: STAGE_COLOR[stage] }} aria-hidden />
                            {STAGE_LABEL[stage]}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

// Two-way choice for a writeup's machine status.
export function MachineStatusPicker({ value, onChange }: { value: string; onChange: (status: string) => void }) {
    return (
        <div>
            <p className="text-sm font-medium mb-1.5">Machine status</p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[var(--bg)] border border-[var(--border)]">
                {[
                    { key: "ACTIVE", label: "Active" },
                    { key: "RETIRED", label: "Retired" },
                ].map((s) => (
                    <button
                        key={s.key}
                        type="button"
                        onClick={() => onChange(value === s.key ? "" : s.key)}
                        aria-pressed={value === s.key}
                        className={`h-7 rounded text-sm transition-colors ${value === s.key ? "bg-[var(--surface-2)] text-[var(--text)] font-medium shadow-sm" : "text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                    >
                        {s.label}
                    </button>
                ))}
            </div>
            <p className="text-xs text-[var(--text-dim)] mt-1.5 leading-relaxed">
                {value === "ACTIVE" ? "Active boxes stay locked until they retire." : value === "RETIRED" ? "Retired: the writeup can be public." : "Not set."}
            </p>
        </div>
    );
}
