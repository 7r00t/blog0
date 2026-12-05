import { prisma } from "@/lib/prisma";
import { formatRelative } from "@/lib/utils";
import { AdminPage } from "@/components/admin/admin-page";
import { IdentityEditor } from "./identity-editor";

export default async function UserManagementPage() {
    const admins = await prisma.user.findMany({
        where: { role: "ADMIN" },
        select: { id: true, email: true, username: true, createdAt: true },
    });

    const currentUser = admins[0] || { username: "", email: "" };

    return (
        <AdminPage title="Account" description="Your sign-in details.">
            <div className="space-y-6">
                <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)]">
                    <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                        <h2 className="font-medium">Admins</h2>
                        <span className="text-xs text-[var(--text-dim)]">{admins.length}</span>
                    </div>
                    <ul className="divide-y divide-[var(--border-subtle)]">
                        {admins.map((admin: any) => (
                            <li key={admin.id} className="px-5 py-3 flex items-center gap-3">
                                <span className="w-8 h-8 shrink-0 rounded-full bg-[var(--surface-2)] border border-[var(--border)] grid place-items-center text-xs font-medium uppercase">
                                    {(admin.username || admin.email || "?").charAt(0)}
                                </span>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium truncate">{admin.username || admin.email}</p>
                                    <p className="text-xs text-[var(--text-dim)] truncate">
                                        {admin.email} · added {formatRelative(admin.createdAt)}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <p className="px-5 py-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-dim)]">
                        Other admins can only be added directly in the database.
                    </p>
                </section>

                <IdentityEditor admin={{ username: currentUser.username ?? "", email: currentUser.email ?? "" }} />
            </div>
        </AdminPage>
    );
}
