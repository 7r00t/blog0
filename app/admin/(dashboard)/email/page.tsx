import { getEmailSettingsView } from "@/lib/email/server";
import { getSiteConfig } from "@/lib/pwned";
import { EmailEditor } from "./editor";

export const metadata = { title: "Email" };
export const dynamic = "force-dynamic";

export default async function EmailAdminPage() {
    const config = await getSiteConfig();
    const settings = await getEmailSettingsView(config.contactEmail ?? "");

    return (
        <div className="p-6 md:p-12">
            <div className="max-w-3xl mx-auto">
                <header className="mb-10">
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <span className="text-[var(--green)]">$</span> email
                    </h1>
                    <p className="mono text-xs text-[var(--text-muted)] mt-2">
                        Outgoing mail (SMTP) for admin notifications, and your public contact address.
                    </p>
                </header>
                <EmailEditor initial={settings} />
            </div>
        </div>
    );
}
