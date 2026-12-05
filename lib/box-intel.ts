import { stripMarkdown } from "@/lib/generate-excerpt";
import { slug } from "github-slugger";

// Derives machine metadata (difficulty, OS, CVEs, attack path) from a post's
// title, tags and markdown so writeups don't need extra fields filled in.

export type Difficulty = "Easy" | "Medium" | "Hard" | "Insane";
export type AttackStage = "recon" | "foothold" | "lateral" | "privesc";

export type BoxIntel = {
    name: string;
    platform: string | null;
    difficulty: Difficulty | null;
    os: string | null;
    season: number | null;
    status: string | null;
    cves: string[];
};

type IntelSource = {
    title: string;
    content?: string | null;
    platform?: string | null;
    htbSeason?: number | null;
    htbStatus?: string | null;
    tags?: { tag: { name: string } }[];
};

const DIFFICULTIES: Difficulty[] = ["Easy", "Medium", "Hard", "Insane"];
const CVE_RE = /CVE-\d{4}-\d{4,7}/gi;

// "HackTheBox — VariaType", "HTB Silentium — Season 10 Writeup", "PingPong HTB Writeup" → machine name
export function boxName(title: string) {
    const parts = title.replace(/\s+/g, " ").split(/\s[—–|-]\s/);
    for (const part of parts) {
        const name = part
            .replace(/\b(HTB|HackTheBox|Hack The Box|THM|TryHackMe)\b/gi, "")
            .replace(/\b(writeup|write-up|walkthrough|notes|draft)\b/gi, "")
            .replace(/\s+/g, " ")
            .trim();
        if (name) return name;
    }
    return title.trim();
}

// The intro before the first `##` is public even on locked posts.
export function publicIntro(content: string) {
    return content.split(/\n##\s/)[0];
}

// hideSensitive: the viewer can't read the post (locked), so CVEs stay hidden.
export function deriveBoxIntel(post: IntelSource, { includeContent = true, hideSensitive = false } = {}): BoxIntel {
    const tags = (post.tags ?? []).map((t) => t.tag.name.toLowerCase());
    const intro = publicIntro(post.content ?? "").slice(0, 600);
    const haystack = `${post.title} ${tags.join(" ")}`.toLowerCase();
    // Explicit "Difficulty: Hard" / "OS: Windows" lines in the intro.
    const introDifficulty = intro.match(/difficulty\W{0,6}(easy|medium|hard|insane)/i)?.[1];
    const introOs = intro.match(/\bOS\W{0,6}(linux|windows)/i)?.[1]?.toLowerCase() ?? "";

    const difficulty =
        DIFFICULTIES.find((d) => tags.includes(d.toLowerCase())) ??
        DIFFICULTIES.find((d) => new RegExp(`\\b${d}\\b`, "i").test(post.title)) ??
        DIFFICULTIES.find((d) => d.toLowerCase() === introDifficulty?.toLowerCase()) ??
        null;

    let os: string | null = null;
    if (/\bwindows\b|active directory|\bad\b/.test(haystack)) {
        os = /active directory|\bad\b/.test(haystack) ? "Windows AD" : "Windows";
    } else if (/\blinux\b/.test(haystack) || introOs === "linux") {
        os = "Linux";
    } else if (introOs === "windows") {
        os = "Windows";
    }

    let platform = post.platform ?? null;
    if (!platform) {
        if (/hackthebox|\bhtb\b/.test(haystack)) platform = "HTB";
        else if (/tryhackme|\bthm\b/.test(haystack)) platform = "THM";
    }

    const seasonMatch = post.title.match(/season\s*(\d+)/i);
    const season = post.htbSeason ?? (seasonMatch ? Number(seasonMatch[1]) : null);

    const cveSources = [...tags, includeContent ? post.content ?? "" : ""].join(" ");
    const cves = hideSensitive ? [] : Array.from(new Set((cveSources.match(CVE_RE) ?? []).map((c) => c.toUpperCase()))).sort();

    return {
        name: boxName(post.title),
        platform,
        difficulty,
        os,
        season,
        status: post.htbStatus ?? null,
        cves,
    };
}

const STAGE_PATTERNS: [AttackStage, RegExp][] = [
    ["recon", /recon|enumerat|nmap|scan|information gathering/i],
    ["lateral", /lateral|pivot|movement/i],
    ["privesc", /privilege|privesc|escalat|root flag|\broot\b|administrator|domain admin/i],
    ["foothold", /foothold|initial access|user flag|getting shell|shell|exploit|rce/i],
];

export const STAGE_LABELS: Record<AttackStage, string> = {
    recon: "Recon",
    foothold: "Foothold",
    lateral: "Lateral",
    privesc: "PrivEsc",
};

// anchor = the id rehype-slug gives the heading, so the card can link to it.
export type AttackStep = { stage: AttackStage; detail: string | null; anchor: string };

// Reads `## ` headings in order and maps them onto the classic kill chain.
export function deriveAttackPath(content: string): AttackStep[] {
    const steps: AttackStep[] = [];
    let inFence = false;
    for (const line of content.split("\n")) {
        if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
        if (inFence) continue;
        const m = line.match(/^##\s+(.+)$/);
        if (!m) continue;
        const heading = m[1].replace(/<[^>]+>/g, "").replace(/[*_`]/g, "").trim();
        const stage = STAGE_PATTERNS.find(([, re]) => re.test(heading))?.[0];
        if (!stage || steps.some((s) => s.stage === stage)) continue;
        const detail = heading.split(/\s[—–-]\s/)[1]?.trim() || null;
        steps.push({ stage, detail, anchor: slug(heading) });
    }
    const order: AttackStage[] = ["recon", "foothold", "lateral", "privesc"];
    return steps.sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage));
}

/* ------------------------------------------------------------------ */
/* Locked writeups: never reveal CVEs or the attack path publicly.     */
/* ------------------------------------------------------------------ */

// Tags safe to show on a locked writeup: they describe the box, not how it falls.
const SAFE_LOCKED_TAG = /^(easy|medium|hard|insane|linux|windows|windows ad|active directory|htb|hackthebox|thm|tryhackme|season\s?\d*|seasonal|ctf|machine|fortress|endgame|prolab|challenge|writeup)$/i;

export function publicTags<T extends { tag: { name: string } }>(tags: T[], locked: boolean): T[] {
    return locked ? tags.filter((t) => SAFE_LOCKED_TAG.test(t.tag.name.trim())) : tags;
}

// Once a sentence starts describing the attack, everything after it is the attack.
const ATTACK_DETAIL = /attack (chain|path)|foothold|privilege escalation|privesc|lateral movement|exploit|initial access|\brce\b|injection|pass-the-hash|kerberoast/i;

export function redactCves(text: string) {
    return text.replace(CVE_RE, "CVE-████-████");
}

/** Keep only the leading sentences that don't reveal how the box is attacked. */
export function lockedSafeSummary(text: string) {
    const sentences = text.split(/(?<=[.!?])\s+/);
    const kept: string[] = [];
    for (const s of sentences) {
        if (ATTACK_DETAIL.test(s)) break;
        kept.push(s);
    }
    return redactCves(kept.join(" ").trim());
}

/** Same rule for the markdown intro shown on a locked post. */
export function lockedSafeMarkdown(markdown: string) {
    const out: string[] = [];
    for (const line of markdown.split("\n")) {
        if (ATTACK_DETAIL.test(line)) {
            const safe = lockedSafeSummary(line);
            if (safe && !/^([-*+]|\d+\.)\s/.test(line.trim())) out.push(safe);
            break;
        }
        out.push(redactCves(line));
    }
    return out.join("\n").trim();
}

// Public description for SEO/RSS. Only uses the excerpt or the intro before the
// first `##`, which locked posts already show publicly.
export function postDescription(post: { excerpt: string | null; content: string; title: string; isLocked?: boolean }) {
    // Excerpts may be stored as raw markdown (e.g. "> **Disclaimer.** …").
    const excerpt = post.excerpt ? stripMarkdown(post.excerpt) : "";
    const raw = excerpt || plainSummary(publicIntro(post.content));
    // Auto-generated excerpts list "Attack path: …" and "CVEs: …" — not for locked posts.
    const summary = post.isLocked ? lockedSafeSummary(raw) : raw;
    return summary || `${post.title.trim()} — writeup by 7r00t.`;
}

// First prose paragraph of a markdown document, stripped to plain text.
export function plainSummary(markdown: string, max = 160) {
    const text = markdown
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/\{\{<.*?>\}\}/g, " ")
        .split("\n")
        .filter((l) => l.trim() && !/^\s*(#|\||>|-{3,}|[-*] |\d+\.)/.test(l))
        .join(" ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, "")
        .replace(/[*_`]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
