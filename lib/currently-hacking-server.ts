import { prisma } from "@/lib/prisma";
import { CURRENTLY_HACKING_KEY, CurrentlyHackingSchema, DEFAULT_CURRENTLY_HACKING, type CurrentlyHackingConfig } from "@/lib/currently-hacking";

export async function getCurrentlyHackingConfig(): Promise<CurrentlyHackingConfig> {
    const setting = await prisma.setting.findUnique({ where: { key: CURRENTLY_HACKING_KEY } });
    if (!setting) return DEFAULT_CURRENTLY_HACKING;
    try {
        const parsed = CurrentlyHackingSchema.safeParse(JSON.parse(setting.value));
        return parsed.success ? { ...DEFAULT_CURRENTLY_HACKING, ...parsed.data } : DEFAULT_CURRENTLY_HACKING;
    } catch {
        return DEFAULT_CURRENTLY_HACKING;
    }
}
