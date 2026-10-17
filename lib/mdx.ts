import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { createHighlighter, createJavaScriptRegexEngine, type Highlighter } from "shiki";

/* ------------------------------------------------------------------ */
/* Source preparation                                                  */
/* ------------------------------------------------------------------ */

// Writeups are stored as markdown but rendered through MDX, which treats `{`, `}`
// and stray `<` as JSX. Escape those in prose only — code must stay verbatim,
// otherwise readers copy `&#123;` instead of `{`.
// Real HTML that writeups legitimately use. Anything else in angle brackets —
// `<MasterKey>`, `<ip>`, `<user>` placeholders — is shown as text, not parsed as JSX.
const HTML_TAGS = [
    "a", "abbr", "b", "blockquote", "br", "center", "code", "dd", "del", "details", "div", "dl", "dt",
    "em", "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "i", "img", "ins", "kbd",
    "li", "mark", "ol", "p", "pre", "s", "small", "span", "strong", "sub", "summary", "sup", "table",
    "tbody", "td", "th", "thead", "tr", "u", "ul",
];
const NON_HTML_LT = new RegExp(`<(?!/?(?:${HTML_TAGS.join("|")})(?=[\\s/>]))`, "g");

function escapeProse(text: string) {
    return text
        .replace(NON_HTML_LT, "&lt;")
        .replace(/\{/g, "&#123;")
        .replace(/\}/g, "&#125;");
}

// Lines starting with `import`/`export` are parsed by MDX as JavaScript modules
// (e.g. a bare `export KRB5CCNAME=…` line). Encode the first letter to keep it prose.
function neutralizeEsm(line: string) {
    return line.replace(/^(\s*)(i)(mport\s)|^(\s*)(e)(xport\s)/, (_m, s1, i, rest1, s2, e, rest2) =>
        i ? `${s1}&#105;${rest1}` : `${s2}&#101;${rest2}`,
    );
}

// Last-resort mode: treat every `<` as text (used if a post still fails to compile).
export function prepareMdxStrict(source: string) {
    return prepareMdx(source).replace(/<(?!\/?(details|summary|br|hr)\b)/g, "&lt;");
}

function escapeLine(line: string) {
    // Leave inline `code` spans untouched.
    return line
        .split(/(`+[^`]*`+)/g)
        .map((part, i) => (i % 2 === 1 ? part : escapeProse(part)))
        .join("");
}

export function prepareMdx(source: string) {
    const cleaned = source
        .replace(/\{\{<.*?>\}\}/g, "") // Hugo shortcodes
        .replace(/<!--[\s\S]*?-->/g, "") // HTML comments are invalid MDX
        .replace(/<br\s*>/gi, "<br />")
        .replace(/<hr\s*>/gi, "<hr />");

    let fence: string | null = null;
    return cleaned
        .split("\n")
        .map((line) => {
            const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
            if (fence) {
                if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
                return line;
            }
            if (marker) {
                fence = marker;
                return line;
            }
            return neutralizeEsm(escapeLine(line));
        })
        .join("\n");
}

/* ------------------------------------------------------------------ */
/* remark: GitHub-style callouts  > [!TIP] Optional title              */
/* ------------------------------------------------------------------ */

type MdNode = {
    type: string;
    value?: string;
    children?: MdNode[];
    data?: { hProperties?: Record<string, unknown> };
};

const CALLOUT_RE = /^\[!(NOTE|TIP|INFO|IMPORTANT|WARNING|CAUTION|DANGER|FLAG)\][+-]?[ \t]*([^\n]*)\n?/i;

function convertCallout(node: MdNode) {
    const para = node.children?.[0];
    if (para?.type !== "paragraph" || !para.children) return;

    // micromark may split "[!TIP]" across several text nodes, so join the leading run.
    const leading: MdNode[] = [];
    for (const child of para.children) {
        if (child.type !== "text") break;
        leading.push(child);
    }
    const joined = leading.map((t) => t.value ?? "").join("");
    const match = joined.match(CALLOUT_RE);
    if (!match) return;

    let toRemove = match[0].length;
    for (const textNode of leading) {
        const value = textNode.value ?? "";
        const cut = Math.min(toRemove, value.length);
        textNode.value = value.slice(cut);
        toRemove -= cut;
        if (toRemove === 0) break;
    }
    para.children = para.children.filter((c) => c.type !== "text" || c.value);
    if (para.children.length === 0) node.children!.shift();

    node.data = {
        ...node.data,
        hProperties: { dataCallout: match[1].toLowerCase(), dataCalloutTitle: match[2].trim() || undefined },
    };
}

function walk(node: MdNode, fn: (n: MdNode) => void) {
    fn(node);
    node.children?.forEach((c) => walk(c, fn));
}

export function remarkCallouts() {
    return (tree: MdNode) => walk(tree, (n) => n.type === "blockquote" && convertCallout(n));
}

/* ------------------------------------------------------------------ */
/* rehype: syntax highlighting with shiki                              */
/* ------------------------------------------------------------------ */

type HastNode = {
    type: string;
    tagName?: string;
    value?: string;
    properties?: Record<string, unknown>;
    children?: HastNode[];
};

const LANGS = [
    "bash", "powershell", "bat", "python", "javascript", "typescript", "jsx", "tsx", "json",
    "yaml", "toml", "ini", "sql", "php", "java", "c", "cpp", "csharp", "go", "rust", "ruby",
    "perl", "xml", "html", "css", "markdown", "dockerfile", "diff", "nginx", "http", "lua",
] as const;

const ALIASES: Record<string, string> = {
    sh: "bash", shell: "bash", zsh: "bash", console: "bash", shellscript: "bash",
    ps1: "powershell", ps: "powershell", cmd: "bat", py: "python", js: "javascript",
    ts: "typescript", yml: "yaml", md: "markdown", cs: "csharp", rb: "ruby", docker: "dockerfile",
};

const THEME = "github-dark-default";

let highlighterPromise: Promise<Highlighter> | null = null;
function getHighlighter() {
    highlighterPromise ??= createHighlighter({
        themes: [THEME],
        langs: [...LANGS],
        engine: createJavaScriptRegexEngine({ forgiving: true }),
    });
    return highlighterPromise;
}

function textOf(node: HastNode): string {
    if (node.type === "text") return node.value ?? "";
    return (node.children ?? []).map(textOf).join("");
}

function resolveLang(className: unknown) {
    const classes = Array.isArray(className) ? className : [];
    const raw = classes.map(String).find((c) => c.startsWith("language-"))?.slice(9).toLowerCase() ?? "";
    const lang = ALIASES[raw] ?? raw;
    return {
        label: raw && raw !== "plain" && raw !== "text" && raw !== "txt" ? raw : "text",
        lang: (LANGS as readonly string[]).includes(lang) ? lang : "text",
    };
}

export function rehypeShiki() {
    return async (tree: HastNode) => {
        const highlighter = await getHighlighter();
        const visit = (node: HastNode) => {
            node.children?.forEach((child, i) => {
                const code = child.tagName === "pre" ? child.children?.find((c) => c.tagName === "code") : undefined;
                if (!code) return visit(child);
                const { lang, label } = resolveLang(code.properties?.className);
                const source = textOf(code).replace(/\n$/, "");
                const root = highlighter.codeToHast(source, { lang, theme: THEME }) as unknown as HastNode;
                const pre = root.children?.find((c) => c.tagName === "pre");
                if (!pre) return;
                pre.properties = { ...pre.properties, dataLanguage: label, tabIndex: undefined };
                node.children![i] = pre;
            });
        };
        visit(tree);
    };
}

export const mdxOptions = {
    mdxOptions: {
        remarkPlugins: [remarkGfm, remarkCallouts],
        rehypePlugins: [rehypeSlug, rehypeShiki],
    },
};
