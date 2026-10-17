import { compileMDX } from "next-mdx-remote/rsc";
import { mdxComponents } from "./mdx-components";
import { mdxOptions, prepareMdx, prepareMdxStrict } from "@/lib/mdx";

// Renders post markdown without ever taking the page down: if the content
// doesn't compile as MDX, retry with every `<` escaped, then fall back to plain text.
export async function SafeMdx({ source, plugins = true }: { source: string; plugins?: boolean }) {
    const options = plugins ? mdxOptions : undefined;
    try {
        const { content } = await compileMDX({ source: prepareMdx(source), options, components: mdxComponents });
        return content;
    } catch (err) {
        console.error("[mdx] compile failed, retrying in strict mode:", err instanceof Error ? err.message : err);
    }
    try {
        const { content } = await compileMDX({ source: prepareMdxStrict(source), options, components: mdxComponents });
        return content;
    } catch (err) {
        console.error("[mdx] strict compile failed, rendering as plain text:", err instanceof Error ? err.message : err);
    }
    return <pre className="whitespace-pre-wrap mono text-sm text-[var(--text-muted)]">{source}</pre>;
}
