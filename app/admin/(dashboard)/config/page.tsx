import { prisma } from "@/lib/prisma";
import { ConfigEditor } from "./editor";
import { DEFAULT_CONFIG } from "@/lib/default-config";
import { MaintenanceControls } from "./maintenance";
import { SettingsEditor } from "./settings-editor";
import { getGlobalSettings } from "./settings-actions";

export default async function ConfigPage() {
    const setting = await prisma.setting.findUnique({
        where: { key: "homepage_config" }
    });

    let config = DEFAULT_CONFIG;
    if (setting) {
        try {
            config = JSON.parse(setting.value);
        } catch (e) {
            // fallback
        }
    }

    const globalSettings = await getGlobalSettings();

    return (
        <div className="p-6 md:p-12 max-w-5xl mx-auto space-y-16">
            <header>
                <h1 className="text-3xl font-bold mono flex items-center gap-3">
                    <span className="text-[var(--green)]">$</span> system_config
                </h1>
                <p className="mono text-xs text-[var(--text-muted)] mt-2">
                    Direct access to the core environment variables and homepage schema.
                </p>
            </header>

            <section>
                <SettingsEditor initialSettings={globalSettings} />
            </section>

            <section>
                <ConfigEditor initialConfig={config} />
            </section>

            <section>
                <div className="h-px w-full bg-[var(--border)] opacity-20 mb-16" />
                <MaintenanceControls />
            </section>
        </div>
    );
}
