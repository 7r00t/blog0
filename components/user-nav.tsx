"use client";

import { signOut, useSession } from "next-auth/react";
import {
    User, Settings, LogOut, Shield, ChevronDown,
    Trophy, Terminal
} from "lucide-react";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import Image from "next/image";

export function UserNav() {
    const { data: session } = useSession();
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    if (!session?.user) return null;

    const isAdmin = (session.user as any).role === "ADMIN";

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 p-1 pr-2 rounded-full glass border border-[var(--border)] hover:border-[var(--cyan)] transition-all group"
            >
                <div className="w-8 h-8 rounded-full overflow-hidden border border-[var(--border)] group-hover:border-[var(--cyan)] transition-colors relative bg-[var(--surface-2)]">
                    {session.user.image ? (
                        <Image
                            src={session.user.image}
                            alt={session.user.name || "Hacker"}
                            fill
                            className="object-cover"
                        />
                    ) : (
                        <User className="w-full h-full p-1.5 text-[var(--text-muted)]" />
                    )}
                </div>
                <div className="hidden sm:block text-left">
                    <p className="mono text-[10px] font-bold text-white leading-none truncate max-w-[80px]">
                        {session.user.name?.split(' ')[0] || "HACKER"}
                    </p>
                    <p className="mono text-[8px] text-[var(--cyan)] uppercase tracking-tighter opacity-70">
                        {isAdmin ? "ROOT_ACCESS" : "LVL_1_GAUEST"}
                    </p>
                </div>
                <ChevronDown size={12} className={`text-[var(--text-muted)] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute right-0 mt-3 w-56 glass border border-[var(--border)] rounded-xl shadow-[0_10px_30px_rgba(0,0,0,0.5)] z-[110] p-2 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="px-3 py-3 border-b border-[var(--border-subtle)] mb-2">
                        <p className="mono text-[9px] text-[var(--text-dim)] uppercase tracking-widest mb-1">Authenticed_As</p>
                        <p className="mono text-sm font-bold text-white truncate">{session.user.email}</p>
                    </div>

                    <div className="space-y-1">
                        {isAdmin && (
                            <Link
                                href="/admin"
                                className="flex items-center gap-3 px-3 py-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--green)] hover:bg-[rgba(0,255,65,0.05)] transition-all mono text-xs"
                                onClick={() => setIsOpen(false)}
                            >
                                <Shield size={14} /> $ sudo_console
                            </Link>
                        )}

                        <Link
                            href="/profile"
                            className="flex items-center gap-3 px-3 py-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--cyan)] hover:bg-[rgba(0,245,255,0.05)] transition-all mono text-xs"
                            onClick={() => setIsOpen(false)}
                        >
                            <Terminal size={14} /> Hacker_Profile
                        </Link>

                        <button
                            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--red)] hover:bg-[rgba(255,64,64,0.05)] transition-all mono text-xs"
                            onClick={() => {
                                setIsOpen(false);
                                signOut({ callbackUrl: "/" });
                            }}
                        >
                            <LogOut size={14} /> Terminate_Session
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
