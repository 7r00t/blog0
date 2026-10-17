export type ExcerptContext = {
    title?: string;
    tags?: string[];
    htbSeason?: number | null;
    htbStatus?: string | null;
    platform?: string | null;
    machineType?: string | null;
    // "ARTICLE" posts always get a prose summary, never the HTB tactical one.
    type?: string | null;
    maxLength?: number;
};

/** Markdown → plain text for summaries (keeps the words, drops the syntax). */
export function stripMarkdown(text: string): string {
    return text
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/<[^>]+>/g, " ")
        .replace(/^\s{0,3}>\s?/gm, "")
        .replace(/^\s{0,3}#{1,6}\s+/gm, "")
        .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
        .replace(/\[!(?:NOTE|TIP|INFO|IMPORTANT|WARNING|CAUTION|DANGER|FLAG)\][+-]?/gi, "")
        .replace(/(\*\*|__|~~)(.+?)\1/g, "$2")
        .replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,!?:;]|$)/g, "$1$2")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
}

const DEFAULT_MAX_LENGTH = 400;

function capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

function extractCves(content: string): string[] {
    const matches = content.match(/CVE-\d{4}-\d{4,7}/gi) || [];
    return [...new Set(matches.map((c) => c.toUpperCase()))];
}

type PortInfo = { port: string; service: string; detail?: string };

function extractNmapPorts(content: string): PortInfo[] {
    const ports: PortInfo[] = [];
    const seen = new Set<string>();

    for (const line of content.split("\n")) {
        const m = line.match(/^(\d+)\/tcp\s+open\s+(\S+)(?:\s+(.+))?/i);
        if (!m || seen.has(m[1])) continue;
        seen.add(m[1]);
        ports.push({
            port: m[1],
            service: m[2].toLowerCase(),
            detail: m[3]?.replace(/\|[_\s].*$/, "").trim(),
        });
    }
    return ports;
}

function extractCasualPorts(content: string, nmapPortNums: string[]): string[] {
    const found = new Set<string>();
    const re = /\bport\s+(\d{1,5})\s+(?:is\s+)?op[e3]n/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content))) {
        const p = m[1];
        if (Number(p) > 65535) continue;
        if (nmapPortNums.includes(p)) continue;
        if (nmapPortNums.some((n) => p === `${n}2` || p === `${n}22`)) continue;
        found.add(p);
    }
    return [...found];
}

/** Drop URLs and JWT blobs so technique regexes do not false-positive. */
function contentForTechniqueScan(content: string): string {
    return content
        .replace(/https?:\/\/\S+/gi, " ")
        .replace(/[A-Za-z0-9_-]{50,}/g, " ")
        .replace(/\+/g, " ");
}

function parseHtbTitle(title: string) {
    const cleaned = title.replace(/^(htb|hackthebox)[:\s-]*/i, "").trim();
    const segments = cleaned.split(/[—–|]/).map((s) => s.trim()).filter(Boolean);

    const machine = segments[0] || cleaned;
    let difficulty: string | undefined;
    let os: string | undefined;

    for (const seg of segments.slice(1)) {
        const diff = seg.match(/\b(easy|medium|hard|insane)\b/i);
        const platform = seg.match(/\b(linux|windows)\b/i);
        if (diff) difficulty = diff[1];
        if (platform) os = platform[1];
    }

    if (!difficulty) {
        const d = cleaned.match(/\b(easy|medium|hard|insane)\b/i);
        if (d) difficulty = d[1];
    }
    if (!os) {
        const o = cleaned.match(/\b(linux|windows)\b/i);
        if (o) os = o[1];
    }

    return { machine, difficulty, os };
}

const TECHNIQUE_ORDER = [
    "port scan",
    "dir busting",
    "WordPress enum",
    "Nikto",
    "LFI",
    "RFI",
    "SSTI",
    "SQLi",
    "XSS",
    "RCE",
    "SUID abuse",
    "sudo misconfig",
    "privesc",
    "LinPEAS",
    "WinPEAS",
    "Kerberoasting",
    "pass-the-hash",
    "lateral movement",
    "CrackMapExec",
    "BloodHound",
    "credential dump",
    "tunneling",
    "reverse shell",
    "Kerberos",
    "Active Directory",
];

const TECHNIQUE_MAP: [RegExp, string][] = [
    [/gobuster|dirbuster|feroxbuster|\bdirb\b/i, "dir busting"],
    [/\bssti\b/i, "SSTI"],
    [/sql\s*inject|\bsqli\b/i, "SQLi"],
    [/\bxss\b|cross.site/i, "XSS"],
    [/\blfi\b|local file include/i, "LFI"],
    [/\brfi\b|remote file include/i, "RFI"],
    [/\brce\b|remote code exec/i, "RCE"],
    [/privesc|privilege escalat/i, "privesc"],
    [/linpeas/i, "LinPEAS"],
    [/winpeas/i, "WinPEAS"],
    [/\bsuid\b/i, "SUID abuse"],
    [/sudo\b/i, "sudo misconfig"],
    [/kerberoast/i, "Kerberoasting"],
    [/pass.the.hash|pth\b/i, "pass-the-hash"],
    [/lateral movement/i, "lateral movement"],
    [/crackmapexec|cme\b/i, "CrackMapExec"],
    [/bloodhound/i, "BloodHound"],
    [/mimikatz/i, "credential dump"],
    [/chisel|ligolo|ssh tunnel/i, "tunneling"],
    [/reverse shell|shell\.php/i, "reverse shell"],
    [/wpscan/i, "WordPress enum"],
    [/nikto/i, "Nikto"],
    [/nmap/i, "port scan"],
];

const TAG_TECHNIQUE_MAP: Record<string, string> = {
    ssti: "SSTI",
    sqli: "SQLi",
    privesc: "privesc",
    lfi: "LFI",
    rfi: "RFI",
    rce: "RCE",
    xss: "XSS",
    kerberos: "Kerberos",
    ad: "Active Directory",
    windows: "Windows",
    linux: "Linux",
};

function sortTechniques(techniques: string[]): string[] {
    return [...techniques].sort((a, b) => {
        const ia = TECHNIQUE_ORDER.indexOf(a);
        const ib = TECHNIQUE_ORDER.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
}

function extractTechniques(content: string, tags: string[]): string[] {
    const fromTags: string[] = [];
    for (const tag of tags) {
        const key = tag.toLowerCase().replace(/\s+/g, "");
        const label = TAG_TECHNIQUE_MAP[key];
        if (label && !fromTags.includes(label)) fromTags.push(label);
    }

    const scanText = contentForTechniqueScan(content);
    const fromContent: string[] = [];

    for (const [pattern, label] of TECHNIQUE_MAP) {
        if (fromTags.includes(label) || fromContent.includes(label)) continue;
        if (pattern.test(scanText)) fromContent.push(label);
    }

    return sortTechniques([...new Set([...fromTags, ...fromContent])]);
}

function truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    let excerpt = text.slice(0, maxLength);
    const lastSpace = excerpt.lastIndexOf(" ");
    if (lastSpace > maxLength * 0.55) excerpt = excerpt.slice(0, lastSpace);
    return `${excerpt.trimEnd()}…`;
}

function isHtbLike(ctx: ExcerptContext, content: string): boolean {
    if (ctx.type === "ARTICLE") return false;
    const title = ctx.title || "";
    const tags = (ctx.tags || []).join(" ").toLowerCase();
    return (
        /htb|hackthebox/i.test(title) ||
        /\bhtb\b/i.test(tags) ||
        ctx.htbSeason != null ||
        !!ctx.htbStatus ||
        /nmap scan report/i.test(content) ||
        extractCves(content).length > 0
    );
}

function buildTacticalSummary(content: string, ctx: ExcerptContext): string {
    const maxLength = ctx.maxLength ?? DEFAULT_MAX_LENGTH;
    const htb = parseHtbTitle(ctx.title || "Untitled");
    const tags = ctx.tags || [];
    const segments: string[] = [];

    const isHtb = /htb|hackthebox/i.test(ctx.title || "") || tags.some((t) => /^htb$/i.test(t));
    const headerName = isHtb ? `HTB ${htb.machine}` : htb.machine;

    const meta: string[] = [];
    if (htb.difficulty) meta.push(capitalize(htb.difficulty));
    if (htb.os) meta.push(capitalize(htb.os));
    if (ctx.machineType) meta.push(capitalize(ctx.machineType));
    if (ctx.platform && ctx.platform !== ctx.machineType) meta.push(ctx.platform);
    if (ctx.htbSeason) meta.push(`Season ${ctx.htbSeason}`);
    if (ctx.htbStatus === "ACTIVE") meta.push("Active");
    if (ctx.htbStatus === "RETIRED") meta.push("Retired");

    segments.push(meta.length ? `${headerName} (${meta.join(", ")})` : headerName);

    const nmapPorts = extractNmapPorts(content);
    const nmapPortNums = nmapPorts.map((p) => p.port);
    const casualPorts = extractCasualPorts(content, nmapPortNums);
    const portParts: string[] = [];

    for (const p of nmapPorts.slice(0, 5)) {
        let detail = p.detail?.replace(/\|.*$/, "").trim();
        if (detail && detail.length > 20) {
            const svc = detail.match(/^(nginx|apache|openssh|mysql|postgres)/i);
            detail = svc ? svc[1] : undefined;
        }
        const label =
            detail && detail.length < 20
                ? `${p.port}/${p.service} (${detail})`
                : `${p.port}/${p.service}`;
        portParts.push(label);
    }

    for (const port of casualPorts) {
        if (portParts.length < 6) portParts.push(`${port}/tcp`);
    }

    if (portParts.length) {
        segments.push(`Open ports: ${portParts.join(", ")}`);
    }

    const techniques = extractTechniques(content, tags);
    if (techniques.length) {
        segments.push(`Attack path: ${techniques.slice(0, 6).join(" → ")}`);
    }

    const cves = extractCves(content);
    if (cves.length) {
        const listed = cves.slice(0, 4).join(", ");
        segments.push(`CVEs: ${listed}${cves.length > 4 ? ` (+${cves.length - 4} more)` : ""}`);
    }

    if (segments.length === 1) {
        segments.push("Full walkthrough: recon, exploitation, and privilege escalation");
    }

    return truncate(segments.join(". ") + ".", maxLength);
}

/** Build a tactical listing summary (HTB metadata, ports, CVEs, attack path). */
export function generateExcerptFromContent(
    content: string,
    options?: ExcerptContext
): string {
    const ctx: ExcerptContext = options ?? {};
    const maxLength = ctx.maxLength ?? DEFAULT_MAX_LENGTH;

    if (isHtbLike(ctx, content)) {
        return buildTacticalSummary(content, ctx);
    }

    let text = content || "";
    if (text.startsWith("---")) {
        const end = text.indexOf("\n---", 3);
        if (end !== -1) text = text.slice(end + 4);
    }

    text = text
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/`[^`]+`/g, " ")
        .replace(/https?:\/\/\S+/gi, " ")
        .replace(/<[^>]+>/g, " ");

    const paragraphs = text
        .split(/\n\s*\n/)
        .map((p) => stripMarkdown(p))
        .filter(Boolean);

    const isSkippable = (p: string) => {
        if (p.length < 24) return true;
        if (/^nmap\b/i.test(p)) return true;
        if (/^PORT\s+STATE/i.test(p)) return true;
        if (/^\|[_\s-]/.test(p)) return true;
        if (/^Host is up/i.test(p)) return true;
        if (/^Not shown:/i.test(p)) return true;
        if (/^port\s+\d+/i.test(p)) return true;
        if (/^(sudo|gobuster|curl|wget|python3?|nc |netcat|enum4linux)/i.test(p)) return true;
        return false;
    };

    let excerpt = paragraphs.find((p) => !isSkippable(p)) || "";

    if (!excerpt && ctx.title?.trim() && ctx.type !== "ARTICLE") {
        return buildTacticalSummary(content, ctx);
    }

    if (!excerpt) {
        excerpt = stripMarkdown(text);
    }

    return truncate(excerpt, maxLength);
}

/** Use provided excerpt or generate from content (max 500 chars for DB). */
export function resolveExcerpt(
    excerpt: string | null | undefined,
    content: string,
    context?: ExcerptContext
): string | null {
    const trimmed = typeof excerpt === "string" ? excerpt.trim() : "";
    if (trimmed) return trimmed.slice(0, 500);
    const generated = generateExcerptFromContent(content, context);
    return generated ? generated.slice(0, 500) : null;
}
