import { AdminPage } from "@/components/admin/admin-page";
import { NotionSyncPanel } from "./notion-sync-panel";

export const metadata = {
    title: "Notion Sync | Admin",
};

export default function NotionSyncPage() {
    return (
        <AdminPage title="Notion sync" description="Pull writeups from your Notion database into the blog. Run a sync whenever you publish or edit in Notion.">
            <NotionSyncPanel />
        </AdminPage>
    );
}
