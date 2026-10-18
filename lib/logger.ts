import { prisma } from "@/lib/prisma";

type LogAction =
    | "LOGIN"
    | "LOGOUT"
    | "VERIFY_SESSION"
    | "UPDATE_PROFILE"
    | "ROTATE_CREDENTIALS"
    | "CREATE_POST"
    | "UPDATE_POST"
    | "DELETE_POST"
    | "UNLOCK_POST"
    | "UPLOAD_IMAGE"
    | "LOGIN_LOCKED"
    | "AUTO_RETIRE"
    | "JOB_ERROR"
    | "EMAIL_SENT"
    | "EMAIL_FAILED"
    | "UPDATE_SETTINGS"
    | "GENERATE_BACKUP"
    | "RESTORE_BACKUP"
    | "NOTION_SYNC";

export async function logActivity(
    action: LogAction,
    details?: string,
    userId?: string,
    ipAddress?: string
) {
    try {
        // Always use raw SQL — the Prisma client model accessor may not be available
        // if the client was generated before the ActivityLog migration was applied.
        await prisma.$executeRaw`
            INSERT INTO "ActivityLog" ("id", "action", "details", "userId", "ipAddress", "createdAt")
            VALUES (
                ${crypto.randomUUID()},
                ${action},
                ${details ?? null},
                ${userId ?? null},
                ${ipAddress ?? null},
                ${new Date().toISOString()}
            )
        `;
    } catch (e) {
        console.error("Failed to write to activity log:", e);
    }
}
