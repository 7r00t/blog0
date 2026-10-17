"use client";

import { BookOpen, Terminal } from "lucide-react";
import type { PostType } from "@/lib/post-types";

const OPTIONS: { value: PostType; title: string; description: string; Icon: typeof Terminal; color: string }[] = [
    {
        value: "WRITEUP",
        title: "Writeup",
        description: "HTB / CTF machine walkthrough. Shows target intel, difficulty, attack path. Lives in /writeups.",
        Icon: Terminal,
        color: "var(--cyan)",
    },
    {
        value: "ARTICLE",
        title: "Blog article",
        description: "Anything that isn't a box: research, tools, opinions, tutorials. Clean reading layout. Lives in /blog.",
        Icon: BookOpen,
        color: "var(--purple)",
    },
];

export function PostTypePicker({ value, onChange }: { value: PostType; onChange: (type: PostType) => void }) {
    return (
        <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <legend className="mono text-xs text-[var(--text-muted)] uppercase font-bold mb-2">What are you publishing?</legend>
            {OPTIONS.map(({ value: option, title, description, Icon, color }) => {
                const active = value === option;
                return (
                    <button
                        key={option}
                        type="button"
                        onClick={() => onChange(option)}
                        aria-pressed={active}
                        className={`text-left p-4 rounded-lg border transition-all ${active ? "bg-[rgba(255,255,255,0.04)]" : "border-[var(--border)] opacity-60 hover:opacity-100"}`}
                        style={active ? { borderColor: color, boxShadow: `0 0 20px color-mix(in srgb, ${color} 20%, transparent)` } : undefined}
                    >
                        <span className="flex items-center gap-2 mono text-sm font-bold" style={{ color: active ? color : undefined }}>
                            <Icon size={16} /> {title}
                        </span>
                        <span className="block mono text-[10px] text-[var(--text-muted)] mt-2 leading-relaxed">{description}</span>
                    </button>
                );
            })}
        </fieldset>
    );
}
