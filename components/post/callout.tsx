import type { ReactNode } from "react";
import { AlertTriangle, Flag, Info, Lightbulb, OctagonAlert, Sparkles } from "lucide-react";

const VARIANTS = {
    note: { label: "Note", color: "var(--blue)", Icon: Info },
    info: { label: "Info", color: "var(--blue)", Icon: Info },
    tip: { label: "Tip", color: "var(--green)", Icon: Lightbulb },
    important: { label: "Important", color: "var(--purple)", Icon: Sparkles },
    warning: { label: "Warning", color: "var(--orange)", Icon: AlertTriangle },
    caution: { label: "Caution", color: "var(--red)", Icon: OctagonAlert },
    danger: { label: "Danger", color: "var(--red)", Icon: OctagonAlert },
    flag: { label: "Flag", color: "var(--cyan)", Icon: Flag },
} as const;

export type CalloutType = keyof typeof VARIANTS;

export function Callout({ type, title, children }: { type: string; title?: string; children: ReactNode }) {
    const variant = VARIANTS[type as CalloutType] ?? VARIANTS.note;
    const { Icon } = variant;
    return (
        <aside
            className="callout my-8 rounded-r-lg border-l-4 px-5 py-4 not-italic"
            style={{
                borderColor: variant.color,
                background: `color-mix(in srgb, ${variant.color} 7%, transparent)`,
            }}
        >
            <div className="mono text-[11px] font-black uppercase tracking-widest flex items-center gap-2 mb-2" style={{ color: variant.color }}>
                <Icon size={14} />
                {title || variant.label}
            </div>
            <div className="callout-body text-[var(--text)] [&>p]:my-2 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0">{children}</div>
        </aside>
    );
}
