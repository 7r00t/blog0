import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

// Reuse one client across hot reloads in dev instead of opening a new one per reload.
// Set PRISMA_LOG_QUERIES=1 to print every SQL query.
export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({
        log: process.env.PRISMA_LOG_QUERIES === "1" ? ["query", "error"] : ["error"],
    });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
