// Generated "feature image" for writeups without an uploaded machine avatar:
// box initials on a difficulty-coloured tile, styled like a machine card.

const DIFFICULTY_HEX: Record<string, string> = {
    Easy: "#00FF41",
    Medium: "#ff8c00",
    Hard: "#ff4040",
    Insane: "#a855f7",
};
const FALLBACK = "#00f5ff";

type Props = {
    name: string;
    difficulty?: string | null;
    os?: string | null;
    platform?: string | null;
    size?: "sm" | "lg";
};

function initials(name: string) {
    const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return (words[0] ?? "?").slice(0, 2).toUpperCase();
}

export function BoxAvatar({ name, difficulty, os, platform, size = "lg" }: Props) {
    const color = (difficulty && DIFFICULTY_HEX[difficulty]) || FALLBACK;
    const tint = (alpha: number) => `color-mix(in srgb, ${color} ${alpha}%, transparent)`;
    const background = `radial-gradient(circle at 30% 20%, ${tint(35)}, transparent 60%), radial-gradient(circle at 80% 90%, ${tint(18)}, transparent 55%), linear-gradient(160deg, #0d1117, #05070a)`;

    if (size === "sm") {
        return (
            <div className="w-full h-full flex items-center justify-center mono font-black text-lg" style={{ background, color }} aria-hidden>
                {initials(name)}
            </div>
        );
    }

    return (
        <div
            className="relative w-full h-full overflow-hidden flex flex-col justify-between p-4"
            style={{ background }}
            role="img"
            aria-label={`${name}${difficulty ? `, ${difficulty}` : ""}${os ? ` ${os}` : ""} machine`}
        >
            {/* grid + scanline texture */}
            <div
                className="absolute inset-0 opacity-[0.12] pointer-events-none"
                style={{ backgroundImage: `linear-gradient(${tint(60)} 1px, transparent 1px), linear-gradient(90deg, ${tint(60)} 1px, transparent 1px)`, backgroundSize: "22px 22px" }}
                aria-hidden
            />
            <div className="absolute -right-6 -bottom-8 mono font-black leading-none select-none pointer-events-none text-[9rem]" style={{ color: tint(8) }} aria-hidden>
                {initials(name)}
            </div>

            <div className="relative flex items-center justify-between mono text-[9px] font-black uppercase tracking-[0.2em]">
                <span style={{ color }}>{platform ?? "CTF"}</span>
                {os && <span className="text-white/50">{os}</span>}
            </div>

            <div className="relative flex flex-col items-center">
                <span className="mono font-black text-6xl leading-none tracking-tighter" style={{ color, textShadow: `0 0 30px ${tint(60)}` }}>
                    {initials(name)}
                </span>
                <span className="mono text-[11px] font-bold uppercase tracking-[0.25em] text-white/80 mt-3 max-w-full truncate">{name}</span>
            </div>

            <div className="relative flex items-center justify-center">
                {difficulty ? (
                    <span className="mono text-[9px] font-black uppercase tracking-[0.3em] px-2 py-0.5 rounded border" style={{ color, borderColor: tint(50) }}>
                        {difficulty}
                    </span>
                ) : (
                    <span className="mono text-[9px] uppercase tracking-[0.3em] text-white/30">Target</span>
                )}
            </div>
        </div>
    );
}
