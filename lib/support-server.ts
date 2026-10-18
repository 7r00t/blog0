import { prisma } from "@/lib/prisma";
import { DEFAULT_SUPPORT, SUPPORT_KEY, SupportSchema, type SupportConfig } from "@/lib/support";

export async function getSupportConfig(): Promise<SupportConfig> {
    const setting = await prisma.setting.findUnique({ where: { key: SUPPORT_KEY } });
    if (!setting) return DEFAULT_SUPPORT;
    try {
        const parsed = SupportSchema.safeParse(JSON.parse(setting.value));
        return parsed.success ? { ...DEFAULT_SUPPORT, ...parsed.data } : DEFAULT_SUPPORT;
    } catch {
        return DEFAULT_SUPPORT;
    }
}
