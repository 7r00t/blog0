"use client";

import { useRef, useState, type ComponentProps } from "react";
import { Check, Copy } from "lucide-react";

type Props = ComponentProps<"pre"> & { "data-language"?: string };

export function CodeBlock({ children, className, style, "data-language": language, ...rest }: Props) {
    const preRef = useRef<HTMLPreElement>(null);
    const [copied, setCopied] = useState(false);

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

    return (
        <div className="code-block relative my-8 group not-prose">
            <div className="flex items-center justify-between px-4 py-2 rounded-t-xl border border-b-0 border-[var(--border)] bg-[#0b0f14]">
                <span className="mono text-[10px] uppercase tracking-widest text-[var(--green)] font-bold">
                    {language ?? "text"}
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
            <pre
                ref={preRef}
                {...rest}
                style={style}
                className={`${className ?? ""} m-0! p-5 rounded-t-none! rounded-b-xl bg-[#05070a]! border border-[var(--border)] overflow-x-auto text-[13px] leading-relaxed`}
            >
                {children}
            </pre>
        </div>
    );
}
