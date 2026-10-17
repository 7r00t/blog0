/* eslint-disable @typescript-eslint/no-explicit-any */
import { CodeBlock } from "./code-block";
import { Callout } from "./callout";

export const mdxComponents = {
    h1: (props: any) => <h1 {...props} className="text-4xl font-black mono text-[var(--green)] mb-12 uppercase tracking-tighter glow-text scroll-mt-24" />,
    h2: (props: any) => <h2 {...props} className="text-2xl font-bold mono text-[var(--cyan)] mt-16 mb-6 uppercase tracking-tight border-b border-[var(--border-cyan)] pb-2 flex items-center gap-3 scroll-mt-24"><span className="w-1.5 h-1.5 bg-[var(--cyan)] shrink-0" /> {props.children}</h2>,
    h3: (props: any) => <h3 {...props} className="text-lg font-bold mono text-[var(--text)] mt-10 mb-4 flex items-center gap-2 scroll-mt-24"><span className="text-[var(--green)]">#</span> {props.children}</h3>,
    table: (props: any) => (
        <div className="my-8 overflow-x-auto glass rounded-xl border-[rgba(255,255,255,0.05)] shadow-2xl backdrop-blur-3xl">
            <table {...props} className="w-full text-sm mono" />
        </div>
    ),
    thead: (props: any) => <thead {...props} className="bg-[rgba(0,255,65,0.05)] border-b border-[var(--border)]" />,
    th: (props: any) => <th {...props} className="text-left p-4 font-black uppercase tracking-widest text-[var(--green)] text-[10px]" />,
    td: (props: any) => <td {...props} className="p-4 border-b border-[var(--border-subtle)] text-[var(--text-muted)]" />,
    a: (props: any) => <a {...props} className="text-[var(--cyan)] hover:text-[var(--text)] underline decoration-[rgba(0,245,255,0.3)] hover:decoration-[var(--cyan)] transition-all underline-offset-4" />,
    blockquote: ({ "data-callout": callout, "data-callout-title": title, ...props }: any) =>
        callout ? (
            <Callout type={callout} title={title}>{props.children}</Callout>
        ) : (
            <blockquote {...props} className="my-8 bg-[rgba(0,245,255,0.02)] border-l-4 border-[var(--cyan-glow)] p-6 rounded-r-lg italic text-[var(--text-muted)]" />
        ),
    pre: (props: any) => <CodeBlock {...props} />,
};
