import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { publishScheduledPosts } from "@/lib/jobs/publish-scheduled";

// Manual trigger for scheduled publishing (admin only). It also runs
// automatically every few minutes — see lib/jobs/scheduler.ts.
export async function GET() {
    const session = await auth();
    if (!session || session.user?.role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    try {
        const { published } = await publishScheduledPosts();
        return NextResponse.json({ published: published.length, posts: published });
    } catch (e) {
        console.error("[SCHEDULE_ERROR]:", e);
        return NextResponse.json({ error: "Schedule check failed" }, { status: 500 });
    }
}
