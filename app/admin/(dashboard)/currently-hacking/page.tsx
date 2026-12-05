import { AdminPage } from "@/components/admin/admin-page";
import { prisma } from "@/lib/prisma";
import { getCurrentlyHackingConfig } from "@/lib/currently-hacking-server";
import { getPwnedBoxes } from "@/lib/pwned";
import { CurrentlyHackingEditor } from "./editor";

export const metadata = { title: "Currently Hacking" };

export default async function CurrentlyHackingAdminPage() {
    const [config, writeups, boxes] = await Promise.all([
        getCurrentlyHackingConfig(),
        prisma.post.findMany({
            where: { type: "WRITEUP" },
            select: { slug: true, title: true, status: true, isLocked: true },
            orderBy: { title: "asc" },
        }),
        getPwnedBoxes(),
    ]);

    // What automatic mode would show right now.
    const autoPreview = boxes.filter((b) => b.status === "ACTIVE").slice(0, 4).map((b) => b.name);

    return (
        <AdminPage title="Currently hacking" description="The live strip under the homepage hero. Fill it automatically from active writeups, or list exactly what you're working on." width="medium">
            <CurrentlyHackingEditor
                initial={config}
                writeups={writeups.map((w) => ({ ...w, title: w.title.trim() }))}
                autoPreview={autoPreview}
            />
        </AdminPage>
    );
}
