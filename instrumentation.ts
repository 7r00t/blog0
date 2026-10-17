// Runs once when the Next.js server starts.
export async function register() {
    // Background jobs need Node (Prisma, fs) — never start them on the edge runtime.
    if (process.env.NEXT_RUNTIME !== "nodejs") return;
    const { schedulerEnabled, startScheduler } = await import("./lib/jobs/scheduler");
    if (schedulerEnabled()) startScheduler();
}
