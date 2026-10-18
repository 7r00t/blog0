import { prisma } from "@/lib/prisma";
import { postDescription, publicTags } from "@/lib/box-intel";
import { isEffectivelyLocked } from "@/lib/post-types";
import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "@/lib/site";

// Read per request (cheap SQLite query) — no DB is available at Docker build time.
export const dynamic = "force-dynamic";

function xml(value: string) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

export async function GET() {
    const posts = await prisma.post.findMany({
        where: { status: "PUBLISHED" },
        select: {
            slug: true, title: true, excerpt: true, content: true, createdAt: true, type: true, isLocked: true, htbStatus: true,
            tags: { select: { tag: { select: { name: true } } } },
        },
    });
    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Only titles and public summaries go in the feed — never full (possibly locked) content.
    const items = posts
        .map((raw) => {
            const p = { ...raw, isLocked: isEffectivelyLocked(raw) };
            const url = absoluteUrl(`/blog/${p.slug}`);
            const categories = [p.type === "ARTICLE" ? "Article" : "Writeup", ...publicTags(p.tags, p.isLocked).map((t) => t.tag.name)]
                .map((name) => `      <category>${xml(name)}</category>`)
                .join("\n");
            return `    <item>
      <title>${xml(p.title.trim())}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(p.createdAt).toUTCString()}</pubDate>
      <description>${xml(postDescription(p))}</description>
${categories}
    </item>`;
        })
        .join("\n");

    const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(SITE_NAME)} — Security Writeups</title>
    <link>${absoluteUrl("/")}</link>
    <description>${xml(SITE_DESCRIPTION)}</description>
    <language>en</language>
    <atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>`;

    return new Response(body, {
        headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
    });
}
