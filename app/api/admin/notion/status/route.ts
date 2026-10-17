import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getNotionApiKey } from "@/lib/notion/config";
import { previewNotionDatabase } from "@/lib/notion/sync";

export async function GET() {
    const session = await auth();
    if (!session || (session.user as { role?: string }).role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const hasApiKey = !!getNotionApiKey();

    try {
        const preview = await previewNotionDatabase();
        return NextResponse.json({ hasApiKey, ...preview });
    } catch (error) {
        return NextResponse.json({
            hasApiKey,
            configured: false,
            reason: error instanceof Error ? error.message : "Failed to connect to Notion",
        });
    }
}
