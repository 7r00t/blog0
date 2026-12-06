import { z } from "zod";

// "Support" box shown at the end of posts; edited in Admin → Support.
// Client-safe — the DB read lives in support-server.ts.
export const SUPPORT_KEY = "support_config";

const httpsUrl = z.union([z.literal(""), z.string().trim().max(300).regex(/^https:\/\/[^\s]+$/i, "Links must start with https://")]);

export const SupportSchema = z.object({
    enabled: z.boolean().default(true),
    heading: z.string().trim().max(80).default(""),
    message: z.string().trim().max(400).default(""),
    coffeeUrl: httpsUrl.default(""),
    paypalUrl: httpsUrl.default(""),
    mpesaEnabled: z.boolean().default(false),
    presetAmounts: z.array(z.number().int().min(10).max(150_000)).max(6).default([]),
    // Bech32 (bc1…) or legacy (1… / 3…) mainnet address; empty hides the option.
    btcAddress: z.union([
        z.literal(""),
        z.string().trim().regex(/^(bc1[a-z0-9]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/, "That doesn't look like a Bitcoin address"),
    ]).default(""),
});

export type SupportConfig = z.infer<typeof SupportSchema>;

export const DEFAULT_SUPPORT: SupportConfig = {
    enabled: true,
    heading: "Fuel the research",
    message: "Writeups, lab subscriptions and hosting aren't free. If this saved you a few hours, a coffee keeps the next one coming.",
    coffeeUrl: "https://buymeacoffee.com/7r00t",
    paypalUrl: "https://paypal.me/adonijahsingoei",
    mpesaEnabled: false,
    presetAmounts: [100, 250, 500, 1000],
    btcAddress: "",
};
