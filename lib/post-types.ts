export const POST_TYPES = ["WRITEUP", "ARTICLE"] as const;
export type PostType = (typeof POST_TYPES)[number];

export const POST_TYPE_META: Record<PostType, { label: string; plural: string; href: string; blurb: string }> = {
    WRITEUP: {
        label: "Writeup",
        plural: "Writeups",
        href: "/writeups",
        blurb: "CTF & HackTheBox machine walkthroughs — recon to root.",
    },
    ARTICLE: {
        label: "Article",
        plural: "Blog",
        href: "/blog",
        blurb: "Research, tooling, opinions and lessons from the field.",
    },
};

// Accepts loose labels too, e.g. Notion's "📝 HTB Writeup" or "Blog post".
export function toPostType(value: unknown): PostType | null {
    const v = String(value ?? "").trim().toUpperCase();
    if (/WRITE-?UP|WALKTHROUGH|\bCTF\b/.test(v)) return "WRITEUP";
    if (/ARTICLE|\bBLOG\b|\bPOST\b|RESEARCH/.test(v)) return "ARTICLE";
    return null;
}
