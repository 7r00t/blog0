export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://7r00t.dev").replace(/\/$/, "");
export const SITE_NAME = "7r00t";
export const SITE_DESCRIPTION =
    "Cybersecurity researcher, CTF player, and penetration tester. Writing about hacking, malware analysis, and offensive security.";

export function absoluteUrl(path = "/") {
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
