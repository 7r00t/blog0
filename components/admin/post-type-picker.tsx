"use client";

import { BookOpen, FileText } from "lucide-react";
import type { PostType } from "@/lib/post-types";

const OPTIONS: { value: PostType; title: string; description: string; Icon: typeof FileText }[] = [
    {
        value: "WRITEUP",
        title: "Writeup",
        description: "HTB / CTF machine walkthrough with target intel, difficulty and attack path. Shown in /writeups.",
        Icon: FileText,
    },
    {
        value: "ARTICLE",
        title: "Article",
        description: "Anything that isn't a box: research, tools, opinions, tutorials. Shown in /blog.",
        Icon: BookOpen,
    },
];

export function PostTypePicker({ value, onChange }: { value: PostType; onChange: (type: PostType) => void }) {
    const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];
    return (
        <fieldset>
            <legend className="text-sm font-medium mb-1.5">Type</legend>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[var(--bg)] border border-[var(--border)]">
                {OPTIONS.map(({ value: option, title, Icon }) => {
                    const active = value === option;
                    return (
                        <button
                            key={option}
                            type="button"
                            onClick={() => onChange(option)}
                            aria-pressed={active}
                            className={`flex items-center justify-center gap-1.5 h-7 rounded text-sm transition-colors ${active ? "bg-[var(--surface-2)] text-[var(--text)] font-medium shadow-sm" : "text-[var(--text-muted)] hover:text-[var(--text)]"}`}
                        >
                            <Icon size={14} /> {title}
                        </button>
                    );
                })}
            </div>
            <p className="text-xs text-[var(--text-dim)] mt-1.5 leading-relaxed">{current.description}</p>
        </fieldset>
    );
}
