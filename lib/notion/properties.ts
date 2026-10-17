import type { PageObjectResponse } from "@notionhq/client/build/src/api-endpoints";
import { toPostType, type PostType } from "@/lib/post-types";

type PropValue = PageObjectResponse["properties"][string];

function findProperty(
    properties: PageObjectResponse["properties"],
    names: string[]
): PropValue | undefined {
    for (const name of names) {
        if (properties[name]) return properties[name];
    }
    const lower = names.map((n) => n.toLowerCase());
    for (const [key, value] of Object.entries(properties)) {
        if (lower.includes(key.toLowerCase())) return value;
    }
    return undefined;
}

function richText(prop: PropValue | undefined): string {
    if (!prop || prop.type !== "rich_text") return "";
    return prop.rich_text.map((t) => t.plain_text).join("").trim();
}

function titleText(prop: PropValue | undefined): string {
    if (!prop || prop.type !== "title") return "";
    return prop.title.map((t) => t.plain_text).join("").trim();
}

// Option names often carry emoji ("✅ Published", "🟢 Easy") — compare on the words only.
function cleanOption(name: string): string {
    return name.replace(/[^\p{L}\p{N}\s|&-]/gu, "").replace(/\s+/g, " ").trim();
}

// Works for both "select" and Notion's newer "status" property type.
function selectValue(prop: PropValue | undefined): string {
    if (!prop) return "";
    if (prop.type === "select") return prop.select ? cleanOption(prop.select.name) : "";
    if (prop.type === "status") return prop.status ? cleanOption(prop.status.name) : "";
    return "";
}

// null = the database has no such column, so the sync must not touch that field.
function optionalCheckbox(prop: PropValue | undefined): boolean | null {
    if (!prop || prop.type !== "checkbox") return null;
    return prop.checkbox;
}

function seasonValue(prop: PropValue | undefined): number | null {
    if (!prop) return null;
    if (prop.type === "number") return prop.number;
    const match = selectValue(prop).match(/\d+/);
    return match ? Number(match[0]) : null;
}

function multiSelect(prop: PropValue | undefined): string[] {
    if (!prop || prop.type !== "multi_select") return [];
    return prop.multi_select.map((o) => o.name.trim()).filter(Boolean);
}

function urlValue(prop: PropValue | undefined): string {
    if (!prop) return "";
    if (prop.type === "url" && prop.url) return prop.url.trim();
    if (prop.type === "files" && prop.files.length > 0) {
        const file = prop.files[0];
        if (file.type === "external") return file.external.url;
        if (file.type === "file") return file.file.url;
    }
    return "";
}

export type ParsedNotionPost = {
    notionPageId: string;
    title: string;
    slug: string;
    excerpt: string;
    // null when Notion has no status/lock column — keep whatever is set in the admin.
    status: "DRAFT" | "PUBLISHED" | null;
    isLocked: boolean | null;
    coverImage: string;
    category: string;
    tags: string[];
    platform: string;
    machineType: string;
    htbSeason: number | null;
    htbStatus: string;
    // Explicit "Type" property in Notion (Writeup / Article), or null when absent.
    type: PostType | null;
    notionEditedAt: string | null;
};

export function parseNotionPage(page: PageObjectResponse): ParsedNotionPost | null {
    const { properties } = page;
    const title = titleText(findProperty(properties, ["Title", "Name", "title"]));
    if (!title) return null;

    const statusProp = findProperty(properties, ["Status", "status", "Publish Status"]);
    const publishedProp = findProperty(properties, ["Published", "published", "Publish"]);
    const statusRaw = selectValue(statusProp);
    let status: "DRAFT" | "PUBLISHED" | null = null;
    if (publishedProp?.type === "checkbox") {
        status = publishedProp.checkbox ? "PUBLISHED" : "DRAFT";
    }
    if (statusProp) {
        // "✅ Published" → published; "🔄 In Progress", "✍️ Draft", empty → draft.
        status = /^(published?|live|public|done)$/i.test(statusRaw) ? "PUBLISHED" : status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
    }

    const slugFromNotion = richText(findProperty(properties, ["Slug", "slug", "URL Slug"]));
    const excerpt = richText(findProperty(properties, ["Excerpt", "Summary", "excerpt", "Description"]));
    const category = selectValue(findProperty(properties, ["Category", "category"]));
    const tags = multiSelect(findProperty(properties, ["Tags", "tags"]));
    // Difficulty / OS columns become tags, which drive the intel card and filters.
    for (const name of ["Difficulty", "OS"]) {
        const value = selectValue(findProperty(properties, [name]));
        if (value && !tags.some((t) => t.toLowerCase() === value.toLowerCase())) tags.push(value);
    }
    const coverImage = urlValue(findProperty(properties, ["Cover", "Cover Image", "cover", "Image"]));
    const isLocked = optionalCheckbox(findProperty(properties, ["Locked", "locked", "Encrypted", "Protected"]));
    const platform = selectValue(findProperty(properties, ["Platform", "platform"]));
    const machineType = selectValue(findProperty(properties, ["Machine Type", "machineType", "Machine"]));
    const seasonProp = findProperty(properties, ["HTB Season", "htbSeason", "Season"]);
    const htbSeason = seasonValue(seasonProp);
    let htbStatus = selectValue(findProperty(properties, ["HTB Status", "htbStatus"])).toUpperCase();
    const activeBox = optionalCheckbox(findProperty(properties, ["Active?", "Active", "Machine Active"]));
    if (!htbStatus && activeBox !== null) htbStatus = activeBox ? "ACTIVE" : "RETIRED";
    if (!htbStatus && /retired/i.test(selectValue(seasonProp))) htbStatus = "RETIRED";
    const typeProp = findProperty(properties, ["Type", "Post Type", "Kind", "type"]);
    const type = toPostType(selectValue(typeProp) || richText(typeProp));

    const editedAt =
        "last_edited_time" in page ? page.last_edited_time : null;

    return {
        notionPageId: page.id,
        title,
        slug: slugFromNotion,
        excerpt,
        status,
        isLocked,
        coverImage,
        category,
        tags,
        platform,
        machineType,
        htbSeason,
        htbStatus: htbStatus === "ACTIVE" || htbStatus === "RETIRED" ? htbStatus : "",
        type,
        notionEditedAt: editedAt,
    };
}
