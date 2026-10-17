"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const BOOT_LOGS = [
    "INITIALIZING 7R00T_KERNEL [v4.0.0-LTS]",
    "CHECKING CRYPTOGRAPHIC ACCELERATORS... [ OK ]",
    "LOADING TACTICAL_INTERFACE... [ OK ]",
    "SYNCHRONIZING CELESTIAL_UPLINK... [ OK ]",
    "ESTABLISHING SECURE_SESSION // ECC-4096",
    "ACCESS_GRANTED: Welcome back, operator.",
];

export function SystemBoot() {
    const [status, setStatus] = useState<"loading" | "complete">("loading");
    const [lines, setLines] = useState<string[]>([]);

    useEffect(() => {
        // Play once per browser session. The inline script in app/layout.tsx adds
        // `booted` to <html> before paint so repeat visits never flash the overlay.
        if (document.documentElement.classList.contains("booted")) {
            setStatus("complete");
            return;
        }
        try {
            sessionStorage.setItem("booted", "1");
        } catch { }

        let currentLine = 0;
        const interval = setInterval(() => {
            if (currentLine < BOOT_LOGS.length) {
                setLines((prev) => [...prev, BOOT_LOGS[currentLine]]);
                currentLine++;
            } else {
                clearInterval(interval);
                setTimeout(() => setStatus("complete"), 800);
            }
        }, 150);

        return () => clearInterval(interval);
    }, []);

    return (
        <AnimatePresence>
            {status === "loading" && (
                <motion.div
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0, scale: 1.1 }}
                    transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
                    className="system-boot fixed inset-0 z-[500] bg-black flex items-center justify-center p-6 sm:p-12 font-mono overflow-hidden"
                >
                    <div className="max-w-md w-full">
                        <div className="space-y-1">
                            {lines.map((line, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ x: -10, opacity: 0 }}
                                    animate={{ x: 0, opacity: 1 }}
                                    className={`text-xs ${i === lines.length - 1 ? "text-[var(--green)] font-bold" : "text-[var(--text-muted)]"}`}
                                >
                                    <span className="opacity-30 mr-2">{">"}</span>
                                    {line}
                                </motion.div>
                            ))}
                            <div className="w-2 h-4 bg-[var(--green)] animate-pulse inline-block align-middle ml-2" />
                        </div>
                    </div>

                    {/* Scanlines & Noise */}
                    <div className="absolute inset-0 pointer-events-none opacity-[0.15] noise-overlay mix-blend-overlay" />
                    <div className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[transparent] via-[var(--green-glow)] to-[transparent] h-full w-full opacity-5 animate-scan" />
                </motion.div>
            )}
        </AnimatePresence>
    );
}
