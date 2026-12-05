"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, List } from "lucide-react";

type Heading = { id: string; text: string; level: 2 | 3 };

const SKIP = /^table of contents$/i;

// Built from the rendered article so the ids always match rehype-slug's output.
export function TableOfContents({ targetId }: { targetId: string }) {
    const [headings, setHeadings] = useState<Heading[]>([]);
    const [active, setActive] = useState<string | null>(null);
    const detailsRef = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        const root = document.getElementById(targetId);
        if (!root) return;
        const nodes = Array.from(root.querySelectorAll<HTMLElement>("h2[id], h3[id]"));
        const found = nodes
            .map((el) => ({
                id: el.id,
                text: (el.textContent ?? "").replace(/^[\s#]+/, "").replace(/\s*#$/, "").trim(),
                level: (el.tagName === "H2" ? 2 : 3) as 2 | 3,
            }))
            .filter((h) => h.text && !SKIP.test(h.text));
        // Reading DOM headings after hydration is the purpose of this effect.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setHeadings(found);

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible[0]) setActive(visible[0].target.id);
            },
            { rootMargin: "-80px 0px -70% 0px" },
        );
        nodes.forEach((n) => observer.observe(n));
        return () => observer.disconnect();
    }, [targetId]);

    if (headings.length < 2) return null;

    const list = (
        <ul className="space-y-1 border-l border-[var(--border-subtle)]">
            {headings.map((h) => (
                <li key={h.id}>
                    <a
                        href={`#${h.id}`}
                        onClick={() => detailsRef.current?.removeAttribute("open")}
                        className={`block text-[13px] leading-snug py-1.5 -ml-px border-l-2 transition-colors ${h.level === 3 ? "pl-6" : "pl-3"} ${active === h.id
                            ? "border-[var(--cyan)] text-[var(--cyan)]"
                            : "border-transparent text-[var(--text-dim)] hover:text-[var(--text)]"
                            }`}
                    >
                        {h.text}
                    </a>
                </li>
            ))}
        </ul>
    );

    return (
        <>
            {/* Mobile / tablet: collapsible block above the article */}
            <details ref={detailsRef} className="lg:hidden mb-10 glass rounded-lg p-4 border border-[var(--border-cyan)]">
                <summary className="mono text-[11px] uppercase tracking-widest text-[var(--cyan)] font-bold cursor-pointer flex items-center gap-2">
                    <List size={14} /> Contents
                </summary>
                <div className="mt-4">{list}</div>
            </details>

            {/* Desktop: sticky sidebar */}
            <nav aria-label="Table of contents" className="hidden lg:block sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto pr-2">
                <p className="mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-dim)] font-bold mb-3 flex items-center gap-2">
                    <List size={12} /> On this page
                </p>
                {list}
                <button
                    type="button"
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    className="mt-6 flex items-center gap-1.5 text-[12px] text-[var(--text-dim)] hover:text-[var(--cyan)] transition-colors"
                >
                    <ArrowUp size={12} /> Back to top
                </button>
            </nav>
        </>
    );
}
