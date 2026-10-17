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
        <div className="p-6 md:p-12">
            <div className="max-w-4xl mx-auto">
                <header className="mb-10">
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <span className="text-[var(--green)]">$</span> certifications
                    </h1>
                    <p className="mono text-xs text-[var(--text-muted)] mt-2">
                        Shown as badges under the homepage hero and on /pwned. Hovering a badge shows the full name; add a credential link to make it clickable.
                    </p>
                </header>
                <CertificationsEditor initial={certs} />
            </div>
        </div>
    );
}
