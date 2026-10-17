import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedPosts } from "@/lib/posts";
import { toCardPost } from "@/lib/post-cards";
import { POST_TYPE_META } from "@/lib/post-types";
import { PostListing } from "@/components/listing/post-listing";
import { SectionHero } from "@/components/listing/section-hero";

export const metadata: Metadata = {
    title: "Blog",
    description: POST_TYPE_META.ARTICLE.blurb,
    alternates: { canonical: "/blog" },
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
    const { q } = await searchParams;
    const posts = (await getPublishedPosts("ARTICLE")).map(toCardPost);

    return (
        <div className="max-w-6xl mx-auto px-6 pt-28 pb-24">
            <SectionHero
                prompt="cat blog/*.md"
                title="Blog"
                accent="var(--green)"
                description="Research notes, tooling deep-dives, opinions and lessons from the field — everything that isn't a box walkthrough."
                aside={{ href: "/writeups", label: "Looking for writeups?" }}
            />
            <PostListing
                posts={posts}
                variant="article"
                initialQuery={q?.slice(0, 100)}
                key={q}
                emptyMessage={
                    <>
                        No articles yet — the first one is on its way.{" "}
                        <Link href="/writeups" className="text-[var(--cyan)] hover:underline">Browse the writeups</Link> meanwhile.
                    </>
                }
            />
        </div>
    );
}
