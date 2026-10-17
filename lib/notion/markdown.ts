import { Client } from "@notionhq/client";
import type { BlockObjectResponse, RichTextItemResponse } from "@notionhq/client/build/src/api-endpoints";

export type MarkdownOptions = {
    // Rewrites image URLs (e.g. mirrors Notion's expiring S3 links locally).
    resolveImage?: (url: string) => Promise<string>;
};

function richTextToMd(items: RichTextItemResponse[]): string {
    return items
        .map((item) => {
            let text = item.plain_text;
            if (!text) return "";
            const { bold, italic, strikethrough, code } = item.annotations;
            if (code) text = text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``;
            // Keep surrounding whitespace outside the markers, or markdown won't parse them.
            const [, lead, core, trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
            let wrapped = core;
            if (core) {
                if (bold) wrapped = `**${wrapped}**`;
                if (italic) wrapped = `*${wrapped}*`;
                if (strikethrough) wrapped = `~~${wrapped}~~`;
                if (item.href) wrapped = `[${wrapped}](${item.href})`;
            }
            return `${lead}${wrapped}${trail}`;
        })
        .join("");
}

// Notion language names → fence names shiki understands.
const CODE_LANGS: Record<string, string> = {
    "plain text": "text",
    "c++": "cpp",
    "c#": "csharp",
    "f#": "fsharp",
    shell: "bash",
    "objective-c": "objc",
    "vb.net": "vb",
    "visual basic": "vb",
    "java/c/c++/c#": "java",
    markup: "html",
};

const CALLOUT_BY_EMOJI: [RegExp, string][] = [
    [/⚠|🚧|☢/u, "WARNING"],
    [/🚨|❌|⛔|🛑|💀|☠/u, "DANGER"],
    [/💡|✨|🧠/u, "TIP"],
    [/🚩|🏁/u, "FLAG"],
    [/❗|‼|📌|⭐/u, "IMPORTANT"],
];

function quoteLines(md: string) {
    return md
        .split("\n")
        .map((l) => (l ? `> ${l}` : ">"))
        .join("\n");
}

async function fetchChildren(notion: Client, blockId: string): Promise<BlockObjectResponse[]> {
    const blocks: BlockObjectResponse[] = [];
    let cursor: string | undefined;

    do {
        const res = await notion.blocks.children.list({
            block_id: blockId,
            start_cursor: cursor,
            page_size: 100,
        });
        for (const block of res.results) {
            if ("type" in block) blocks.push(block as BlockObjectResponse);
        }
        cursor = res.has_more ? res.next_cursor ?? undefined : undefined;
    } while (cursor);

    return blocks;
}

async function blockToMd(notion: Client, block: BlockObjectResponse, opts: MarkdownOptions, depth = 0): Promise<string> {
    const indent = "  ".repeat(depth);
    const type = block.type;

    const renderChildren = async (childDepth = depth + 1) => {
        if (!("has_children" in block) || !block.has_children) return "";
        const children = await fetchChildren(notion, block.id);
        const parts: string[] = [];
        for (const child of children) {
            parts.push(await blockToMd(notion, child, opts, childDepth));
        }
        return parts.filter(Boolean).join("\n");
    };

    const image = async (url: string) => (opts.resolveImage ? opts.resolveImage(url) : url);

    switch (type) {
        case "paragraph": {
            const text = richTextToMd(block.paragraph.rich_text);
            const children = await renderChildren();
            if (!text && !children) return "";
            return `${text}\n${children}`.trim() + "\n";
        }
        case "heading_1":
        case "heading_2":
        case "heading_3": {
            const level = Number(type.slice(-1));
            const data = type === "heading_1" ? block.heading_1 : type === "heading_2" ? block.heading_2 : block.heading_3;
            // Toggleable headings keep their content as children.
            const children = await renderChildren(depth);
            return `${"#".repeat(level)} ${richTextToMd(data.rich_text)}\n${children ? `\n${children}\n` : ""}`;
        }
        case "bulleted_list_item": {
            const text = richTextToMd(block.bulleted_list_item.rich_text);
            const children = await renderChildren();
            return `${indent}- ${text}${children ? `\n${children}` : ""}`;
        }
        case "numbered_list_item": {
            const text = richTextToMd(block.numbered_list_item.rich_text);
            const children = await renderChildren();
            return `${indent}1. ${text}${children ? `\n${children}` : ""}`;
        }
        case "to_do": {
            const checked = block.to_do.checked ? "x" : " ";
            return `${indent}- [${checked}] ${richTextToMd(block.to_do.rich_text)}`;
        }
        case "quote": {
            const text = richTextToMd(block.quote.rich_text);
            const children = await renderChildren(0);
            return quoteLines([text, children].filter(Boolean).join("\n\n")) + "\n";
        }
        case "callout": {
            const emoji = block.callout.icon?.type === "emoji" ? block.callout.icon.emoji : "";
            const kind = CALLOUT_BY_EMOJI.find(([re]) => re.test(emoji))?.[1] ?? "NOTE";
            const text = richTextToMd(block.callout.rich_text);
            const children = await renderChildren(0);
            return quoteLines([`[!${kind}]`, text, children].filter(Boolean).join("\n")) + "\n";
        }
        case "code": {
            const raw = (block.code.language || "").toLowerCase();
            const lang = CODE_LANGS[raw] ?? raw.replace(/\s+/g, "");
            // Code is verbatim — use plain text, not markdown-annotated text.
            const code = block.code.rich_text.map((t) => t.plain_text).join("");
            const fence = code.includes("```") ? "````" : "```";
            return `${fence}${lang}\n${code}\n${fence}\n`;
        }
        case "divider":
            return "---\n";
        case "image": {
            const src = block.image.type === "external" ? block.image.external.url : block.image.file.url;
            const caption = richTextToMd(block.image.caption).replace(/[[\]]/g, "");
            return `![${caption}](${await image(src)})\n`;
        }
        case "table": {
            const rows = await fetchChildren(notion, block.id);
            const cells = rows
                .filter((r) => r.type === "table_row")
                .map((r) => (r.type === "table_row" ? r.table_row.cells.map((c) => richTextToMd(c).replace(/\|/g, "\\|").replace(/\n/g, "<br />")) : []));
            if (cells.length === 0) return "";
            const width = block.table.table_width;
            const pad = (row: string[]) => `| ${Array.from({ length: width }, (_, i) => row[i] ?? "").join(" | ")} |`;
            // Markdown tables require a header row; reuse the first row even if Notion didn't mark one.
            const [head, ...body] = cells;
            return [pad(head), `| ${Array(width).fill("---").join(" | ")} |`, ...body.map(pad)].join("\n") + "\n";
        }
        case "toggle": {
            const summary = richTextToMd(block.toggle.rich_text);
            const children = await renderChildren(0);
            return `<details>\n<summary>${summary}</summary>\n\n${children}\n\n</details>\n`;
        }
        case "equation":
            return `\`${block.equation.expression}\`\n`;
        case "bookmark":
            return `[${block.bookmark.url}](${block.bookmark.url})\n`;
        case "embed":
        case "video":
        case "file":
        case "pdf": {
            const url =
                type === "embed"
                    ? block.embed.url
                    : type === "video"
                      ? block.video.type === "external" ? block.video.external.url : block.video.file.url
                      : type === "pdf"
                        ? block.pdf.type === "external" ? block.pdf.external.url : block.pdf.file.url
                        : block.file.type === "external" ? block.file.external.url : block.file.file.url;
            return `[${url}](${url})\n`;
        }
        case "child_page":
        case "child_database":
        case "table_of_contents":
        case "breadcrumb":
            // Navigation-only blocks; the site renders its own TOC.
            return "";
        default:
            return renderChildren(depth);
    }
}

export async function notionPageToMarkdown(
    notion: Client,
    pageId: string,
    opts: MarkdownOptions = {},
): Promise<string> {
    const blocks = await fetchChildren(notion, pageId);
    const parts: string[] = [];

    for (let i = 0; i < blocks.length; i++) {
        const md = await blockToMd(notion, blocks[i], opts);
        if (!md) continue;
        // Consecutive list items must stay together; everything else gets a blank line.
        const isList = /list_item|to_do/.test(blocks[i].type);
        const prevIsList = i > 0 && /list_item|to_do/.test(blocks[i - 1].type);
        parts.push(isList && prevIsList ? `\n${md}` : `\n\n${md}`);
    }

    return parts.join("").replace(/\n{3,}/g, "\n\n").trim() || "_No content synced from Notion._";
}
