import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isJobKey, runJob } from "@/lib/jobs/registry";

// For hosts without a long-running server: call
//   GET /api/cron/notion-sync   with header  Authorization: Bearer <CRON_SECRET>
// Jobs: publish-scheduled, notion-sync, htb-retirements.

function authorized(req: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret || secret.length < 16) return false; // disabled unless a real secret is set
    const given = Buffer.from(req.headers.get("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret}`);
    return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: Request, { params }: { params: Promise<{ job: string }> }) {
    if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { job } = await params;
    if (!isJobKey(job)) return NextResponse.json({ error: "Unknown job" }, { status: 404 });
    const run = await runJob(job);
    return NextResponse.json(run, { status: run.ok ? 200 : 500 });
}
