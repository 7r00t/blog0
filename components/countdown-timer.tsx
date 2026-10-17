"use client";

import { useState, useEffect } from "react";
import { Clock } from "lucide-react";

export function CountdownTimer({ expiresAt }: { expiresAt: string | Date }) {
    const [timeLeft, setTimeLeft] = useState<string>("Calculating...");

    useEffect(() => {
        const expirationDate = new Date(expiresAt).getTime();

        const updateTimer = () => {
            const now = new Date().getTime();
            const distance = expirationDate - now;

            if (distance <= 0) {
                setTimeLeft("EXPIRED");
                // The moment the timer hits exactly zero, trigger a hard page 
                // reload so the server returns the persistent 404/EXPIRED screen,
                // completely wiping the post content from the DOM.
                if (typeof window !== "undefined") {
                    setTimeout(() => {
                        window.location.reload();
                    }, 1000);
                }
                return;
            }

            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            if (days > 0) {
                setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
            } else {
                setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 1000);

        return () => clearInterval(interval);
    }, [expiresAt]);

    return (
        <span className="mono text-xs md:text-sm font-black bg-black text-white px-4 py-1.5 md:py-2 rounded shadow-[0_0_15px_rgba(0,0,0,0.5)] border-2 border-[var(--red)] flex items-center justify-center gap-2 ml-2 tracking-widest whitespace-nowrap">
            <Clock size={16} className="animate-pulse text-[var(--red)]" />
            ACCESS EXPIRES IN: <span className="text-[var(--red)]">{timeLeft}</span>
        </span>
    );
}
