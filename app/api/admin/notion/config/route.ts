import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { saveNotionConfig } from "@/lib/notion/config";
import { parseNotionDatabaseId } from "@/lib/notion/parse-database-id";
import { previewNotionDatabase } from "@/lib/notion/sync";
import { z } from "zod";

const ConfigSchema = z.object({
    databaseId: z.string().min(10, "Database ID is required"),
});

export async function PUT(req: Request) {
    const session = await auth();
    if (!session || (session.user as { role?: string }).role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ConfigSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid database ID" }, { status: 400 });
    }

    const databaseId = parseNotionDatabaseId(parsed.data.databaseId);
    if (!databaseId) {
        return NextResponse.json({ error: "Invalid database ID" }, { status: 400 });
    }

    await saveNotionConfig({ databaseId });

    try {
        const preview = await previewNotionDatabase();
        return NextResponse.json({ data: { databaseId, ...preview } });
    } catch (error) {
        const msg = error instanceof Error ? error.message : "Could not reach Notion database";
        const hint =
            parsed.data.databaseId.includes("v=") || /notion\.(so|site)/i.test(parsed.data.databaseId)
                ? " Use the ID in the URL path (before ?v=), not the view id after v=."
                : "";
        return NextResponse.json(
            { error: `${msg}${hint}`, databaseId },
            { status: 400 }
        );
    }
}
