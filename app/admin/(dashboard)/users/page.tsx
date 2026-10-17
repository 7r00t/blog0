import { prisma } from "@/lib/prisma";
import { Shield, Mail, Calendar, UserPlus } from "lucide-react";
import { formatRelative } from "@/lib/utils";
import { IdentityEditor } from "./identity-editor";

export default async function UserManagementPage() {
    const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true, email: true, username: true, createdAt: true },
    });

    const currentUser = admins[0] || { username: "Operator", email: "admin@dockandroot.com" };

    return (
        <div className="p-6 md:p-12">
            <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <span className="text-[var(--green)]">$</span> identity_management
                    </h1>
                    <p className="mono text-xs text-[var(--text-muted)] mt-2">
                        System operators and administrative access control.
                    </p>
                </div>
                <div className="glass px-6 py-3 border-[var(--green)]">
                    <span className="mono text-[10px] text-[var(--text-muted)] uppercase block mb-1">Active_Admins</span>
                    <span className="mono text-xl font-bold text-[var(--green)]">{admins.length}</span>
                </div>
            </header>

            <div className="max-w-4xl space-y-4 mb-12">
                {admins.map((admin: any) => (
                    <div key={admin.id} className="glass p-6 border-l-2 border-l-[var(--green)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <Shield size={16} className="text-[var(--green)]" />
                                <span className="mono font-bold text-white uppercase">{admin.username || "Operator"}</span>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="mono text-[10px] text-[var(--text-dim)] flex items-center gap-2">
                                    <Mail size={10} /> {admin.email}
                                </span>
                                <span className="mono text-[10px] text-[var(--text-dim)] flex items-center gap-2">
                                    <Calendar size={10} /> Provisioned: {formatRelative(admin.createdAt)}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="mono text-[8px] px-2 py-1 rounded bg-[rgba(0,255,65,0.1)] text-[var(--green)] border border-[rgba(0,255,65,0.2)]">LVL_99_ROOT</span>
                        </div>
                    </div>
                ))}
            </div>

            <hr className="border-[rgba(0,245,255,0.2)] my-12" />

            {/* Authentication and Identity Controls */}
            <IdentityEditor admin={{ username: currentUser.username ?? "", email: currentUser.email ?? "" }} />

            <div className="mt-12 glass p-8 border-dashed border-[var(--border)] max-w-4xl text-center">
                <UserPlus size={24} className="text-[var(--text-muted)] mx-auto mb-4 opacity-50" />
                <p className="mono text-sm text-[var(--text-muted)]">Multi-user provisioning is currently restricted to manual database injection for security purposes.</p>
            </div>
        </div>
    );
}
