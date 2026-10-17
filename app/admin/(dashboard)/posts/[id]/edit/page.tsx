import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { EditPostForm } from "./edit-form";

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
    const session = await auth();
    if (!session || (session.user as any).role !== "ADMIN") redirect("/admin/login");

    const { id } = await params;

    const post = await prisma.post.findUnique({
        where: { id },
        include: { category: true, tags: { include: { tag: true } } }
    });

    if (!post) notFound();

    return <EditPostForm post={post as any} />;
}
