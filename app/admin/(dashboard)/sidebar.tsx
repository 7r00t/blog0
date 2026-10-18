"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    LayoutDashboard, FileText, Globe, MessageSquare,
    BarChart2, Users, Database, Shield, Menu, X, LogOut, DollarSign, RefreshCw, BookOpen, Radio, Award, Timer, Heart, Mail
} from "lucide-react";
import { signOut } from "next-auth/react";

export function AdminSidebar({ email }: { email?: string | null }) {
    const [isOpen, setIsOpen] = useState(false);
    const pathname = usePathname();

    // Close on mobile when navigation happens
    useEffect(() => {
        setIsOpen(false);
    }, [pathname]);

    const links = [
        { href: "/admin", label: "Dashboard", icon: <LayoutDashboard size={14} /> },
        { href: "/admin/transactions", label: "Transactions", icon: <DollarSign size={14} /> },
        { href: "/admin/support", label: "Support Box", icon: <Heart size={14} /> },
        { href: "/admin/posts/new?type=WRITEUP", label: "New Writeup", icon: <FileText size={14} /> },
        { href: "/admin/posts/new?type=ARTICLE", label: "New Article", icon: <BookOpen size={14} /> },
        { href: "/admin/currently-hacking", label: "Currently Hacking", icon: <Radio size={14} /> },
        { href: "/admin/certifications", label: "Certifications", icon: <Award size={14} /> },
        { href: "/admin/notion", label: "Notion Sync", icon: <RefreshCw size={14} /> },
        { href: "/admin/automation", label: "Automation", icon: <Timer size={14} /> },
        { href: "/admin/email", label: "Email", icon: <Mail size={14} /> },
        { href: "/admin/comments", label: "Moderation", icon: <MessageSquare size={14} /> },
        { href: "/admin/analytics", label: "Analytics", icon: <BarChart2 size={14} /> },
        { href: "/admin/users", label: "Identity", icon: <Users size={14} /> },
        { href: "/admin/config", label: "Configuration", icon: <Database size={14} /> },
    ];

    return (
        <>
            {/* Mobile Header */}
            <header className="xl:hidden fixed top-0 left-0 right-0 h-14 bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-between px-4 z-[60]">
                <Link href="/admin" className="mono font-bold text-[var(--green)] flex items-center gap-2">
                    <Shield size={16} /> ADMIN_OS
                </Link>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="p-2 text-[var(--text-muted)] hover:text-[var(--green)]"
                >
                    {isOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </header>

            {/* Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[55] xl:hidden"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 w-64 bg-[var(--surface)] border-r border-[var(--border)] z-[56] transition-transform duration-300 xl:translate-x-0 xl:static xl:flex xl:flex-col ${isOpen ? "translate-x-0" : "-translate-x-full"
                }`}>
                <div className="p-6 border-b border-[var(--border)] hidden xl:block">
                    <h1 className="text-xl font-bold mono text-[var(--green)] flex items-center gap-2">
                        <Shield size={18} className="cursor-blink" /> Admin Console
                    </h1>
                    <p className="mono text-[10px] text-[var(--text-dim)] mt-2 truncate">
                        // {email || "root@system"}
                    </p>
                </div>

                <div className="p-6 border-b border-[var(--border)] xl:hidden mt-14">
                    <p className="mono text-[10px] text-[var(--text-dim)] uppercase tracking-widest">Operator</p>
                    <p className="mono text-xs text-white truncate font-bold mt-1">{email || "root"}</p>
                </div>

                <nav className="flex-1 p-4 space-y-2 mono text-sm overflow-y-auto">
                    {links.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded transition-all ${pathname === link.href
                                ? "bg-[rgba(0,255,65,0.05)] text-[var(--green)] border border-[var(--green)]"
                                : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--green)] border border-transparent"
                                }`}
                        >
                            {link.icon} {link.label}
                        </Link>
                    ))}

                    <div className="pt-4 mt-4 border-t border-[var(--border)]">
                        <Link
                            href="/blog"
                            target="_blank"
                            className="flex items-center gap-3 px-4 py-2.5 text-[var(--text-dim)] hover:text-[var(--green)] transition-all"
                        >
                            <Globe size={14} /> View Production ↗
                        </Link>
                    </div>
                </nav>

                <div className="px-6 py-4 mx-4 mb-4 rounded-lg bg-[rgba(0,255,102,0.03)] border border-[rgba(0,255,102,0.1)] space-y-3">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-[var(--green)] animate-pulse" />
                        <span className="mono text-[10px] font-black text-[var(--green)] uppercase tracking-widest">System_Updates</span>
                    </div>
                    <ul className="space-y-2 mono text-[9px] text-[var(--text-dim)]">
                        <li className="flex gap-2">
                            <span className="text-[var(--green)]">+</span>
                            <span>Fin_Ops LEDGER ONLINE</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="text-[var(--green)]">+</span>
                            <span>HACKER_ID AUTH v1.0</span>
                        </li>
                    </ul>
                </div>

                <div className="p-6 border-t border-[var(--border)]">
                    <button
                        onClick={() => signOut({ callbackUrl: "/" })}
                        className="w-full flex items-center justify-center gap-2 p-3 bg-[rgba(255,64,64,0.1)] text-[var(--red)] border border-[rgba(255,64,64,0.2)] rounded mono text-xs font-bold hover:bg-[var(--red)] hover:text-black transition-all"
                    >
                        <LogOut size={14} /> LOGOUT
                    </button>
                </div>
            </aside>
        </>
    );
}
