import { getSupportConfig } from "@/lib/support-server";
import { mpesaConfig } from "@/lib/mpesa";
import { SupportEditor } from "./editor";

export const metadata = { title: "Support" };

export default async function SupportAdminPage() {
    const [config] = await Promise.all([getSupportConfig()]);
    const mpesa = mpesaConfig();

    return (
        <div className="p-6 md:p-12">
            <div className="max-w-3xl mx-auto">
                <header className="mb-10">
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <span className="text-[var(--green)]">$</span> support
                    </h1>
                    <p className="mono text-xs text-[var(--text-muted)] mt-2">
                        The &quot;Support&quot; box at the end of every writeup and article. Empty fields hide that option.
                    </p>
                </header>
                <SupportEditor
                    initial={config}
                    mpesaStatus={
                        mpesa.configured
                            ? `Daraja credentials set · ${mpesa.production ? "PRODUCTION" : "SANDBOX (test payments)"} · ${mpesa.isTill ? "Till (Buy Goods)" : "Paybill"}`
                            : "Daraja credentials missing — the M-Pesa option is hidden in production (simulated in dev)."
                    }
                    mpesaLive={mpesa.configured && mpesa.production}
                />
            </div>
        </div>
    );
}
