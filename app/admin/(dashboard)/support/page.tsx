import { AdminPage } from "@/components/admin/admin-page";
import { getSupportConfig } from "@/lib/support-server";
import { mpesaConfig } from "@/lib/mpesa";
import { SupportEditor } from "./editor";

export const metadata = { title: "Support" };

export default async function SupportAdminPage() {
    const [config] = await Promise.all([getSupportConfig()]);
    const mpesa = mpesaConfig();

    return (
        <AdminPage title="Support box" description="The box at the end of every writeup and article. Leave a field empty to hide that option.">
                <SupportEditor
                    initial={config}
                    mpesaStatus={
                        mpesa.configured
                            ? `Daraja credentials set · ${mpesa.production ? "PRODUCTION" : "SANDBOX (test payments)"} · ${mpesa.isTill ? "Till (Buy Goods)" : "Paybill"}`
                            : "Daraja credentials missing — the M-Pesa option is hidden in production (simulated in dev)."
                    }
                    mpesaLive={mpesa.configured && mpesa.production}
                />
        </AdminPage>
    );
}
