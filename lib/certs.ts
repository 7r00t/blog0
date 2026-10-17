import { z } from "zod";

// Certifications shown on the homepage hero and /pwned. Stored inside the
// `homepage_config` setting (key `certs`) alongside the rest of the profile.
export const CertSchema = z.object({
    name: z.string().trim().min(1, "Short name is required").max(30),
    full: z.string().trim().max(120).default(""),
    color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Colour must be a hex value like #00FF41").default("#00FF41"),
    // Optional public verification link (Credly, vendor badge page…).
    // http(s) only — a `javascript:` URL here would run on visitors' clicks.
    url: z.union([z.literal(""), z.string().trim().max(300).regex(/^https?:\/\/[^\s]+$/i, "Credential link must start with https://")]).default(""),
});

export const CertsSchema = z
    .array(CertSchema)
    .max(20)
    .superRefine((certs, ctx) => {
        const seen = new Set<string>();
        certs.forEach((c, i) => {
            const key = c.name.toLowerCase();
            if (seen.has(key)) ctx.addIssue({ code: "custom", path: [i, "name"], message: `"${c.name}" is listed more than once` });
            seen.add(key);
        });
    });

export type Cert = z.infer<typeof CertSchema>;

export const CERT_COLORS = ["#00FF41", "#00f5ff", "#3b82f6", "#a855f7", "#ff8c00", "#ff4040", "#22d3ee", "#facc15"];
