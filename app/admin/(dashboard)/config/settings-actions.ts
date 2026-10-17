"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/logger";

export async function getGlobalSettings() {
    const keys = ["SITE_TITLE", "GITHUB_URL", "CONTACT_EMAIL"];

    // Fetch settings and reduce into a record
    const settings = await prisma.setting.findMany({
        where: { key: { in: keys } }
    });

    const settingsMap = settings.reduce((acc, current) => {
        acc[current.key] = current.value;
        return acc;
    }, {} as Record<string, string>);

    // Return defaults if not set
    return {
        SITE_TITLE: settingsMap["SITE_TITLE"] || "Aurora Research Hub",
        GITHUB_URL: settingsMap["GITHUB_URL"] || "https://github.com/7r00t",
        CONTACT_EMAIL: settingsMap["CONTACT_EMAIL"] || "contact@dockandroot.com",
    };
}

export async function updateGlobalSettings(settings: Record<string, string>) {
    const session = await auth();
    if (!session || (session.user as any).role !== "ADMIN") {
        return { error: "Unauthorized access" };
    }

    try {
        // Upsert all provided settings
        const promises = Object.entries(settings).map(async ([key, value]) => {
            if (!value) return; // Skip empty
            return prisma.setting.upsert({
                where: { key },
                create: { key, value },
                update: { value },
            });
        });

        await Promise.all(promises);

        await logActivity("UPDATE_SETTINGS", "Updated global environment variables.", session.user.id);

        // Revalidate layout to apply changes immediately globally
        revalidatePath("/", "layout");

        return { success: true };
    } catch (error) {
        console.error("[SETTINGS_UPDATE_ERROR]:", error);
        return { error: "Failed to inject generic settings to datastore." };
    }
}
