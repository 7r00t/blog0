import { OG_SIZE, renderOgCard } from "@/lib/og";

export const alt = "7r00t — Cybersecurity Researcher";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
    return renderOgCard({
        eyebrow: "Security Research",
        title: "Cybersecurity Researcher",
        subtitle: "CTF writeups, penetration testing and offensive security research.",
        chips: [
            { label: "HackTheBox", color: "#00FF41" },
            { label: "CTF", color: "#00f5ff" },
            { label: "Red Team", color: "#ff4040" },
        ],
    });
}
