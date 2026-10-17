import { toPostType } from "@/lib/post-types";
import { NewPostForm } from "./new-post-form";

export default async function NewPostPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
    const { type } = await searchParams;
    return <NewPostForm key={type ?? "default"} initialType={toPostType(type) ?? "WRITEUP"} />;
}
