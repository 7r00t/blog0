"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";

type Props = ComponentProps<"pre"> & { "data-language"?: string };

// Blocks longer than this start folded, so long tool output doesn't bury the text.
const FOLD_AFTER = 24;

export function CodeBlock({ children, className, style, "data-language": language, ...rest }: Props) {
    const preRef = useRef<HTMLPreElement>(null);
    const wrapRef = useRef<HTMLDivElement>(null);
    const [copied, setCopied] = useState(false);
    const [lines, setLines] = useState(0);
    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        const text = preRef.current?.innerText ?? "";
        // Counting the rendered lines needs the DOM.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLines(text.replace(/\n$/, "").split("\n").length);
    }, []);

    const foldable = lines > FOLD_AFTER;
    const folded = foldable && !expanded;

    async function copy() {
        const text = preRef.current?.innerText ?? "";
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    }

    function toggle() {
        // When folding again, keep the block in view instead of leaving the reader far below it.
        if (expanded) wrapRef.current?.scrollIntoView({ block: "nearest" });
        setExpanded(!expanded);
    }

    const label = !language || language === "text" || language === "plaintext" ? "output" : language;

    return (
        <div ref={wrapRef} className="code-block relative my-7 group not-prose scroll-mt-24">
            <div className="flex items-center justify-between px-4 py-1.5 rounded-t-xl border border-b-0 border-[var(--border-subtle)] bg-[#0b0f14]">
                <span className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] font-bold">
                    {label}
                    {foldable && <span className="ml-2 normal-case tracking-normal font-normal">· {lines} lines</span>}
                </span>
                <button
                    type="button"
                    onClick={copy}
                    aria-label={copied ? "Copied" : "Copy code"}
                    className="mono text-[10px] uppercase tracking-widest flex items-center gap-1.5 px-2 py-1 rounded border border-transparent text-[#8b949e] hover:text-[var(--cyan)] hover:border-[var(--border-cyan)] transition-colors"
                >
                    {copied ? <Check size={12} className="text-[var(--green)]" /> : <Copy size={12} />}
                    {copied ? "Copied" : "Copy"}
                </button>
            </div>
            <div className="relative">
                <pre
                    ref={preRef}
                    {...rest}
                    style={style}
                    className={`${className ?? ""} m-0! px-5 py-4 rounded-t-none! ${foldable ? "rounded-b-none!" : "rounded-b-xl"} bg-[#05070a]! border border-[var(--border-subtle)] overflow-x-auto text-[13px] leading-relaxed ${folded ? "max-h-[22rem] overflow-y-hidden" : ""}`}
                >
                    {children}
                </pre>
                {folded && <div className="pointer-events-none absolute inset-x-px bottom-0 h-20 bg-gradient-to-t from-[#05070a] to-transparent" aria-hidden />}
            </div>
            {foldable && (
                <button
                    type="button"
                    onClick={toggle}
                    aria-expanded={expanded}
                    className="w-full mono text-[11px] flex items-center justify-center gap-1.5 py-2 rounded-b-xl border border-t-0 border-[var(--border-subtle)] bg-[#0b0f14] text-[var(--text-muted)] hover:text-[var(--cyan)] transition-colors"
                >
                    {expanded ? <><ChevronUp size={13} /> Show less</> : <><ChevronDown size={13} /> Show all {lines} lines</>}
                </button>
            )}
        </div>
    );
}
