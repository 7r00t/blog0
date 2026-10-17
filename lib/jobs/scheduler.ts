import { JOB_KEYS, JOBS, runJob } from "./registry";

// In-process timer for long-running servers (`next start`, Docker, a VPS).
// On serverless hosts use an external cron hitting /api/cron/<job> instead.

const globalForScheduler = globalThis as unknown as { __blogScheduler?: NodeJS.Timeout[] };

export function schedulerEnabled() {
    const flag = process.env.ENABLE_SCHEDULER;
    if (flag === "true") return true;
    if (flag === "false") return false;
    // Default: on in production, off in local dev so the dev DB doesn't change on its own.
    return process.env.NODE_ENV === "production";
}

export function startScheduler() {
    if (globalForScheduler.__blogScheduler) return; // already running (dev hot reload)
    const timers: NodeJS.Timeout[] = [];

    for (const key of JOB_KEYS) {
        const every = JOBS[key].intervalMs();
        // First run shortly after boot, staggered so jobs don't all start at once.
        const firstDelay = 30_000 + timers.length * 20_000;
        timers.push(
            setTimeout(() => {
                void runJob(key);
                timers.push(setInterval(() => void runJob(key), every));
            }, firstDelay),
        );
    }

    globalForScheduler.__blogScheduler = timers;
    console.log(`[scheduler] started: ${JOB_KEYS.map((k) => `${k} every ${Math.round(JOBS[k].intervalMs() / 60_000)}m`).join(", ")}`);
}
