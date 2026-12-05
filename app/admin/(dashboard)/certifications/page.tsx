import { AdminPage } from "@/components/admin/admin-page";
import { getSiteConfig } from "@/lib/pwned";
import type { Cert } from "@/lib/certs";
import { CertificationsEditor } from "./editor";

export const metadata = { title: "Certifications" };

export default async function CertificationsPage() {
    const config = await getSiteConfig();
    const certs: Cert[] = (config.certs ?? []).map((c: Partial<Cert>) => ({
        name: c.name ?? "",
        full: c.full ?? "",
        color: c.color ?? "#00FF41",
        url: c.url ?? "",
    }));

    return (
        <AdminPage title="Certifications" description="Badges under the homepage hero and on /pwned. Hovering one shows its full name; add a credential link to make it clickable." width="medium">
            <CertificationsEditor initial={certs} />
        </AdminPage>
    );
}
