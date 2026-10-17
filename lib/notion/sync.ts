import { Client, isFullPage } from "@notionhq/client";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { getNotionApiKey, getNotionConfig, saveNotionConfig, type NotionSyncSummary } from "./config";
import { parseNotionPage } from "./properties";
import { notionPageToMarkdown } from "./markdown";
import { queryAllPages, resolveDataSourceId } from "./query-pages";
import { resolveExcerpt } from "@/lib/generate-excerpt";
import { resolveImageUrl } from "@/lib/media";
import type { PostType } from "@/lib/post-types";
import type { ParsedNotionPost } from "./properties";

// Pages without an explicit Type property: anything with machine metadata or
// CTF-ish tags/title is a writeup, everything else a blog article.
function inferType(parsed: ParsedNotionPost): PostType {
    if (parsed.platform || parsed.machineType || parsed.htbSeason || parsed.htbStatus) return "WRITEUP";
    const haystack = `${parsed.title} ${parsed.tags.join(" ")} ${parsed.category}`.toLowerCase();
    return /\b(htb|hackthebox|hack the box|thm|tryhackme|ctf|writeup|walkthrough|vulnhub|machine)\b/.test(haystack)
        ? "WRITEUP"
        : "ARTICLE";
}

// Notion's last_edited_time is rounded down to the minute, so allow a minute of slack.
function unchangedSince(editedAt: string | null, syncedAt: Date | null) {
    if (!editedAt || !syncedAt) return false;
    return new Date(editedAt).getTime() + 60_000 < new Date(syncedAt).getTime();
}

async function uniqueSlug(base: string, excludePostId?: string): Promise<string> {
    let slug = slugify(base);
    let counter = 1;
    while (true) {
        const existing = await prisma.post.findUnique({ where: { slug } });
        if (!existing || existing.id === excludePostId) return slug;
        slug = `${slugify(base)}-${counter}`;
        counter++;
    }
}

async function resolveAuthorId(fallbackEmail?: string | null): Promise<string> {
    const admin = await prisma.user.findFirst({
        where: { role: "ADMIN" },
        orderBy: { createdAt: "asc" },
    });
    if (admin) return admin.id;

    if (fallbackEmail) {
        const byEmail = await prisma.user.findUnique({ where: { email: fallbackEmail } });
        if (byEmail) return byEmail.id;
    }

    throw new Error("No admin user found to assign as post author.");
}

async function upsertCategory(name: string): Promise<string | null> {
    if (!name) return null;
    const cat = await prisma.category.upsert({
        where: { slug: slugify(name) },
        create: { name, slug: slugify(name) },
        update: {},
    });
    return cat.id;
}

async function syncTags(postId: string, tags: string[]) {
    await prisma.postTag.deleteMany({ where: { postId } });

    for (const tagName of tags) {
        const tSlug = slugify(tagName);
        const tag = await prisma.tag.upsert({
            where: { slug: tSlug },
            create: { name: tagName, slug: tSlug },
            update: {},
        });
        await prisma.postTag.create({
            data: { postId, tagId: tag.id },
        });
    }
}

export type SyncNotionOptions = {
    authorEmail?: string | null;
    // Re-import every page even if Notion says it hasn't changed.
    force?: boolean;
};

export async function syncPostsFromNotion(
    options: SyncNotionOptions = {}
): Promise<NotionSyncSummary> {
    const apiKey = getNotionApiKey();
    if (!apiKey) {
        throw new Error("NOTION_API_KEY is not set in environment variables.");
    }

    const config = await getNotionConfig();
    if (!config?.databaseId) {
        throw new Error(
            "Notion database ID is not configured. Set NOTION_DATABASE_ID or save it in Admin → Notion Sync."
        );
    }

    const notion = new Client({ auth: apiKey });
    const authorId = await resolveAuthorId(options.authorEmail);

    const summary: NotionSyncSummary = {
        created: 0,
        updated: 0,
        skipped: 0,
        unchanged: 0,
        imagesMirrored: 0,
        errors: [],
    };

    const dataSourceId = await resolveDataSourceId(notion, config.databaseId);
    const pages = await queryAllPages(notion, dataSourceId);

    for (const page of pages) {
        const parsed = parseNotionPage(page);
        if (!parsed) {
            summary.skipped++;
            continue;
        }

        try {
            const existing = await prisma.post.findUnique({
                where: { notionPageId: parsed.notionPageId },
            });

            if (existing && !options.force && unchangedSince(parsed.notionEditedAt, existing.notionSyncedAt)) {
                summary.unchanged = (summary.unchanged ?? 0) + 1;
                continue;
            }

            const resolveImage = async (url: string) => {
                const resolved = await resolveImageUrl(url, (msg) =>
                    summary.errors.push({ title: parsed.title, message: `Image not mirrored: ${msg}` }),
                );
                if (resolved !== url) summary.imagesMirrored = (summary.imagesMirrored ?? 0) + 1;
                return resolved;
            };

            const content = await notionPageToMarkdown(notion, page.id, { resolveImage });
            const coverImage = parsed.coverImage ? await resolveImage(parsed.coverImage) : null;
            const wordCount = content.split(/\s+/).filter(Boolean).length;
            const readTime = Math.max(1, Math.ceil(wordCount / 200));
            const categoryId = await upsertCategory(parsed.category);
            // An explicit Notion "Type" wins; otherwise keep whatever was chosen in the admin.
            const type = parsed.type ?? (existing?.type as PostType | undefined) ?? inferType(parsed);

            const slug =
                parsed.slug.trim() ||
                existing?.slug ||
                (await uniqueSlug(parsed.title, existing?.id));

            const data = {
                title: parsed.title,
                content,
                excerpt: resolveExcerpt(parsed.excerpt, content, {
                    title: parsed.title,
                    tags: parsed.tags,
                    htbSeason: parsed.htbSeason,
                    htbStatus:
                        parsed.htbStatus === "ACTIVE" || parsed.htbStatus === "RETIRED"
                            ? parsed.htbStatus
                            : null,
                    platform: parsed.platform,
                    machineType: parsed.machineType,
                    type,
                }),
                // Columns missing in Notion → keep the admin's choice (new posts: draft, public).
                status: parsed.status ?? (existing?.status as "DRAFT" | "PUBLISHED" | undefined) ?? "DRAFT",
                isLocked: parsed.isLocked ?? existing?.isLocked ?? false,
                coverImage,
                type,
                readTime,
                categoryId,
                platform: parsed.platform || null,
                machineType: parsed.machineType || null,
                htbSeason: parsed.htbSeason,
                // Machines never un-retire: once RETIRED (e.g. by the HTB retirement
                // job) a stale "Active?" tick in Notion must not re-lock the writeup.
                htbStatus:
                    existing?.htbStatus === "RETIRED"
                        ? "RETIRED"
                        : parsed.htbStatus === "ACTIVE" || parsed.htbStatus === "RETIRED"
                            ? parsed.htbStatus
                            : existing?.htbStatus ?? null,
                notionSyncedAt: new Date(),
                pipeline: (parsed.status ?? existing?.status) === "PUBLISHED" ? "PUBLISHED" : existing?.pipeline ?? "DRAFT",
            };

            if (existing) {
                await prisma.post.update({
                    where: { id: existing.id },
                    data: {
                        ...data,
                        slug: parsed.slug.trim() ? slugify(parsed.slug) : existing.slug,
                    },
                });
                await syncTags(existing.id, parsed.tags);
                summary.updated++;
            } else {
                const newSlug = await uniqueSlug(slug);
                const created = await prisma.post.create({
                    data: {
                        ...data,
                        slug: newSlug,
                        notionPageId: parsed.notionPageId,
                        authorId,
                    },
                });
                await syncTags(created.id, parsed.tags);
                summary.created++;
            }
        } catch (err) {
            summary.errors.push({
                title: parsed.title,
                message: err instanceof Error ? err.message : "Unknown sync error",
            });
        }
    }

    await saveNotionConfig({
        databaseId: config.databaseId,
        lastSyncedAt: new Date().toISOString(),
        lastResult: summary,
    });

    return summary;
}

export async function previewNotionDatabase() {
    const apiKey = getNotionApiKey();
    if (!apiKey) return { configured: false as const, reason: "Missing NOTION_API_KEY" };

    let config = await getNotionConfig();
    if (!config?.databaseId) {
        return { configured: false as const, reason: "Missing database ID" };
    }

    try {
        return await fetchNotionDatabasePreview(apiKey, config);
    } catch (error) {
        const envDb = process.env.NOTION_DATABASE_ID?.trim();
        if (
            envDb &&
            envDb.replace(/-/g, "").toLowerCase() !==
                config.databaseId.replace(/-/g, "").toLowerCase()
        ) {
            config = await saveNotionConfig({ databaseId: envDb });
            return await fetchNotionDatabasePreview(apiKey, config);
        }
        throw error;
    }
}

async function fetchNotionDatabasePreview(
    apiKey: string,
    config: NonNullable<Awaited<ReturnType<typeof getNotionConfig>>>
) {
    const notion = new Client({ auth: apiKey });
    const db = await notion.databases.retrieve({ database_id: config.databaseId });
    const dataSourceId = await resolveDataSourceId(notion, config.databaseId);
    const query = await notion.dataSources.query({
        data_source_id: dataSourceId,
        page_size: 5,
    });

    const titles = query.results
        .filter(isFullPage)
        .map((p) => parseNotionPage(p)?.title)
        .filter(Boolean);

    return {
        configured: true as const,
        databaseId: config.databaseId,
        dataSourceId,
        databaseTitle:
            "title" in db && db.title
                ? db.title.map((t) => t.plain_text).join("")
                : "Notion Database",
        lastSyncedAt: config.lastSyncedAt,
        lastResult: config.lastResult,
        previewTitles: titles,
        pageCount: query.results.length,
    };
}
