/* eslint-disable @typescript-eslint/no-explicit-any */
import { CodeBlock } from "./code-block";
import { Callout } from "./callout";

// Hovering a heading shows a "#" link to it, so a section can be shared directly.
function Anchor({ id }: { id?: string }) {
    if (!id) return null;
    return (
        <a href={`#${id}`} aria-label="Link to this section" className="heading-anchor ml-2 text-[var(--text-dim)] no-underline! border-0! opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[var(--cyan)] transition-opacity">#</a>
    );
}

export const mdxComponents = {
    h1: (props: any) => <h2 {...props} className="group text-2xl md:text-[1.7rem] font-bold mono text-[var(--text)] mt-16 mb-6 tracking-tight scroll-mt-24">{props.children}<Anchor id={props.id} /></h2>,
    h2: (props: any) => (
        <h2 {...props} className="group text-2xl md:text-[1.7rem] font-bold mono text-[var(--text)] mt-14 mb-6 tracking-tight leading-snug pt-10 border-t border-[var(--border-subtle)] scroll-mt-24">
            <span className="text-[var(--cyan)] mr-3" aria-hidden>##</span>{props.children}<Anchor id={props.id} />
        </h2>
    ),
    h3: (props: any) => <h3 {...props} className="group text-lg md:text-xl font-bold mono text-[var(--text)] mt-12 mb-4 leading-snug scroll-mt-24">{props.children}<Anchor id={props.id} /></h3>,
    h4: (props: any) => <h4 {...props} className="group text-base font-bold mono text-[var(--text-muted)] mt-8 mb-3 scroll-mt-24">{props.children}<Anchor id={props.id} /></h4>,
    hr: () => <hr className="my-12 border-[var(--border-subtle)]" />,
    table: (props: any) => (
        <div className="my-8 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[rgba(255,255,255,0.015)]">
            <table {...props} className="w-full text-[0.9rem] my-0!" />
        </div>
    ),
    thead: (props: any) => <thead {...props} className="bg-[rgba(255,255,255,0.03)] border-b border-[var(--border-subtle)]" />,
    th: (props: any) => <th {...props} className="text-left px-4 py-3 font-semibold uppercase tracking-wider text-[var(--text-dim)] text-[11px] mono" />,
    td: (props: any) => <td {...props} className="px-4 py-2.5 border-b border-[var(--border-subtle)] text-[var(--text-muted)] align-top" />,
    a: (props: any) => <a {...props} className="text-[var(--cyan)] hover:text-[var(--text)] underline decoration-[rgba(0,245,255,0.3)] hover:decoration-[var(--cyan)] transition-colors underline-offset-4" />,
    blockquote: ({ "data-callout": callout, "data-callout-title": title, ...props }: any) =>
        callout ? (
            <Callout type={callout} title={title}>{props.children}</Callout>
        ) : (
            <blockquote {...props} className="my-8 bg-[rgba(0,245,255,0.02)] border-l-4 border-[var(--cyan-glow)] px-6 py-4 rounded-r-lg text-[var(--text-muted)]" />
        ),
    pre: (props: any) => <CodeBlock {...props} />,
};
