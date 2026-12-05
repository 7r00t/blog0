"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";
import { useTheme } from "@/components/theme-provider";
import { Settings, Moon, Sun, ArrowUp, Zap, HelpCircle } from "lucide-react";

export function AuroraMenu() {
    const [isOpen, setIsOpen] = useState(false);
    const { theme, setTheme } = useTheme();
    const pathname = usePathname();

    const toggleScroll = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        setIsOpen(false);
    };

    const toggleTheme = () => {
        setTheme(theme === "dark" ? "light" : "dark");
        setIsOpen(false);
    };

    const boostUI = () => {
        const scan = document.createElement("div");
        scan.className = "fixed inset-0 z-[300] pointer-events-none bg-gradient-to-b from-transparent via-[var(--cyan-glow)] to-transparent h-2 opacity-50";
        scan.style.top = "-100%";
        scan.style.transition = "top 1s linear";
        document.body.appendChild(scan);

        setTimeout(() => {
            scan.style.top = "100%";
        }, 50);

        setTimeout(() => {
            document.body.removeChild(scan);
        }, 1100);

        setIsOpen(false);
    };

    const openGuide = () => {
        window.location.href = "/about";
        setIsOpen(false);
    };

    const menuItems = [
        { icon: <ArrowUp size={16} />, label: "SCROLL_TOP", action: toggleScroll },
        { icon: theme === "dark" ? <Sun size={16} /> : <Moon size={16} />, label: theme === "dark" ? "LIGHT_MODE" : "DARK_MODE", action: toggleTheme },
        { icon: <Zap size={16} />, label: "BOOST_UI", action: boostUI },
        { icon: <HelpCircle size={16} />, label: "CORE_GUIDE", action: openGuide },
    ];

    // The admin has its own navigation; this floating site menu would sit on top of it.
    if (pathname?.startsWith("/admin")) return null;

    return (
        <div className="fixed bottom-8 right-8 z-[200]">
            <AnimatePresence>
                {isOpen && (
                    <div className="flex flex-col gap-3 mb-4 items-end">
                        {menuItems.map((item, i) => (
                            <motion.button
                                key={item.label}
                                initial={{ opacity: 0, x: 20, scale: 0.8 }}
                                animate={{ opacity: 1, x: 0, scale: 1 }}
                                exit={{ opacity: 0, x: 20, scale: 0.8 }}
                                transition={{ delay: i * 0.05 }}
                                onClick={item.action}
                                className="flex items-center gap-3 px-4 py-2 bg-[rgba(12,14,20,0.8)] backdrop-blur-xl border border-white/10 rounded-full text-[var(--cyan)] hover:bg-[var(--cyan)] hover:text-black transition-all group scale-90"
                            >
                                <span className="mono text-[10px] font-bold tracking-widest opacity-0 group-hover:opacity-100 transition-all">{item.label}</span>
                                {item.icon}
                            </motion.button>
                        ))}
                    </div>
                )}
            </AnimatePresence>

            <motion.button
                whileHover={{ scale: 1.1, rotate: 15 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(!isOpen)}
                className={`p-4 rounded-full shadow-2xl transition-all duration-500 flex items-center justify-center ${isOpen
                    ? "bg-[var(--cyan)] text-black"
                    : "bg-[rgba(12,14,20,0.8)] text-[var(--cyan)] border border-[var(--cyan-glow)] backdrop-blur-xl shadow-[0_0_20px_var(--cyan-glow)]"
                    }`}
            >
                <Settings className={isOpen ? "animate-spin-slow" : ""} />
            </motion.button>
        </div>
    );
}
