"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard, MessageSquare, BarChart2, User, Settings, Menu, X, LogOut,
    DollarSign, RefreshCw, Radio, Award, Timer, Heart, Mail, ExternalLink, Plus, FileText, BookOpen, ChevronDown,
} from "lucide-react";
import { signOut } from "next-auth/react";

type NavLink = { href: string; label: string; icon: React.ReactNode };

const GROUPS: { title: string; links: NavLink[] }[] = [
    {
        title: "Content",
        links: [
            { href: "/admin", label: "Dashboard", icon: <LayoutDashboard size={16} /> },
            { href: "/admin/comments", label: "Comments", icon: <MessageSquare size={16} /> },
            { href: "/admin/currently-hacking", label: "Currently hacking", icon: <Radio size={16} /> },
            { href: "/admin/certifications", label: "Certifications", icon: <Award size={16} /> },
        ],
    },
    {
        title: "Insights",
        links: [{ href: "/admin/analytics", label: "Analytics", icon: <BarChart2 size={16} /> }],
    },
    {
        title: "Integrations",
        links: [
            { href: "/admin/notion", label: "Notion sync", icon: <RefreshCw size={16} /> },
            { href: "/admin/automation", label: "Automation", icon: <Timer size={16} /> },
            { href: "/admin/email", label: "Email", icon: <Mail size={16} /> },
        ],
    },
    {
        title: "Support",
        links: [
            { href: "/admin/support", label: "Support box", icon: <Heart size={16} /> },
            { href: "/admin/transactions", label: "Transactions", icon: <DollarSign size={16} /> },
        ],
    },
    {
        title: "Settings",
        links: [
            { href: "/admin/users", label: "Account", icon: <User size={16} /> },
            { href: "/admin/config", label: "Site settings", icon: <Settings size={16} /> },
        ],
    },
];

// "Posts" covers the dashboard and the post editor pages.
function isActive(href: string, pathname: string) {
    if (href === "/admin") return pathname === "/admin" || pathname.startsWith("/admin/posts");
    return pathname === href || pathname.startsWith(`${href}/`);
}

function NewPostMenu() {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                className="w-full flex items-center justify-center gap-2 h-9 rounded-md bg-[var(--text)] text-[var(--bg)] text-sm font-medium hover:opacity-90 transition-opacity"
            >
                <Plus size={16} /> New post <ChevronDown size={14} className="opacity-60" />
            </button>
            {open && (
                <div className="absolute left-0 right-0 mt-1 z-20 rounded-md border border-[var(--border)] bg-[var(--surface-2)] p-1 shadow-xl shadow-black/40">
                    <Link href="/admin/posts/new?type=WRITEUP" className="flex items-start gap-2.5 rounded px-2.5 py-2 hover:bg-white/5">
                        <FileText size={16} className="mt-0.5 text-[var(--text-muted)]" />
                        <span>
                            <span className="block text-sm">Writeup</span>
                            <span className="block text-xs text-[var(--text-dim)]">Box / CTF walkthrough</span>
                        </span>
                    </Link>
                    <Link href="/admin/posts/new?type=ARTICLE" className="flex items-start gap-2.5 rounded px-2.5 py-2 hover:bg-white/5">
                        <BookOpen size={16} className="mt-0.5 text-[var(--text-muted)]" />
                        <span>
                            <span className="block text-sm">Article</span>
                            <span className="block text-xs text-[var(--text-dim)]">Blog post</span>
                        </span>
                    </Link>
                </div>
            )}
        </div>
    );
}

export function AdminSidebar({ email }: { email?: string | null }) {
    const [isOpen, setIsOpen] = useState(false);
    const pathname = usePathname();
    // Any click on a link inside the drawer navigates, so close it then.
    const closeOnLink = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest("a")) setIsOpen(false);
    };

    return (
        <>
            {/* Mobile top bar */}
            <header className="lg:hidden fixed top-0 inset-x-0 h-14 bg-[var(--surface)] border-b border-[var(--border-subtle)] flex items-center justify-between px-4 z-[60]">
                <Link href="/admin" className="text-sm font-semibold">
                    7r00t <span className="text-[var(--text-dim)] font-normal">admin</span>
                </Link>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    aria-label={isOpen ? "Close menu" : "Open menu"}
                    className="p-2 -mr-2 text-[var(--text-muted)] hover:text-[var(--text)]"
                >
                    {isOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </header>

            {isOpen && <div className="fixed inset-0 bg-black/60 z-[55] lg:hidden" onClick={() => setIsOpen(false)} />}

            <aside
                onClick={closeOnLink}
                className={`fixed inset-y-0 left-0 w-60 bg-[var(--surface)] border-r border-[var(--border-subtle)] z-[56] flex flex-col transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
            >
                <div className="h-14 px-4 flex items-center gap-2 border-b border-[var(--border-subtle)] shrink-0">
                    <span className="w-6 h-6 rounded-md bg-[var(--green)] text-black text-[11px] font-bold flex items-center justify-center">7r</span>
                    <span className="text-sm font-semibold">7r00t</span>
                    <span className="text-sm text-[var(--text-dim)]">admin</span>
                </div>

                <div className="p-3 shrink-0">
                    <NewPostMenu />
                </div>

                <nav className="flex-1 overflow-y-auto px-3 pb-3 space-y-5">
                    {GROUPS.map((group) => (
                        <div key={group.title}>
                            <p className="px-2.5 mb-1 text-xs font-medium text-[var(--text-dim)]">{group.title}</p>
                            <ul className="space-y-0.5">
                                {group.links.map((link) => {
                                    const active = isActive(link.href, pathname ?? "");
                                    return (
                                        <li key={link.href}>
                                            <Link
                                                href={link.href}
                                                aria-current={active ? "page" : undefined}
                                                className={`flex items-center gap-2.5 h-8 px-2.5 rounded-md text-sm transition-colors ${active
                                                    ? "bg-white/[0.07] text-[var(--text)] font-medium"
                                                    : "text-[var(--text-muted)] hover:bg-white/[0.04] hover:text-[var(--text)]"
                                                    }`}
                                            >
                                                <span className={active ? "text-[var(--green)]" : "text-[var(--text-dim)]"}>{link.icon}</span>
                                                {link.label}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </nav>

                <div className="border-t border-[var(--border-subtle)] p-3 space-y-1 shrink-0">
                    <a
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 h-8 px-2.5 rounded-md text-sm text-[var(--text-muted)] hover:bg-white/[0.04] hover:text-[var(--text)] transition-colors"
                    >
                        <ExternalLink size={16} className="text-[var(--text-dim)]" /> View site
                    </a>
                    <div className="flex items-center gap-2 px-2.5 pt-2">
                        <span className="w-7 h-7 shrink-0 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-xs font-medium text-[var(--text-muted)]">
                            {(email ?? "a").slice(0, 1).toUpperCase()}
                        </span>
                        <span className="flex-1 min-w-0 truncate text-xs text-[var(--text-muted)]" title={email ?? undefined}>
                            {email ?? "admin"}
                        </span>
                        <button
                            onClick={() => signOut({ callbackUrl: "/" })}
                            title="Log out"
                            aria-label="Log out"
                            className="p-1.5 rounded-md text-[var(--text-dim)] hover:text-[var(--red)] hover:bg-white/[0.04] transition-colors"
                        >
                            <LogOut size={16} />
                        </button>
                    </div>
                </div>
            </aside>
        </>
    );
}
