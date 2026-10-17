import { prisma } from "@/lib/prisma";
import { parseNotionDatabaseId } from "./parse-database-id";

export type NotionConfig = {
    databaseId: string;
    lastSyncedAt: string | null;
    lastResult: NotionSyncSummary | null;
};

export type NotionSyncSummary = {
    created: number;
    updated: number;
    skipped: number;
    // Pages not re-imported because they haven't changed since the last sync.
    unchanged?: number;
    imagesMirrored?: number;
    errors: { title: string; message: string }[];
};

const SETTING_KEY = "notion_config";

export function getNotionApiKey(): string | null {
    return process.env.NOTION_API_KEY ?? process.env.NOTION_TOKEN ?? null;
}

export async function getNotionConfig(): Promise<NotionConfig | null> {
    const envDb = process.env.NOTION_DATABASE_ID?.trim();
    const setting = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });

    let parsed: Partial<NotionConfig> = {};
    if (setting?.value) {
        try {
            parsed = JSON.parse(setting.value);
        } catch {
            parsed = {};
        }
    }

    const rawId = (parsed.databaseId || envDb || "").trim();
    const databaseId = parseNotionDatabaseId(rawId);
    if (!databaseId) return null;

    return {
        databaseId,
        lastSyncedAt: parsed.lastSyncedAt ?? null,
        lastResult: parsed.lastResult ?? null,
    };
}

export async function saveNotionConfig(
    partial: Partial<NotionConfig>
): Promise<NotionConfig> {
    const current = (await getNotionConfig()) ?? {
        databaseId: "",
        lastSyncedAt: null,
        lastResult: null,
    };

    const next: NotionConfig = {
        databaseId: partial.databaseId
            ? parseNotionDatabaseId(partial.databaseId)
            : current.databaseId,
        lastSyncedAt: partial.lastSyncedAt ?? current.lastSyncedAt,
        lastResult: partial.lastResult ?? current.lastResult,
    };

    await prisma.setting.upsert({
        where: { key: SETTING_KEY },
        update: { value: JSON.stringify(next) },
        create: { key: SETTING_KEY, value: JSON.stringify(next) },
    });

    return next;
}
