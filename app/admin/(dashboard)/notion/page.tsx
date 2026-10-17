import { NotionSyncPanel } from "./notion-sync-panel";

export const metadata = {
    title: "Notion Sync | Admin",
};

export default function NotionSyncPage() {
    return (
        <div className="p-6 md:p-12 max-w-3xl mx-auto">
            <header className="mb-10">
                <h1 className="text-3xl font-bold mono flex items-center gap-3">
                    <span className="text-[var(--cyan)]">$</span> notion_sync
                </h1>
                <p className="mono text-xs text-[var(--text-muted)] mt-2">
                    Pull writeups from your Notion database into the blog. Run sync whenever you publish or edit in Notion.
                </p>
            </header>
            <NotionSyncPanel />
        </div>
    );
}
