import type { Metadata } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { toCardPost } from "@/lib/post-cards";
import { POST_TYPE_META } from "@/lib/post-types";
import { PostListing } from "@/components/listing/post-listing";
import { SectionHero } from "@/components/listing/section-hero";

export const metadata: Metadata = {
    title: "Writeups",
    description: POST_TYPE_META.WRITEUP.blurb,
    alternates: { canonical: "/writeups" },
};

export default async function WriteupsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
    const { q } = await searchParams;
    const posts = (await getPublishedPosts("WRITEUP")).map(toCardPost);
    const locked = posts.filter((p) => p.isLocked).length;

    return (
        <div className="max-w-6xl mx-auto px-6 pt-28 pb-24">
            <SectionHero
                prompt="ls -la writeups/"
                title="Writeups"
                accent="var(--cyan)"
                description="HackTheBox and CTF machine walkthroughs, from first nmap to root. Active machines stay locked until they retire."
                stats={[
                    { label: "Writeups", value: posts.length },
                    { label: "Locked", value: locked },
                ]}
                aside={{ href: "/pwned", label: "Pwned log" }}
            />
            <PostListing posts={posts} variant="writeup" emptyMessage="No writeups published yet." initialQuery={q?.slice(0, 100)} key={q} />
        </div>
    );
}
