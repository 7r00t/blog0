"use client";

import { useState, useEffect } from "react";

export function TypewriterText({ strings }: { strings: string[] }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [displayText, setDisplayText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (!strings || strings.length === 0) return;
        const current = strings[currentIndex];
        if (!current) return;

        const timeout = setTimeout(
            () => {
                if (!isDeleting) {
                    setDisplayText(current.slice(0, displayText.length + 1));
                    if (displayText.length === current.length) {
                        setTimeout(() => setIsDeleting(true), 1500);
                    }
                } else {
                    setDisplayText(current.slice(0, displayText.length - 1));
                    if (displayText.length === 0) {
                        setIsDeleting(false);
                        setCurrentIndex((i) => (i + 1) % strings.length);
                    }
                }
            },
            isDeleting ? 40 : 80
        );
        return () => clearTimeout(timeout);
    }, [displayText, isDeleting, currentIndex, strings]);

    return (
        <span className="text-[var(--green)]">
            {displayText}
            <span className="cursor-blink">|</span>
        </span>
    );
}
