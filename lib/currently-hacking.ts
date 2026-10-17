import { z } from "zod";

// Homepage "Currently Hacking" strip, edited in Admin → Currently Hacking.
// Client-safe (used by the admin editor); the DB read lives in currently-hacking-server.ts.
export const CURRENTLY_HACKING_KEY = "homepage_currently_hacking";

const text = (max: number) => z.string().trim().max(max).default("");

// A box is just a name, optionally linked to one of the site's writeups.
// (Older saved entries had platform/difficulty/progress fields; zod drops them.)
export const HackingEntrySchema = z.object({
    name: z.string().trim().min(1, "Box name is required").max(60),
    postSlug: text(200),
});

export const CurrentlyHackingSchema = z.object({
    enabled: z.boolean().default(true),
    mode: z.enum(["auto", "manual"]).default("auto"),
    label: text(40),
    title: text(60),
    subtitle: text(160),
    entries: z.array(HackingEntrySchema).max(8).default([]),
});

// Stricter rules applied when saving from the admin (reads stay lenient so an
// older saved list never breaks the homepage).
export const CurrentlyHackingSaveSchema = CurrentlyHackingSchema.superRefine((config, ctx) => {
    const seen = new Set<string>();
    config.entries.forEach((entry, i) => {
        const key = entry.name.toLowerCase();
        if (seen.has(key)) {
            ctx.addIssue({ code: "custom", path: ["entries", i, "name"], message: `"${entry.name}" is listed more than once` });
        }
        seen.add(key);
    });
});

export type HackingEntry = z.infer<typeof HackingEntrySchema>;
export type CurrentlyHackingConfig = z.infer<typeof CurrentlyHackingSchema>;

export const DEFAULT_CURRENTLY_HACKING: CurrentlyHackingConfig = {
    enabled: true,
    mode: "auto",
    label: "",
    title: "Currently Hacking",
    subtitle: "Rooted, written up, and locked until HackTheBox retires them. Target intel is public now.",
    entries: [],
};

// What the homepage renders, whichever mode produced it.
export type HackingCard = {
    name: string;
    href: string | null;
    locked: boolean;
    image: string | null;
};
