import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/logger";
import { getNotionApiKey, getNotionConfig } from "@/lib/notion/config";
import { syncPostsFromNotion } from "@/lib/notion/sync";
import { publishScheduledPosts } from "./publish-scheduled";
import { checkHtbRetirements, htbConfigured } from "./htb-retirements";
import { notify } from "@/lib/email/server";

// Background jobs: run on a timer by lib/jobs/scheduler.ts, from Admin →
// Automation ("Run now"), or by an external cron via /api/cron/<job>.

export type JobKey = "publish-scheduled" | "notion-sync" | "htb-retirements";

export type JobRun = { at: string; ok: boolean; summary: string; ms: number };
type JobState = Partial<Record<JobKey, { last?: JobRun; lastOk?: string }>>;

const minutes = (n: number) => n * 60_000;
const envNumber = (name: string, fallback: number) => {
    const n = Number(process.env[name]);
    return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const JOBS: Record<JobKey, {
    label: string;
    description: string;
    intervalMs: () => number;
    configured: () => Promise<{ ok: boolean; reason?: string }>;
    run: () => Promise<string>;
}> = {
    "publish-scheduled": {
        label: "Scheduled publishing",
        description: "Publishes drafts whose “Schedule Publishing” time has passed.",
        intervalMs: () => minutes(2),
        configured: async () => ({ ok: true }),
        run: async () => {
            const { published } = await publishScheduledPosts();
            return published.length ? `Published: ${published.join(", ")}` : "Nothing due.";
        },
    },
    "notion-sync": {
        label: "Notion sync",
        description: "Imports pages edited in Notion since the last sync.",
        intervalMs: () => minutes(envNumber("NOTION_SYNC_INTERVAL_MINUTES", 30)),
        configured: async () => {
            if (!getNotionApiKey()) return { ok: false, reason: "NOTION_API_KEY is not set" };
            if (!(await getNotionConfig())) return { ok: false, reason: "No Notion database configured" };
            return { ok: true };
        },
        run: async () => {
            const s = await syncPostsFromNotion();
            const text = `${s.created} created, ${s.updated} updated, ${s.unchanged ?? 0} unchanged` +
                (s.imagesMirrored ? `, ${s.imagesMirrored} images saved` : "");
            if (s.errors.length) throw new Error(`${text}; ${s.errors.length} error(s): ${s.errors.map((e) => `${e.title}: ${e.message}`).join(" | ")}`);
            return text + ".";
        },
    },
    "htb-retirements": {
        label: "HackTheBox retirements",
        description: "Unlocks writeups (and marks them RETIRED) once HackTheBox retires the machine.",
        intervalMs: () => minutes(60 * envNumber("HTB_CHECK_INTERVAL_HOURS", 6)),
        configured: async () => (htbConfigured() ? { ok: true } : { ok: false, reason: "HTB_API_TOKEN is not set" }),
        run: async () => (await checkHtbRetirements()).summary,
    },
};

export const JOB_KEYS = Object.keys(JOBS) as JobKey[];
export const isJobKey = (value: string): value is JobKey => value in JOBS;

const STATE_KEY = "automation_state";

export async function getJobState(): Promise<JobState> {
    const setting = await prisma.setting.findUnique({ where: { key: STATE_KEY } });
    try {
        return setting ? JSON.parse(setting.value) : {};
    } catch {
        return {};
    }
}

async function recordRun(key: JobKey, run: JobRun) {
    const state = await getJobState();
    state[key] = { last: run, lastOk: run.ok ? run.at : state[key]?.lastOk };
    const value = JSON.stringify(state);
    await prisma.setting.upsert({ where: { key: STATE_KEY }, create: { key: STATE_KEY, value }, update: { value } });
}

// One run per job at a time, even if the timer, an admin click and a cron hit overlap.
const running = new Set<JobKey>();

export async function runJob(key: JobKey): Promise<JobRun> {
    const job = JOBS[key];
    const started = Date.now();
    const at = new Date(started).toISOString();

    if (running.has(key)) return { at, ok: false, summary: "Already running.", ms: 0 };
    const configured = await job.configured();
    if (!configured.ok) {
        const run = { at, ok: false, summary: `Not configured: ${configured.reason}.`, ms: 0 };
        await recordRun(key, run);
        return run;
    }

    running.add(key);
    try {
        const summary = await job.run();
        const run = { at, ok: true, summary, ms: Date.now() - started };
        await recordRun(key, run);
        return run;
    } catch (err) {
        const summary = err instanceof Error ? err.message : String(err);
        const run = { at, ok: false, summary: summary.slice(0, 1000), ms: Date.now() - started };
        const previous = (await getJobState())[key]?.last;
        await recordRun(key, run);
        // Email on the first failure only — not on every retry of a job that keeps failing.
        if (!previous || previous.ok) {
            await notify("jobFailed", `${job.label} failed`, [summary.slice(0, 600), "You won't get another email for this job until it recovers and fails again."], "/admin/automation");
        }
        await logActivity("JOB_ERROR", `${job.label}: ${summary.slice(0, 300)}`);
        return run;
    } finally {
        running.delete(key);
    }
}
