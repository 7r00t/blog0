import { prisma } from "@/lib/prisma";
import { deriveBoxIntel } from "@/lib/box-intel";
import { OG_SIZE, renderOgCard } from "@/lib/og";
import { isEffectivelyLocked } from "@/lib/post-types";

export const alt = "Writeup preview";
export const size = OG_SIZE;
export const contentType = "image/png";

const DIFFICULTY_COLOR: Record<string, string> = {
    Easy: "#00FF41",
    Medium: "#ff8c00",
    Hard: "#ff4040",
    Insane: "#a855f7",
};

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const post = await prisma.post.findUnique({
        where: { slug, status: "PUBLISHED" },
        select: {
            title: true, content: true, isLocked: true, platform: true, htbSeason: true, htbStatus: true, type: true,
            category: { select: { name: true } },
            tags: { select: { tag: { select: { name: true } } } },
        },
    });

    if (!post) {
        return renderOgCard({ eyebrow: "Writeup", title: "Not Found" });
    }

    if (post.type === "ARTICLE") {
        const palette = ["#00FF41", "#00f5ff", "#a855f7"];
        return renderOgCard({
            eyebrow: post.category?.name ?? "Article",
            title: post.title.trim(),
            chips: post.tags.slice(0, 3).map((t, i) => ({ label: `#${t.tag.name}`, color: palette[i] })),
        });
    }

    // Title, tags and the public intro only — never anything from locked content.
    const intel = deriveBoxIntel(post, { includeContent: false, hideSensitive: isEffectivelyLocked(post) });
    const chips = [
        intel.difficulty && { label: intel.difficulty, color: DIFFICULTY_COLOR[intel.difficulty] },
        intel.os && { label: intel.os, color: "#00f5ff" },
        intel.season && { label: `Season ${intel.season}`, color: "#94a3b8" },
        intel.cves.length > 0 && { label: `${intel.cves.length} CVE${intel.cves.length > 1 ? "s" : ""}`, color: "#ff4040" },
    ].filter(Boolean) as { label: string; color: string }[];

    return renderOgCard({
        eyebrow: `${intel.platform ?? "CTF"} Writeup`,
        title: intel.name,
        subtitle: post.title.trim() !== intel.name ? post.title.trim() : undefined,
        chips,
    });
}
