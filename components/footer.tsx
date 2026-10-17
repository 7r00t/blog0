"use client";

import { usePathname } from "next/navigation";
import { GitBranch, MessageSquare, Briefcase, ShieldCheck, Terminal, Radio, Rss } from "lucide-react";

export function Footer() {
    const pathname = usePathname();

    if (pathname?.startsWith("/admin")) return null;

    return (
        <footer className="border-t border-[rgba(255,255,255,0.05)] mt-32 relative overflow-hidden bg-[rgba(0,10,20,0.5)] backdrop-blur-md">
            {/* Tactical Grid Background for Footer */}
            <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(var(--cyan) 0.5px, transparent 0.5px)', backgroundSize: '24px 24px' }} />

            <div className="max-w-7xl mx-auto px-6 py-16 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-12 md:gap-8">
                    {/* Copyright Section */}
                    <div className="flex flex-col items-center md:items-start gap-4 order-2 md:order-1">
                        <div className="flex items-center gap-2">
                            <Terminal size={14} className="text-[var(--green)]" />
                            <p className="mono font-black text-xs uppercase tracking-widest text-[#fff]">
                                7r00t <span className="text-[rgba(255,255,255,0.3)]">© {new Date().getFullYear()}</span>
                            </p>
                        </div>
                        <p className="mono text-[8px] text-[var(--text-muted)] uppercase tracking-widest opacity-50">
                            All research bitstreams are explicitly protected.
                        </p>
                    </div>

                    {/* Tactical Links Section */}
                    <div className="flex flex-wrap items-center justify-center gap-6 order-1 md:order-2">
                        <a href="https://github.com/7r00t" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] hover:text-white transition-all">
                            <GitBranch size={14} className="group-hover:text-[var(--green)] transition-all" />
                            <span className="hidden sm:inline">GitHub</span>
                        </a>
                        <a href="https://twitter.com/7r00t" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] hover:text-white transition-all">
                            <MessageSquare size={14} className="group-hover:text-[var(--cyan)] transition-all" />
                            <span className="hidden sm:inline">Twitter</span>
                        </a>
                        <a href="https://linkedin.com/in/7r00t" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] hover:text-white transition-all">
                            <Briefcase size={14} className="group-hover:text-blue-400 transition-all" />
                            <span className="hidden sm:inline">LinkedIn</span>
                        </a>
                        <a href="https://app.hackthebox.com/profile/7r00t" target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 bg-[rgba(255,255,255,0.03)] px-3 py-1.5 rounded-full border border-[rgba(255,255,255,0.05)] hover:border-[var(--green)] transition-all">
                            <div className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse shadow-[0_0_5px_var(--green)]" />
                            <span className="mono text-[9px] uppercase tracking-widest text-white font-bold italic">HTB_Profile</span>
                        </a>
                        <a href="/feed.xml" className="group flex items-center gap-2 mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] hover:text-white transition-all">
                            <Rss size={14} className="group-hover:text-[var(--orange)] transition-all" />
                            <span className="hidden sm:inline">RSS</span>
                        </a>
                    </div>

                    {/* Signal Status Section */}
                    <div className="flex flex-col items-center md:items-end gap-3 order-3">
                        <div className="flex items-center gap-2 text-[var(--cyan)]">
                            <Radio size={12} className="animate-pulse" />
                            <span className="mono text-[9px] font-black uppercase tracking-[0.2em] italic">Tactical_Uplink: [ SECURE ]</span>
                        </div>
                        <div className="flex items-center gap-2 opacity-30">
                            <ShieldCheck size={10} className="text-[var(--green)]" />
                            <span className="mono text-[7px] uppercase tracking-widest">ECC-4096-CIPHER_ENABLED</span>
                        </div>
                    </div>
                </div>

                <div className="mt-12 pt-8 border-t border-[rgba(255,255,255,0.03)] text-center">
                    <div className="inline-block px-4 py-1 text-[7px] mono text-[var(--text-dim)] uppercase tracking-[0.5em] opacity-20">
                        EST. 2026 // AD_AURORAM_PER_ASPERA
                    </div>
                    <p className="mono text-[9px] text-[var(--text-dim)] uppercase tracking-widest mt-2 opacity-60">
                        press <kbd className="px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--green)]">~</kbd> for a shell
                    </p>
                </div>
            </div>
        </footer>
    );
}
