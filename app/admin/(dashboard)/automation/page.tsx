import { formatDistanceToNow } from "date-fns";
import { CheckCircle2, Clock, XCircle, MinusCircle } from "lucide-react";
import { JOB_KEYS, JOBS, getJobState } from "@/lib/jobs/registry";
import { schedulerEnabled } from "@/lib/jobs/scheduler";
import { RunNowButton } from "./run-now-button";

export const metadata = { title: "Automation" };
export const dynamic = "force-dynamic";

function every(ms: number) {
    const min = Math.round(ms / 60_000);
    return min < 60 ? `every ${min} min` : `every ${Math.round(min / 60)} h`;
}

export default async function AutomationPage() {
    const [state, configured] = await Promise.all([
        getJobState(),
        Promise.all(JOB_KEYS.map(async (k) => [k, await JOBS[k].configured()] as const)),
    ]);
    const config = Object.fromEntries(configured);
    const scheduler = schedulerEnabled();

    return (
        <div className="p-6 md:p-12">
            <div className="max-w-4xl mx-auto space-y-8">
                <header>
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <span className="text-[var(--green)]">$</span> automation
                    </h1>
                    <p className="mono text-xs text-[var(--text-muted)] mt-2">
                        Background jobs that keep the site up to date on their own.
                    </p>
                </header>

                <div className={`glass p-4 border-l-2 mono text-xs ${scheduler ? "border-l-[var(--green)]" : "border-l-[var(--orange)]"}`}>
                    {scheduler ? (
                        <span className="text-[var(--green)]">● Scheduler is running on this server.</span>
                    ) : (
                        <span className="text-[var(--orange)]">
                            ● Scheduler is off here (it&apos;s off by default in development). Set <code>ENABLE_SCHEDULER=true</code> to run jobs on a timer, or call <code>/api/cron/&lt;job&gt;</code> from an external cron. &quot;Run now&quot; always works.
                        </span>
                    )}
                </div>

                <div className="space-y-4">
                    {JOB_KEYS.map((key) => {
                        const job = JOBS[key];
                        const last = state[key]?.last;
                        const ok = config[key];
                        return (
                            <section key={key} className="glass p-6">
                                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                                    <div className="min-w-0">
                                        <h2 className="mono font-bold text-[var(--text)]">{job.label}</h2>
                                        <p className="mono text-[11px] text-[var(--text-muted)] mt-1">{job.description}</p>
                                        <p className="mono text-[10px] text-[var(--text-dim)] mt-2 flex items-center gap-1.5">
                                            <Clock size={11} /> {every(job.intervalMs())}
                                            <span className="mx-1">·</span>
                                            {ok.ok ? <span className="text-[var(--green)]">configured</span> : <span className="text-[var(--orange)]">{ok.reason}</span>}
                                        </p>
                                    </div>
                                    <RunNowButton jobKey={key} disabled={!ok.ok} />
                                </div>

                                <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] mono text-[11px] flex items-start gap-2">
                                    {!last ? (
                                        <><MinusCircle size={14} className="text-[var(--text-dim)] shrink-0" /><span className="text-[var(--text-dim)]">Never run yet.</span></>
                                    ) : (
                                        <>
                                            {last.ok ? <CheckCircle2 size={14} className="text-[var(--green)] shrink-0" /> : <XCircle size={14} className="text-[var(--red)] shrink-0" />}
                                            <div className="min-w-0">
                                                <span className="text-[var(--text-muted)]">Last run {formatDistanceToNow(new Date(last.at), { addSuffix: true })}{last.ms ? ` · ${(last.ms / 1000).toFixed(1)}s` : ""}: </span>
                                                <span className={last.ok ? "text-[var(--text)]" : "text-[var(--red)]"}>{last.summary}</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </section>
                        );
                    })}
                </div>

                <section className="glass p-6 mono text-[11px] text-[var(--text-muted)] space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-widest text-[var(--text)]">Setup</h2>
                    <p><strong className="text-[var(--text)]">HackTheBox:</strong> create an App Token at app.hackthebox.com → Profile Settings → App Tokens, then set <code>HTB_API_TOKEN</code> in the server&apos;s environment.</p>
                    <p><strong className="text-[var(--text)]">Intervals:</strong> <code>NOTION_SYNC_INTERVAL_MINUTES</code> (default 30), <code>HTB_CHECK_INTERVAL_HOURS</code> (default 6).</p>
                    <p><strong className="text-[var(--text)]">External cron:</strong> set <code>CRON_SECRET</code> (16+ chars) and call <code>GET /api/cron/notion-sync</code> with <code>Authorization: Bearer &lt;CRON_SECRET&gt;</code>.</p>
                </section>
            </div>
        </div>
    );
}
