import { prisma } from "@/lib/prisma";
import { formatDistanceToNow } from "date-fns";
import { LogIn, Activity, Key, Database, FileText, Unlock } from "lucide-react";

export async function AuditTrail() {
    let logs: any[] = [];
    try {
        // Use raw SQL with correct column quoting for SQLite
        logs = await prisma.$queryRaw`
            SELECT 
                a.id, a.action, a.details, a."createdAt", a."ipAddress",
                u.username
            FROM "ActivityLog" a
            LEFT JOIN "User" u ON a."userId" = u.id
            ORDER BY a."createdAt" DESC
            LIMIT 15
        `;
        logs = logs.map((log: any) => {
            // SQLite may return "YYYY-MM-DD HH:MM:SS" (no T, no Z) or an ISO string.
            // Normalize to a proper Date in all cases.
            let createdAt: Date;
            if (log.createdAt instanceof Date) {
                createdAt = log.createdAt;
            } else {
                const raw = String(log.createdAt).replace(" ", "T");
                createdAt = new Date(raw.endsWith("Z") ? raw : raw + "Z");
            }
            return {
                ...log,
                createdAt,
                user: log.username ? { username: log.username } : null,
            };
        });

    } catch (e) {
        console.error("AuditTrail fetch error:", e);
    }

    const getIconForAction = (action: string) => {
        switch (action) {
            case "LOGIN": case "VERIFY_SESSION":
                return <LogIn size={15} />;
            case "UPDATE_PROFILE": case "ROTATE_CREDENTIALS": case "LOGIN_LOCKED":
                return <Key size={15} />;
            case "CREATE_POST": case "UPDATE_POST": case "DELETE_POST":
                return <FileText size={15} />;
            case "UNLOCK_POST":
                return <Unlock size={15} />;
            case "GENERATE_BACKUP": case "RESTORE_BACKUP":
                return <Database size={15} />;
            default:
                return <Activity size={15} />;
        }
    };

    // "CREATE_POST" → "Create post"
    const actionLabel = (action: string) => {
        const words = String(action).toLowerCase().replace(/_/g, " ");
        return words.charAt(0).toUpperCase() + words.slice(1);
    };

    const isWarning = (action: string) => ["ROTATE_CREDENTIALS", "DELETE_POST", "LOGIN_LOCKED", "RESTORE_BACKUP"].includes(action);

    return (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] flex flex-col h-[360px]">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-subtle)] shrink-0">
                <h3 className="text-sm font-medium">Recent activity</h3>
                {logs.length > 0 && <span className="text-xs text-[var(--text-dim)]">Last {logs.length}</span>}
            </div>
            <div className="flex-1 overflow-y-auto">
                {logs.length === 0 ? (
                    <div className="px-5 py-10 text-center">
                        <p className="text-sm text-[var(--text-muted)]">No activity yet.</p>
                        <p className="text-xs text-[var(--text-dim)] mt-1">Logins, post edits and setting changes show up here.</p>
                    </div>
                ) : (
                    <ul className="divide-y divide-[var(--border-subtle)]">
                        {logs.map((log: any) => (
                            <li key={log.id} className="flex items-start gap-3 px-5 py-3">
                                <span className={`mt-0.5 shrink-0 ${isWarning(log.action) ? "text-[var(--red)]" : "text-[var(--text-dim)]"}`}>
                                    {getIconForAction(log.action)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="text-sm">{actionLabel(log.action)}</span>
                                        <span className="text-xs text-[var(--text-dim)] whitespace-nowrap">
                                            {formatDistanceToNow(log.createdAt, { addSuffix: true })}
                                        </span>
                                    </div>
                                    {(log.details || log.user?.username) && (
                                        <p className="text-xs text-[var(--text-dim)] truncate mt-0.5">
                                            {log.details}
                                            {log.details && log.user?.username && " · "}
                                            {log.user?.username}
                                        </p>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
