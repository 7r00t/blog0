import { auth } from "@/lib/auth";

// For server actions and route handlers: both are publicly reachable, so every
// one that changes data must check the caller itself.
export async function requireAdmin() {
    const session = await auth();
    if (!session || session.user?.role !== "ADMIN") throw new Error("Unauthorized");
    return session;
}
