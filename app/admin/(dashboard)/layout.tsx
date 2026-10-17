import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AdminSidebar } from "./sidebar";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();

    return (
        <div className="min-h-screen bg-[var(--bg)] flex flex-col xl:flex-row relative">
            <AdminSidebar email={session?.user?.email} />
            <main className="flex-1 relative z-10 pt-14 xl:pt-0 min-h-screen overflow-x-hidden">
                {children}
            </main>
        </div>
    );
}
