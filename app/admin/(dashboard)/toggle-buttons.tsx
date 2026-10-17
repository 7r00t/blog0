"use client";

import { useTransition } from "react";
import { togglePostStatus, togglePostLock, setPostType, setFeaturedPost } from "./actions";
import { Lock, Unlock, Eye, EyeOff, BookOpen, Terminal, Star } from "lucide-react";

export function FeaturedToggleButton({ id, isFeatured, isPublished }: { id: string, isFeatured: boolean, isPublished: boolean }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            onClick={() => startTransition(() => { setFeaturedPost(isFeatured ? null : id) })}
            disabled={isPending || (!isPublished && !isFeatured)}
            title={isFeatured ? "Featured on the homepage. Click to unpin." : isPublished ? "Pin to the homepage Featured slot." : "Publish first to feature it."}
            aria-label={isFeatured ? "Unpin from homepage" : "Feature on homepage"}
            className={`p-1.5 rounded border transition-colors disabled:opacity-30 ${isFeatured
                ? "text-[#facc15] border-[rgba(250,204,21,0.4)] bg-[rgba(250,204,21,0.1)]"
                : "text-[var(--text-dim)] border-transparent hover:text-[#facc15] hover:border-[rgba(250,204,21,0.3)]"
                }`}
        >
            <Star size={13} fill={isFeatured ? "currentColor" : "none"} />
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
            className={`mono text-xs px-2 py-1 rounded flex items-center gap-1.5 transition-colors disabled:opacity-50 border ${isArticle
                ? "bg-[rgba(168,85,247,0.1)] text-[var(--purple)] border-[rgba(168,85,247,0.3)] hover:bg-[rgba(168,85,247,0.2)]"
                : "bg-[rgba(0,245,255,0.06)] text-[var(--cyan)] border-[rgba(0,245,255,0.2)] hover:bg-[rgba(0,245,255,0.15)]"
                }`}
        >
            {isArticle ? <BookOpen size={12} /> : <Terminal size={12} />}
            {isArticle ? "ARTICLE" : "WRITEUP"}
        </button>
    );
}

export function StatusToggleButton({ id, currentStatus }: { id: string, currentStatus: string }) {
    const [isPending, startTransition] = useTransition();

    return (
        <button
            onClick={() => startTransition(() => { togglePostStatus(id, currentStatus) })}
            disabled={isPending}
            title={`Current: ${currentStatus}. Click to toggle.`}
            className={`mono text-xs px-2 py-1 rounded flex items-center gap-1.5 transition-colors disabled:opacity-50 ${currentStatus === "PUBLISHED"
                ? "bg-[rgba(0,255,65,0.1)] text-[var(--green)] hover:bg-[rgba(0,255,65,0.2)] border border-[rgba(0,255,65,0.2)]"
                : "bg-[rgba(255,140,0,0.1)] text-[var(--orange)] hover:bg-[rgba(255,140,0,0.2)] border border-[rgba(255,140,0,0.2)]"
                }`}
        >
            {currentStatus === "PUBLISHED" ? <Eye size={12} /> : <EyeOff size={12} />}
            {currentStatus}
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
                className="mono text-xs px-2 py-1 rounded flex items-center gap-1.5 border bg-[rgba(255,140,0,0.08)] text-[var(--orange)] border-[rgba(255,140,0,0.3)] cursor-help"
            >
                <Lock size={12} /> AUTO · ACTIVE
            </span>
        );
    }

    return (
        <button
            onClick={() => startTransition(() => { togglePostLock(id, isLocked) })}
            disabled={isPending}
            title={isLocked ? "Writeup is locked. Click to unlock." : "Writeup is public. Click to lock."}
            className={`mono text-xs px-2 py-1 rounded flex items-center gap-1.5 transition-colors disabled:opacity-50 ${isLocked
                ? "bg-[rgba(255,64,64,0.1)] text-[var(--red)] hover:bg-[rgba(255,64,64,0.2)] border border-[rgba(255,64,64,0.2)]"
                : "bg-[rgba(0,245,255,0.1)] text-[var(--cyan)] hover:bg-[rgba(0,245,255,0.2)] border border-[rgba(0,245,255,0.2)]"
                }`}
        >
            {isLocked ? <Lock size={12} /> : <Unlock size={12} />}
            {isLocked ? "LOCKED" : "UNLOCKED"}
        </button>
    );
}
