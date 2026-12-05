import { auth } from "@/lib/auth";
import { AdminSidebar } from "./sidebar";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    return (
        <div className="admin-ui min-h-screen flex flex-col lg:flex-row relative">
            <AdminSidebar email={session?.user?.email} />
            <main className="flex-1 min-w-0 relative z-10 pt-14 lg:pt-0 min-h-screen">
                {children}
            </main>
        </div>
    );
}
