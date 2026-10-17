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
        <div className="p-6 md:p-12">
            <div className="max-w-4xl mx-auto">
                <header className="mb-10">
                    <h1 className="text-3xl font-bold mono flex items-center gap-3">
                        <span className="text-[var(--red)] animate-pulse">●</span> currently_hacking
                    </h1>
                    <p className="mono text-xs text-[var(--text-muted)] mt-2">
                        The live strip under the homepage hero. Pick boxes automatically from ACTIVE writeups, or list exactly what you&apos;re working on.
                    </p>
                </header>
                <CurrentlyHackingEditor
                    initial={config}
                    writeups={writeups.map((w) => ({ ...w, title: w.title.trim() }))}
                    autoPreview={autoPreview}
                />
            </div>
        </div>
    );
}
