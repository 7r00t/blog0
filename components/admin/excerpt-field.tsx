"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import {
    generateExcerptFromContent,
    type ExcerptContext,
} from "@/lib/generate-excerpt";

type ExcerptFieldProps = {
    content: string;
    title: string;
    value: string;
    onChange: (value: string) => void;
    tags?: string;
    htbSeason?: string;
    htbStatus?: string;
    platform?: string;
    machineType?: string;
    postType?: string;
    initialManual?: boolean;
};

export function ExcerptField({
    content,
    title,
    value,
    onChange,
    tags = "",
    htbSeason,
    htbStatus,
    platform,
    machineType,
    postType,
    initialManual = false,
}: ExcerptFieldProps) {
    const [manual, setManual] = useState(initialManual && !!value.trim());
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const context = useMemo<ExcerptContext>(
        () => ({
            title,
            tags: tags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean),
            htbSeason: htbSeason ? parseInt(htbSeason, 10) : null,
            htbStatus: htbStatus || null,
            platform: platform || null,
            machineType: machineType || null,
            type: postType || null,
        }),
        [title, tags, htbSeason, htbStatus, platform, machineType, postType]
    );

    useEffect(() => {
        if (manual) return;
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            const generated = generateExcerptFromContent(content, context);
            if (generated) onChange(generated);
        }, 500);
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [content, context, manual, onChange]);

    function regenerate() {
        const generated = generateExcerptFromContent(content, context);
        if (generated) {
            setManual(false);
            onChange(generated);
        }
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <label className="mono text-xs text-[var(--text-muted)] uppercase font-bold">
                    Excerpt / Description
                </label>
                <button
                    type="button"
                    onClick={regenerate}
                    className="mono text-[10px] flex items-center gap-1 px-2 py-1 rounded border border-[var(--cyan)]/40 text-[var(--cyan)] hover:bg-[rgba(0,245,255,0.08)] transition-colors"
                >
                    <Sparkles size={11} /> Regenerate
                </button>
            </div>
            <textarea
                name="excerpt"
                value={value}
                rows={3}
                onChange={(e) => {
                    setManual(true);
                    onChange(e.target.value);
                }}
                placeholder="Tactical summary: machine, ports, CVEs, attack path…"
                className="w-full px-4 py-3 bg-[rgba(0,0,0,0.2)] border border-[var(--border)] rounded mono text-sm text-white focus:outline-none focus:border-[var(--green)] transition-colors resize-y min-h-[72px]"
            />
            <p className="mono text-[10px] text-[var(--text-dim)]">
                {manual
                    ? "Custom summary — Regenerate rebuilds from title, tags, nmap, and CVEs in content."
                    : "Auto-builds HTB-style summary (ports, CVEs, techniques) from your writeup metadata."}
            </p>
        </div>
    );
}
