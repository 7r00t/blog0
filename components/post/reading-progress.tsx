"use client";

import { useEffect, useRef } from "react";

export function ReadingProgress({ targetId }: { targetId: string }) {
    const barRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const target = document.getElementById(targetId);
        if (!target) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const rect = target.getBoundingClientRect();
            const total = rect.height - window.innerHeight;
            const progress = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
            if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            cancelAnimationFrame(frame);
        };
    }, [targetId]);

    return (
        <div className="fixed top-16 left-0 right-0 h-[2px] z-[99] pointer-events-none" aria-hidden>
            <div
                ref={barRef}
                className="h-full origin-left bg-gradient-to-r from-[var(--green)] to-[var(--cyan)] shadow-[0_0_8px_var(--cyan)]"
                style={{ transform: "scaleX(0)" }}
            />
        </div>
    );
}
