"use client";

import { Globe, KeyRound, Lock } from "lucide-react";

type Props = {
    isLocked: boolean;
    onChange: (locked: boolean) => void;
    noun: string;
    hasExistingPassword?: boolean;
};

// Public / Locked choice. The password is optional and only exists when locked.
export function LockControl({ isLocked, onChange, noun, hasExistingPassword = false }: Props) {
    const option = (locked: boolean) =>
        `flex-1 flex items-center justify-center gap-2 px-4 py-2.5 mono text-xs font-bold uppercase tracking-widest rounded transition-all border ${isLocked === locked
            ? locked
                ? "border-[var(--red)] text-[var(--red)] bg-[rgba(255,64,64,0.1)]"
                : "border-[var(--green)] text-[var(--green)] bg-[rgba(0,255,65,0.08)]"
            : "border-[var(--border)] text-[var(--text-dim)] hover:text-[var(--text-muted)]"
        }`;

    return (
        <div className="glass p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2" role="radiogroup" aria-label="Visibility">
                <button type="button" role="radio" aria-checked={!isLocked} onClick={() => onChange(false)} className={option(false)}>
                    <Globe size={14} /> Public — anyone can read
                </button>
                <button type="button" role="radio" aria-checked={isLocked} onClick={() => onChange(true)} className={option(true)}>
                    <Lock size={14} /> Locked
                </button>
            </div>

            {isLocked ? (
                <div className="space-y-2">
                    <label htmlFor="post-password" className="mono text-[10px] text-[var(--red)] uppercase font-bold flex items-center gap-1.5">
                        <KeyRound size={12} /> Unlock password <span className="text-[var(--text-dim)] normal-case font-normal">(optional{hasExistingPassword ? " — already set" : ""})</span>
                    </label>
                    <input
                        id="post-password"
                        name="password"
                        type="password"
                        // Stop the browser from autofilling the admin login password here.
                        autoComplete="new-password"
                        placeholder={hasExistingPassword ? "Leave empty to keep the current password" : "Leave empty for no password"}
                        className="w-full px-4 py-2 bg-[rgba(0,0,0,0.2)] border border-[rgba(255,64,64,0.3)] rounded mono text-sm text-[var(--red)] focus:outline-none focus:border-[var(--red)] transition-colors"
                    />
                    <p className="mono text-[10px] text-[var(--text-muted)] leading-relaxed">
                        Readers see only the intro. With a password they can unlock the full {noun}; without one it stays hidden until you switch it back to Public.
                    </p>
                </div>
            ) : (
                <p className="mono text-[10px] text-[var(--text-muted)]">This {noun} is fully readable by everyone. No password needed.</p>
            )}
        </div>
    );
}
