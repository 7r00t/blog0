import { prisma } from "@/lib/prisma";
import { formatDistanceToNow } from "date-fns";
import { Terminal, ShieldAlert, Key, Database, FileCode2, Unlock } from "lucide-react";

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
                return <Terminal size={14} className="text-[var(--cyan)]" />;
            case "UPDATE_PROFILE": case "ROTATE_CREDENTIALS":
                return <Key size={14} className="text-[var(--red)] animate-pulse" />;
            case "CREATE_POST": case "UPDATE_POST": case "DELETE_POST":
                return <FileCode2 size={14} className="text-[var(--green)]" />;
            case "UNLOCK_POST":
                return <Unlock size={14} className="text-[var(--green)]" />;
            case "GENERATE_BACKUP": case "RESTORE_BACKUP":
                return <Database size={14} className="text-[var(--cyan)]" />;
            default:
                return <ShieldAlert size={14} className="text-[var(--text-muted)]" />;
        }
    };

    const getColorClass = (action: string) => {
        switch (action) {
            case "ROTATE_CREDENTIALS": case "DELETE_POST": return "text-[var(--red)]";
            case "CREATE_POST": case "UPDATE_POST": case "UNLOCK_POST": return "text-[var(--green)]";
            case "LOGIN": case "GENERATE_BACKUP": case "RESTORE_BACKUP": case "UPDATE_PROFILE": return "text-[var(--cyan)]";
            default: return "text-[var(--text-muted)]";
        }
    };

    return (
        <div className="glass p-6 border-l-[var(--cyan)] relative h-full flex flex-col max-h-[400px]">
            <h3 className="text-xl font-bold mono flex items-center gap-2 mb-4 shrink-0">
                <Terminal className="text-[var(--cyan)]" size={20} /> system_audit_log
                {logs.length > 0 && (
                    <span className="ml-auto mono text-[9px] text-[var(--text-dim)] font-normal">
                        {logs.length} entries
                    </span>
                )}
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                {logs.length === 0 ? (
                    <div className="text-center py-6 space-y-2">
                        <p className="text-[var(--text-muted)] mono text-xs">No activity recorded yet.</p>
                        <p className="text-[var(--text-dim)] mono text-[9px] opacity-60">
                            Activity is logged on post create/edit, login, and config changes.
                        </p>
                    </div>
                ) : (
                    logs.map((log: any) => (
                        <div key={log.id} className="flex flex-col gap-1 border-b border-[rgba(255,255,255,0.05)] pb-3 last:border-0 last:pb-0">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex items-center gap-2">
                                    {getIconForAction(log.action)}
                                    <span className={`mono text-xs font-bold tracking-wider ${getColorClass(log.action)}`}>
                                        [{log.action}]
                                    </span>
                                </div>
                                <span className="mono text-[9px] text-[var(--text-dim)] uppercase whitespace-nowrap truncate">
                                    {formatDistanceToNow(log.createdAt, { addSuffix: true })}
                                </span>
                            </div>
                            <div className="flex justify-between items-end pl-5 gap-2">
                                <span className="mono text-[10px] text-[var(--text-dim)] truncate">
                                    {log.details || "No payload context"}
                                </span>
                                <span className="mono text-[9px] text-[var(--text-muted)] opacity-60">
                                    usr: {log.user?.username || "SYSTEM"}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
