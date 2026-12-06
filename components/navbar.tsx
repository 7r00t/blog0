"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, Shield, Globe, Info, Search, Skull, BookOpen } from "lucide-react";
import { usePathname } from "next/navigation";
import { SearchOverlay } from "./search-overlay";

export function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const pathname = usePathname();

    // Close menus when route changes
    useEffect(() => {
        setIsOpen(false);
        setIsSearchOpen(false);
    }, [pathname]);

    // Prevent scrolling when menu is open
    useEffect(() => {
        if (isOpen || isSearchOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
    }, [isOpen, isSearchOpen]);

    const navLinks = [
        { href: "/", label: "Home", icon: <Globe size={14} /> },
        { href: "/blog", label: "Blog", icon: <BookOpen size={14} /> },
        { href: "/writeups", label: "Writeups", icon: <Shield size={14} /> },
        { href: "/pwned", label: "Pwned", icon: <Skull size={14} /> },
        { href: "/about", label: "About", icon: <Info size={14} /> },
    ];

    if (pathname?.startsWith("/admin")) return null;

    return (
        <>
            <nav className="fixed top-0 left-0 right-0 z-[100] border-b border-[var(--border)] bg-[rgba(8,10,15,0.8)] backdrop-blur-xl">
                <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
                    <Link href="/" className="mono font-bold text-[var(--cyan)] text-lg tracking-tight hover:glow-text transition-all flex items-center gap-2">
                        7r00t<span className="cursor-blink text-[var(--green)]">_</span>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden md:flex items-center gap-6 text-sm">
                        {navLinks.map(({ href, label }) => (
                            <Link
                                key={href}
                                href={href}
                                className={`mono transition-colors duration-200 ${pathname === href ? "text-[var(--cyan)]" : "text-[var(--text-muted)] hover:text-[var(--cyan)]"
                                    }`}
                            >
                                {label}
                            </Link>
                        ))}

                        <div className="h-4 w-[1px] bg-[var(--border-subtle)] mx-2" />

                        <button
                            onClick={() => setIsSearchOpen(true)}
                            aria-label="Search"
                            className="p-2 text-[var(--text-muted)] hover:text-[var(--cyan)] transition-colors"
                        >
                            <Search size={18} aria-hidden />
                        </button>

                    </div>

                    {/* Mobile Controls */}
                    <div className="flex items-center gap-4 md:hidden">
                        <button
                            onClick={() => setIsSearchOpen(true)}
                            aria-label="Search"
                            className="text-[var(--cyan)] p-2 hover:bg-[var(--surface-2)] rounded transition-colors"
                        >
                            <Search size={22} aria-hidden />
                        </button>
                        <button
                            onClick={() => setIsOpen(!isOpen)}
                            className="text-[var(--green)] p-2 hover:bg-[var(--surface-2)] rounded transition-colors"
                            aria-label="Toggle menu"
                        >
                            {isOpen ? <X size={24} /> : <Menu size={24} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Menu Overlay */}
                <div className={`fixed inset-0 top-16 bg-[var(--bg)] z-[90] transition-all duration-300 md:hidden ${isOpen ? "opacity-100 visible translate-x-0" : "opacity-0 invisible translate-x-full"
                    }`}>
                    <div className="p-8 space-y-8 flex flex-col h-full">
                        <div className="space-y-4">
                            <p className="mono text-[10px] text-[var(--text-dim)] uppercase tracking-widest">// navigation</p>
                            {navLinks.map(({ href, label, icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className={`flex items-center gap-4 py-4 text-2xl font-bold mono border-b border-[var(--border)] ${pathname === href ? "text-[var(--cyan)]" : "text-white"
                                        }`}
                                >
                                    <span className="text-[var(--cyan)]">{icon}</span>
                                    {label}
                                </Link>
                            ))}
                        </div>

                        <div className="mt-auto pb-12 opacity-50">
                            <p className="mono text-[10px] text-[var(--text-muted)] text-[var(--cyan)]">
                                &gt; AURORA_OS_STABLE_LOADED
                            </p>
                        </div>
                    </div>
                </div>
            </nav>
            <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
        </>
    );
}
