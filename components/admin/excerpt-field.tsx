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
        <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="post-excerpt" className="text-sm font-medium">
                    Excerpt
                </label>
                <button
                    type="button"
                    onClick={regenerate}
                    className="flex items-center gap-1.5 h-7 px-2.5 rounded-md border border-[var(--border)] text-xs text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-white/[0.04] transition-colors"
                >
                    <Sparkles size={12} /> Regenerate
                </button>
            </div>
            <textarea
                id="post-excerpt"
                name="excerpt"
                value={value}
                rows={3}
                onChange={(e) => {
                    setManual(true);
                    onChange(e.target.value);
                }}
                placeholder="A short summary for cards, search results and link previews."
                className="w-full px-3 py-2.5 bg-[var(--surface)] border border-[var(--border)] rounded-md text-sm text-[var(--text)] placeholder:text-[var(--text-dim)] focus:outline-none focus:border-white/25 transition-colors resize-y min-h-[72px] leading-relaxed"
            />
            <p className="text-xs text-[var(--text-dim)] mt-1.5">
                {manual
                    ? "Custom summary. Regenerate rebuilds it from the title, tags, nmap output and CVEs."
                    : "Filled in automatically from the title, tags, ports and CVEs. Edit it to write your own."}
            </p>
        </div>
    );
}
