import { AdminPage } from "@/components/admin/admin-page";
import { getEmailSettingsView } from "@/lib/email/server";
import { getSiteConfig } from "@/lib/pwned";
import { EmailEditor } from "./editor";

export const metadata = { title: "Email" };
export const dynamic = "force-dynamic";

export default async function EmailAdminPage() {
    const config = await getSiteConfig();
    const settings = await getEmailSettingsView(config.contactEmail ?? "");

    return (
        <AdminPage title="Email" description="Outgoing mail (SMTP) for admin notifications, and your public contact address.">
            <EmailEditor initial={settings} />
        </AdminPage>
    );
}
