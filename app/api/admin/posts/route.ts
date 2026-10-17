import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { slugify } from "@/lib/utils";
import bcrypt from "bcryptjs";
import matter from "gray-matter";
import { logActivity } from "@/lib/logger";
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

export async function GET() {
    const posts = await prisma.post.findMany({
        include: { category: true, tags: { include: { tag: true } }, author: { select: { username: true } } },
        orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ data: posts });
}

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session || (session.user as any).role !== "ADMIN") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        let body;
        try {
            body = await req.json();
        } catch (e) {
            console.error("[POST_API_ERROR] Malformed JSON in request body:", e);
            return NextResponse.json({ error: "Malformed JSON" }, { status: 400 });
        }

        // Extract frontmatter if present
        const { data: frontmatter, content: rawContent } = matter(body.content || "");
        const mergedData = { ...body, ...frontmatter, content: rawContent };

        const parsed = PostSchema.safeParse(mergedData);
        if (!parsed.success) {
            const flattened = parsed.error.flatten();
            const errorMsg = Object.entries(flattened.fieldErrors)
                .map(([field, msgs]) => `${field}: ${msgs?.join(", ")}`)
                .join(" | ");
            console.error("[POST_API_ERROR] Validation failed:", flattened);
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

        let baseSlug = slugify(title);
        let slug = baseSlug;

        // Handle slug collisions
        let counter = 1;
        while (await prisma.post.findUnique({ where: { slug } })) {
            slug = `${baseSlug}-${counter}`;
            counter++;
        }

        let postPasswordHash = null;
        if (isLocked && password) { // unlocked posts never get a password
            postPasswordHash = await bcrypt.hash(password, 8);
        }

        // Upsert category
        let categoryId: string | null = null;
        if (category) {
            const cat = await prisma.category.upsert({
                where: { slug: slugify(category) },
                create: { name: category, slug: slugify(category) },
                update: {},
            });
            categoryId = cat.id;
        }

        // Estimate read time (~200 wpm)
        const wordCount = content.split(/\s+/).length;
        const readTime = Math.max(1, Math.ceil(wordCount / 200));

        // Ensure foreign key integrity for Author
        let safeAuthorId = session.user.id;
        const validUser: any[] = await prisma.$queryRaw`SELECT "id" FROM "User" WHERE "email" = ${session.user.email || "admin@dockandroot.com"}`;
        if (validUser && validUser.length > 0) {
            safeAuthorId = validUser[0].id;
        }

        const newPostId = crypto.randomUUID();
        const pipelineVal = pipeline || "DRAFT";
        const publishAtVal = publishAt ? new Date(publishAt).toISOString() : null;
        const htbSeasonVal = htbSeason !== undefined && htbSeason !== null ? htbSeason : null;
        const htbStatusVal = htbStatus || null;
        const platformVal = platform || null;
        const machineTypeVal = machineType || null;
        const now = new Date().toISOString();

        // Perform raw SQL insert via executeRaw to handle parameters safely
        // SQLite uses ? for parameters, but Prisma uses $1, $2 or template literals
        await prisma.$executeRaw`
            INSERT INTO "Post" (
                "id", "title", "slug", "content", "excerpt", "coverImage", 
                "status", "isLocked", "postPasswordHash", "readTime", 
                "authorId", "categoryId", "pipeline", "publishAt", 
                "htbSeason", "htbStatus", "platform", "machineType", "type",
                "createdAt", "updatedAt"
            ) VALUES (
                ${newPostId}, ${title}, ${slug}, ${content}, ${resolvedExcerpt}, ${coverImage || null},
                ${status}, ${isLocked ? 1 : 0}, ${postPasswordHash}, ${readTime},
                ${safeAuthorId}, ${categoryId}, ${pipelineVal}, ${publishAtVal},
                ${htbSeasonVal}, ${htbStatusVal}, ${platformVal}, ${machineTypeVal}, ${type ?? "WRITEUP"},
                ${now}, ${now}
            )
        `;

        // Handle tags via raw SQL
        if (tags && tags.length > 0) {
            for (const t of tags) {
                const tSlug = slugify(t);
                let tagId: string;
                const existingTags: any[] = await prisma.$queryRaw`SELECT "id" FROM "Tag" WHERE "slug" = ${tSlug}`;
                if (existingTags.length > 0) {
                    tagId = existingTags[0].id;
                } else {
                    tagId = crypto.randomUUID();
                    await prisma.$executeRaw`INSERT INTO "Tag" ("id", "name", "slug") VALUES (${tagId}, ${t}, ${tSlug})`;
                }
                await prisma.$executeRaw`INSERT INTO "PostTag" ("postId", "tagId") VALUES (${newPostId}, ${tagId})`;
            }
        }

        const resData = { id: newPostId, slug };
        await logActivity("CREATE_POST", `New payload injected: ${resData.slug}`, session?.user?.id);

        return NextResponse.json({ data: resData }, { status: 201 });
    } catch (error) {
        console.error("[POST_API_CRITICAL_ERROR]:", error);
        return NextResponse.json(
            { error: error instanceof Error ? error.message : "An unexpected backend error occurred" },
            { status: 500 }
        );
    }
}

