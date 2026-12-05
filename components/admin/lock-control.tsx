"use client";

import { Globe, Lock } from "lucide-react";

type Props = {
    isLocked: boolean;
    onChange: (locked: boolean) => void;
    noun: string;
    hasExistingPassword?: boolean;
};

// Public / Locked choice. The password is optional and only exists when locked.
export function LockControl({ isLocked, onChange, noun, hasExistingPassword = false }: Props) {
    const option = (locked: boolean) =>
        `flex items-center justify-center gap-1.5 h-7 rounded text-sm transition-colors ${isLocked === locked
            ? "bg-[var(--surface-2)] text-[var(--text)] font-medium shadow-sm"
            : "text-[var(--text-muted)] hover:text-[var(--text)]"
        }`;

    return (
        <div>
            <p className="text-sm font-medium mb-1.5">Access</p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[var(--bg)] border border-[var(--border)]" role="radiogroup" aria-label="Visibility">
                <button type="button" role="radio" aria-checked={!isLocked} onClick={() => onChange(false)} className={option(false)}>
                    <Globe size={14} /> Public
                </button>
                <button type="button" role="radio" aria-checked={isLocked} onClick={() => onChange(true)} className={option(true)}>
                    <Lock size={14} className={isLocked ? "text-[var(--orange)]" : ""} /> Locked
                </button>
            </div>

            {isLocked ? (
                <div className="mt-3 space-y-1.5">
                    <label htmlFor="post-password" className="block text-xs text-[var(--text-muted)]">
                        Unlock password <span className="text-[var(--text-dim)]">(optional{hasExistingPassword ? ", already set" : ""})</span>
                    </label>
                    <input
                        id="post-password"
                        name="password"
                        type="password"
                        // Stop the browser from autofilling the admin login password here.
                        autoComplete="new-password"
                        placeholder={hasExistingPassword ? "Leave empty to keep it" : "Leave empty for none"}
                        className="w-full h-9 px-3 rounded-md bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none focus:border-white/25"
                    />
                    <p className="text-xs text-[var(--text-dim)] leading-relaxed">
                        Readers see only the intro. With a password they can unlock the full {noun}; without one it stays hidden until you make it public.
                    </p>
                </div>
            ) : (
                <p className="text-xs text-[var(--text-dim)] mt-1.5">Anyone can read this {noun}.</p>
            )}
        </div>
    );
}
