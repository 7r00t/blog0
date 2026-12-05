import { AdminPage } from "@/components/admin/admin-page";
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
        <AdminPage title="Site settings" description="Site-wide details, the homepage content, and backups." width="medium">
            <div className="space-y-10">
                <SettingsEditor initialSettings={globalSettings} />
                <ConfigEditor initialConfig={config} />
                <MaintenanceControls />
            </div>
        </AdminPage>
    );
}
