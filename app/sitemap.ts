import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const posts = await prisma.post.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, updatedAt: true },
    });

    const staticPages: MetadataRoute.Sitemap = [
        { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
        { url: absoluteUrl("/blog"), changeFrequency: "weekly", priority: 0.9 },
        { url: absoluteUrl("/writeups"), changeFrequency: "weekly", priority: 0.9 },
        { url: absoluteUrl("/pwned"), changeFrequency: "weekly", priority: 0.7 },
        { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.6 },
    ];

    return [
        ...staticPages,
        ...posts.map((p) => ({
            url: absoluteUrl(`/blog/${p.slug}`),
            lastModified: new Date(p.updatedAt),
            changeFrequency: "monthly" as const,
            priority: 0.8,
        })),
    ];
}
