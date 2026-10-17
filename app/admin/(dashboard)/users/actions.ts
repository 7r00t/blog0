"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { logActivity } from "@/lib/logger";

export async function updateUsername(newUsername: string) {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: "Unauthorized access." };
    }

    if (!newUsername || newUsername.trim().length < 3) {
        return { error: "Username must be at least 3 characters." };
    }

    try {
        const existing = await prisma.user.findUnique({
            where: { username: newUsername },
        });

        if (existing && existing.id !== session.user.id) {
            return { error: "Username is already taken by another system operator." };
        }

        await prisma.user.update({
            where: { id: session.user.id },
            data: { username: newUsername.trim() },
        });

        await logActivity("UPDATE_PROFILE", `Username changed to ${newUsername.trim()}`, session.user.id);

        revalidatePath("/admin/users");
        return { success: true };
    } catch (e) {
        console.error(e);
        return { error: "Internal server error during username mutation." };
    }
}

export async function updatePassword(currentPassword: string, newPassword: string) {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: "Unauthorized access." };
    }

    if (!newPassword || newPassword.length < 8) {
        return { error: "New password must be at least 8 characters for security compliance." };
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: session.user.id },
        });

        if (!user || !user.passwordHash) {
            return { error: "Operator profile not found." };
        }

        const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!isValid) {
            return { error: "Authentication failed: Current password incorrect." };
        }

        // Using optimized cost factor 8 as established previously
        const passwordHash = await bcrypt.hash(newPassword, 8);

        await prisma.user.update({
            where: { id: session.user.id },
            data: { passwordHash },
        });

        await logActivity("ROTATE_CREDENTIALS", "Operator passphrase updated", session.user.id);

        return { success: true };
    } catch (e) {
        console.error(e);
        return { error: "Internal server error during credential rotation." };
    }
}
