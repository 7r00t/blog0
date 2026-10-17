import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type Chip = { label: string; color: string };

// Shared 1200x630 card used for the site and per-writeup share images.
export function renderOgCard({ eyebrow, title, subtitle, chips = [] }: { eyebrow: string; title: string; subtitle?: string; chips?: Chip[] }) {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "64px 72px",
                    background: "#080a0f",
                    backgroundImage:
                        "radial-gradient(circle at 85% 15%, rgba(0,245,255,0.18), transparent 45%), radial-gradient(circle at 10% 90%, rgba(0,255,65,0.14), transparent 45%)",
                    color: "#e2e8f0",
                    fontFamily: "monospace",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", fontSize: 34, fontWeight: 800, color: "#00f5ff" }}>
                        7r00t<span style={{ color: "#00FF41" }}>_</span>
                    </div>
                    <div style={{ display: "flex", fontSize: 22, color: "#00FF41", letterSpacing: 4, textTransform: "uppercase" }}>{eyebrow}</div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                    <div style={{ display: "flex", fontSize: title.length > 28 ? 64 : 88, fontWeight: 900, lineHeight: 1.05, color: "#ffffff", textTransform: "uppercase" }}>
                        {title}
                    </div>
                    {subtitle && <div style={{ display: "flex", fontSize: 28, color: "#94a3b8", lineHeight: 1.35 }}>{subtitle}</div>}
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", gap: 14 }}>
                        {chips.map((chip) => (
                            <div
                                key={chip.label}
                                style={{
                                    display: "flex",
                                    padding: "8px 20px",
                                    borderRadius: 8,
                                    border: `2px solid ${chip.color}`,
                                    color: chip.color,
                                    fontSize: 24,
                                    fontWeight: 700,
                                    textTransform: "uppercase",
                                }}
                            >
                                {chip.label}
                            </div>
                        ))}
                    </div>
                    <div style={{ display: "flex", fontSize: 22, color: "#64748b" }}>pwned. root. repeat.</div>
                </div>
            </div>
        ),
        OG_SIZE,
    );
}
