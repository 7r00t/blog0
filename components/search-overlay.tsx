"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Command, Globe, Zap } from "lucide-react";
import { useRouter } from "next/navigation";

interface SearchOverlayProps {
    isOpen: boolean;
    onClose: () => void;
}

export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
    const [query, setQuery] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    useEffect(() => {
        if (isOpen) {
            inputRef.current?.focus();
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
            setQuery("");
        }
    }, [isOpen]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        onClose();
        router.push(`/blog?q=${encodeURIComponent(query.trim())}`);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[1000] bg-[rgba(8,10,15,0.7)] backdrop-blur-[20px] flex flex-col items-center justify-start pt-[15vh] px-6"
                >
                    <button
                        onClick={onClose}
                        className="absolute top-8 right-8 p-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-[var(--cyan)] transition-all"
                    >
                        <X size={24} />
                    </button>

                    <motion.div
                        initial={{ scale: 0.95, y: 20 }}
                        animate={{ scale: 1, y: 0 }}
                        className="w-full max-w-3xl"
                    >
                        <form onSubmit={handleSearch} className="relative group">
                            <div className="absolute left-6 top-1/2 -translate-y-1/2 text-[var(--cyan)] opacity-50 group-focus-within:opacity-100 transition-opacity">
                                <Search size={22} />
                            </div>
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="SEARCH_THE_DATASTORE..."
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                className="w-full h-16 md:h-20 pl-16 pr-24 bg-white/5 border border-white/10 rounded-2xl text-xl md:text-2xl mono text-white placeholder:text-white/20 focus:outline-none focus:border-[var(--cyan)] focus:bg-white/10 transition-all shadow-2xl"
                            />
                            <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[10px] mono text-white/40 uppercase tracking-widest pointer-events-none">
                                <Command size={10} /> Enter to Inject
                            </div>
                        </form>

                        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 opacity-40 group-focus-within:opacity-100 transition-opacity">
                            <div className="p-6 rounded-2xl border border-white/5 bg-white/5">
                                <p className="mono text-[10px] text-[var(--cyan)] mb-4 flex items-center gap-2"><Zap size={10} /> SYSTEM_STATUS</p>
                                <p className="mono text-xs text-white/60">Searching across 184 lab reports, 50+ machines, and tactical intel archives.</p>
                            </div>
                            <div className="p-6 rounded-2xl border border-white/5 bg-white/5">
                                <p className="mono text-[10px] text-[var(--green)] mb-4 flex items-center gap-2"><Globe size={10} /> GLOBAL_INDEX</p>
                                <p className="mono text-xs text-white/60">Live results powered by 7R00T Intelligence Engine v4.0 (Aurora)</p>
                            </div>
                        </div>
                    </motion.div>

                    <footer className="mt-auto mb-12 mono text-[10px] text-white/20 uppercase tracking-[0.4em]">
            // Authorized Personnel Only // Decrypting Discovery System
                    </footer>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
