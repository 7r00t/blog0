import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/pwned";

export const metadata: Metadata = {
    title: "About",
    description: "Cybersecurity researcher, CTF player, and penetration tester based in Slovakia.",
};

const TIMELINE = [
    { year: "2024 - Present", event: "Security Instructor @ Serianu — Vulnerability assessment & secure system design" },
    { year: "2025", event: "KCNA & Microsoft SC-900 Certified Engineer" },
    { year: "2024", event: "BSc. Applied Computing (Information Security & Forensics), KCA University" },
    { year: "2023 - 2024", event: "Software Engineering Immersion @ ALX Africa" },
    { year: "2023", event: "Code Coach @ CodeJIKA — Secure coding practices introduction" },
    { year: "2022", event: "Cisco CyberOps & Network Security Certified" },
];

const PLATFORMS = [
    { name: "HackTheBox", handle: "7r00t", rank: "Pro Hacker", url: "https://app.hackthebox.com/profile/7r00t", color: "#9fef00" },
    { name: "CTFtime", handle: "7r00t", rank: "Team: pwnus", url: "https://ctftime.org/team/pwnus", color: "#e74c3c" },
    { name: "Team Uplink", handle: "pwnus", rank: "Active", url: "https://ctftime.org/team/pwnus", color: "#3498db" },
];

export default async function AboutPage() {
    const config = await getSiteConfig();
    return (
        <div className="max-w-4xl mx-auto px-6 pt-28 pb-24">
            {/* Header */}
            <div className="mb-16">
                <p className="mono text-[var(--green)] text-sm mb-2">$ cat about.md</p>
                <h1 className="text-4xl font-bold mono mb-6">About Me</h1>
                <div className="h-px w-16 bg-[var(--green)] opacity-60 mb-8" />
            </div>

            {/* Bio */}
            <section className="glass p-8 mb-12">
                <div className="flex flex-col md:flex-row gap-8">
                    <div className="flex-shrink-0">
                        <div className="w-24 h-24 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center mono text-3xl font-black text-[var(--green)]">
                            7r
                        </div>
                    </div>
                    <div>
                        <h2 className="mono text-2xl font-bold text-white mb-1">Adonijah Kiplimo</h2>
                        <h3 className="mono text-lg font-medium text-[var(--green)] mb-3">7r00t</h3>
                        <p className="mono text-[var(--text-muted)] text-sm mb-4">Cybersecurity Analyst · Risk & Compliance · Digital Forensics</p>
                        <div className="space-y-4 text-[var(--text-dim)] mono text-sm leading-relaxed">
                            <p>
                                I&apos;m a detail-oriented Cybersecurity Analyst specializing in vulnerability assessment, risk analysis, and digital forensics. With a BSc. in Applied Computing from KCA University, I focus on identifying and mitigating security risks across Active Directory, web, and cloud environments.
                            </p>
                            <p>
                                My expertise spans incident monitoring, secure system configuration, and compliance-focused documentation (ISO 27001, PCI DSS). I believe that the best way to master a technical concept is to break it down and teach it to others.
                            </p>
                            <p>
                                Beyond my professional work, I&apos;m an active CTF player and lead the Cybersecurity track at GDSC KCAU. I believe in sharing knowledge freely — this blog serves as my technical contribution to the security community.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Timeline */}
            <section className="mb-12">
                <h2 className="mono text-2xl font-bold mb-8">
                    <span className="text-[var(--green)]">$</span> timeline
                </h2>
                <div className="relative pl-6 border-l border-[var(--border)]">
                    {TIMELINE.map((item, i) => (
                        <div key={i} className="mb-8 relative">
                            <div className="absolute -left-[29px] w-4 h-4 rounded-full border-2 border-[var(--green)] bg-[var(--bg)]" />
                            <div className="mono text-[var(--green)] text-sm font-bold mb-1">{item.year}</div>
                            <div className="mono text-[var(--text-dim)] text-sm">{item.event}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Platforms */}
            <section className="mb-12">
                <h2 className="mono text-2xl font-bold mb-8">
                    <span className="text-[var(--green)]">$</span> platforms
                </h2>
                <div className="grid md:grid-cols-3 gap-4">
                    {PLATFORMS.map((p) => (
                        <a
                            key={p.name}
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="glass p-5 hover:glow-border transition-all group"
                        >
                            <div className="mono text-sm font-bold text-[var(--green)] group-hover:glow-text mb-1">{p.name}</div>
                            <div className="mono text-xs text-[var(--text-muted)]">@{p.handle}</div>
                            <div className="mono text-xs text-[var(--text-muted)] mt-2">{p.rank}</div>
                        </a>
                    ))}
                </div>
            </section>

            {/* Skills & toolset (moved from the homepage) */}
            <section className="mb-12">
                <h2 className="mono text-2xl font-bold mb-8">
                    <span className="text-[var(--green)]">$</span> skills & toolset
                </h2>
                <div className="glass p-6 space-y-6">
                    <div>
                        <p className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] mb-3">Focus areas</p>
                        <div className="flex flex-wrap gap-2">
                            {config.skills.map((skill: { name: string; color: string }) => (
                                <span
                                    key={skill.name}
                                    className="mono text-xs px-3 py-1.5 rounded border"
                                    style={{ color: skill.color, borderColor: `color-mix(in srgb, ${skill.color} 35%, transparent)` }}
                                >
                                    {skill.name}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div>
                        <p className="mono text-[10px] uppercase tracking-widest text-[var(--text-dim)] mb-3">Tools I use</p>
                        <div className="flex flex-wrap gap-2">
                            {config.tools.map((tool: string) => (
                                <span key={tool} className="mono text-[11px] px-2.5 py-1 rounded bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                                    {tool}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* What I write about */}
            <section className="mb-12">
                <h2 className="mono text-2xl font-bold mb-8">
                    <span className="text-[var(--green)]">$</span> what I write about
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                    {[
                        { icon: "🏴", title: "CTF Writeups", desc: "Detailed solutions for Capture The Flag challenges — web, pwn, RE, crypto, forensics." },
                        { icon: "🔍", title: "Penetration Testing", desc: "Methodology, tools, and techniques for web app and network pentesting." },
                        { icon: "⚙️", title: "Reverse Engineering", desc: "Malware analysis, binary exploration, and anti-analysis bypass techniques." },
                        { icon: "🔐", title: "Exploit Development", desc: "Buffer overflows, ROP chains, heap exploitation, and kernel bugs." },
                        { icon: "☁️", title: "Cloud Security", desc: "AWS/GCP/Azure misconfigurations, IAM privilege escalation, and cloud pentesting." },
                        { icon: "🛡️", title: "Defensive Security", desc: "Detection engineering, SIEM rules, and blue team tooling." },
                    ].map((item) => (
                        <div key={item.title} className="glass p-5">
                            <div className="text-2xl mb-2">{item.icon}</div>
                            <div className="mono text-sm font-semibold text-[var(--green)] mb-1">{item.title}</div>
                            <div className="mono text-xs text-[var(--text-muted)] leading-relaxed">{item.desc}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Contact */}
            <section className="glass p-8 text-center">
                <h2 className="mono text-xl font-bold mb-4">Get in touch</h2>
                <p className="mono text-[var(--text-muted)] text-sm mb-6">
                    Security research, CTF collaboration, or just want to talk hacking — reach out.
                </p>
                <a
                    href="mailto:contact@7r00t.dev"
                    className="inline-block px-6 py-3 bg-[var(--green)] text-black font-bold mono text-sm rounded hover:bg-[var(--green-dim)] transition-colors"
                >
                    contact@7r00t.dev ↗
                </a>
            </section>
        </div>
    );
}
