import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { slugify } from "@/lib/utils";
import bcrypt from "bcryptjs";
import matter from "gray-matter";
import { resolveExcerpt } from "@/lib/generate-excerpt";

const PostSchema = z.object({
    title: z.string().min(3).max(200),
    content: z.string().min(1),
    excerpt: z.string().max(500).optional(),
    status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
    isLocked: z.boolean().default(false),
    // Only meaningful when isLocked; forms may send null/"" when there is no password.
    password: z.string().nullish().transform((v) => v || undefined),
    coverImage: z.string().optional(),
    category: z.string().optional(),
    tags: z.array(z.string()).optional(),
    pipeline: z.enum(["DRAFT", "IN_REVIEW", "READY", "PUBLISHED"]).optional(),
    publishAt: z.string().optional().nullable(),
    htbSeason: z.number().optional().nullable(),
    htbStatus: z.enum(["ACTIVE", "RETIRED"]).optional().nullable(),
    platform: z.string().optional().nullable(),
    machineType: z.string().optional().nullable(),
    type: z.preprocess((v) => (typeof v === "string" ? v.toUpperCase() : v), z.enum(["WRITEUP", "ARTICLE"])).optional(),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await auth();
        if (!session || (session.user as any).role !== "ADMIN") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;
        const body = await req.json();

        const { data: frontmatter, content: rawContent } = matter(body.content || "");
        const mergedData = { ...body, ...frontmatter, content: rawContent };

        const parsed = PostSchema.safeParse(mergedData);
        if (!parsed.success) {
            const flattened = parsed.error.flatten();
            const errorMsg = Object.entries(flattened.fieldErrors)
                .map(([field, msgs]) => `${field}: ${msgs?.join(", ")}`)
                .join(" | ");
            return NextResponse.json({ error: errorMsg || "Validation failed" }, { status: 400 });
        }

        const {
            title, content, excerpt, status, isLocked, password,
            coverImage, category, tags, pipeline, publishAt,
            htbSeason, htbStatus, platform, machineType, type
        } = parsed.data;

        const resolvedExcerpt = resolveExcerpt(excerpt, content, {
            title,
            tags: tags ?? [],
            htbSeason,
            htbStatus,
            platform,
            machineType,
            type,
        });

        // Keep URLs stable once a post is live; drafts follow their title.
        const current = await prisma.post.findUnique({ where: { id }, select: { slug: true, status: true } });
        if (!current) return NextResponse.json({ error: "Post not found" }, { status: 404 });
        let slug = current.slug;
        if (current.status !== "PUBLISHED" && slugify(title) !== current.slug) {
            const base = slugify(title);
            slug = base;
            for (let i = 1; await prisma.post.findFirst({ where: { slug, NOT: { id } } }); i++) slug = `${base}-${i}`;
        }

        let postPasswordHashUpdate: any = undefined;
        if (isLocked && password) {
            postPasswordHashUpdate = await bcrypt.hash(password, 8);
        } else if (isLocked === false) {
            postPasswordHashUpdate = null;
        }

        let categoryId: string | null = null;
        if (category) {
            const cat = await prisma.category.upsert({
                where: { slug: slugify(category) },
                create: { name: category, slug: slugify(category) },
                update: {},
            });
            categoryId = cat.id;
        }

        const wordCount = content.split(/\s+/).length;
        const readTime = Math.max(1, Math.ceil(wordCount / 200));

        // Update main post data
        await prisma.post.update({
            where: { id },
            data: {
                title,
                slug,
                content,
                excerpt: resolvedExcerpt,
                coverImage,
                status,
                isLocked,
                ...(postPasswordHashUpdate !== undefined && { postPasswordHash: postPasswordHashUpdate }),
                readTime,
                categoryId: categoryId,
                ...(type && { type }),
            },
        });

        // Handle tags
        await prisma.postTag.deleteMany({ where: { postId: id } });
        if (tags && tags.length > 0) {
            for (const t of tags) {
                const tSlug = slugify(t);
                const tag = await prisma.tag.upsert({
                    where: { slug: tSlug },
                    create: { name: t, slug: tSlug },
                    update: {},
                });
                await prisma.postTag.create({ data: { postId: id, tagId: tag.id } });
            }
        }

        const pipelineVal = pipeline || "DRAFT";
        const publishAtVal = publishAt ? new Date(publishAt).toISOString() : null;
        const htbSeasonVal = htbSeason !== undefined && htbSeason !== null ? htbSeason : null;
        const htbStatusVal = htbStatus || null;
        const platformVal = platform || null;
        const machineTypeVal = machineType || null;

        await prisma.$executeRaw`
            UPDATE "Post"
            SET "pipeline" = ${pipelineVal},
                "publishAt" = ${publishAtVal},
                "htbSeason" = ${htbSeasonVal},
                "htbStatus" = ${htbStatusVal},
                "platform" = ${platformVal},
                "machineType" = ${machineTypeVal},
                "updatedAt" = ${new Date().toISOString()}
            WHERE "id" = ${id}
        `;

        const { logActivity } = await import("@/lib/logger");
        await logActivity("UPDATE_POST", `Payload updated: ${slug}`, session.user?.id);

        return NextResponse.json({ data: { id, slug } }, { status: 200 });
    } catch (error) {
        console.error("[PUT_API_CRITICAL_ERROR]:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "An unexpected backend error occurred" },
            { status: 500 }
        );
    }
}

