"use client";

import { useTransition } from "react";
import { togglePostStatus, togglePostLock, setPostType, setFeaturedPost } from "./actions";
import { Lock, Unlock, Star } from "lucide-react";

// Quiet pill: neutral by default, a coloured dot carries the meaning.
const PILL =
    "inline-flex items-center gap-1.5 h-6 px-2 rounded-md border border-[var(--border)] text-xs text-[var(--text-muted)] whitespace-nowrap transition-colors hover:border-white/20 hover:text-[var(--text)] disabled:opacity-50";

function Dot({ color }: { color: string }) {
    return <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} aria-hidden />;
}

export function FeaturedToggleButton({ id, isFeatured, isPublished }: { id: string, isFeatured: boolean, isPublished: boolean }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            onClick={() => startTransition(() => { setFeaturedPost(isFeatured ? null : id) })}
            disabled={isPending || (!isPublished && !isFeatured)}
            title={isFeatured ? "Featured on the homepage. Click to unpin." : isPublished ? "Pin to the homepage Featured slot." : "Publish first to feature it."}
            aria-label={isFeatured ? "Unpin from homepage" : "Feature on homepage"}
            className={`p-1 rounded-md transition-colors disabled:opacity-30 ${isFeatured ? "text-[#facc15]" : "text-[var(--text-dim)] hover:text-[#facc15]"}`}
        >
            <Star size={15} fill={isFeatured ? "currentColor" : "none"} />
        </button>
    );
}

export function TypeToggleButton({ id, type }: { id: string, type: string }) {
    const [isPending, startTransition] = useTransition();
    const isArticle = type === "ARTICLE";

    return (
        <button
            onClick={() => startTransition(() => { setPostType(id, isArticle ? "WRITEUP" : "ARTICLE") })}
            disabled={isPending}
            title={`This is ${isArticle ? "an article" : "a writeup"}. Click to move it to ${isArticle ? "Writeups" : "the Blog"}.`}
            className={PILL}
        >
            {isArticle ? "Article" : "Writeup"}
        </button>
    );
}

export function StatusToggleButton({ id, currentStatus }: { id: string, currentStatus: string }) {
    const [isPending, startTransition] = useTransition();
    const published = currentStatus === "PUBLISHED";

    return (
        <button
            onClick={() => startTransition(() => { togglePostStatus(id, currentStatus) })}
            disabled={isPending}
            title={published ? "Published. Click to move back to drafts." : "Draft. Click to publish."}
            className={PILL}
        >
            <Dot color={published ? "var(--green)" : "var(--text-dim)"} />
            {published ? "Published" : currentStatus === "DRAFT" ? "Draft" : currentStatus.charAt(0) + currentStatus.slice(1).toLowerCase()}
        </button>
    );
}

export function LockToggleButton({ id, isLocked, autoLocked = false }: { id: string, isLocked: boolean, autoLocked?: boolean }) {
    const [isPending, startTransition] = useTransition();

    // ACTIVE-machine writeup with the switch off: the public still sees it locked.
    if (autoLocked && !isLocked) {
        return (
            <span
                title="Locked automatically because the machine is ACTIVE. It unlocks when the writeup is marked RETIRED."
                className={`${PILL} cursor-help text-[var(--orange)] hover:text-[var(--orange)]`}
            >
                <Lock size={12} /> Locked · active box
            </span>
        );
    }

    return (
        <button
            onClick={() => startTransition(() => { togglePostLock(id, isLocked) })}
            disabled={isPending}
            title={isLocked ? "Locked. Click to make it public." : "Public. Click to lock it."}
            className={`${PILL} ${isLocked ? "text-[var(--orange)] hover:text-[var(--orange)]" : ""}`}
        >
            {isLocked ? <Lock size={12} /> : <Unlock size={12} className="opacity-60" />}
            {isLocked ? "Locked" : "Public"}
        </button>
    );
}
