import { z } from "zod";

// Email/SMTP settings edited in Admin → Email. Client-safe (no secrets here):
// the stored password is encrypted and never sent to the browser.
export const EMAIL_SETTINGS_KEY = "email_settings";

export const NOTIFY_EVENTS = {
    comment: { label: "New comment waiting for approval", hint: "So you can moderate quickly." },
    donation: { label: "Donation received (M-Pesa)", hint: "Amount and receipt number." },
    jobFailed: { label: "Background job failed", hint: "Notion sync, HTB check, scheduled publishing — once per failure, not every retry." },
    loginLocked: { label: "Admin login locked", hint: "Security alert after repeated wrong passwords." },
} as const;
export type NotifyEvent = keyof typeof NOTIFY_EVENTS;

const email = z.string().trim().toLowerCase().email("Enter a valid email address");

export const SMTP_PRESETS = [
    { name: "Gmail", host: "smtp.gmail.com", port: 587, security: "starttls", note: "Needs a Google App Password (2-step verification on)." },
    { name: "Outlook / M365", host: "smtp.office365.com", port: 587, security: "starttls", note: "" },
    { name: "Zoho", host: "smtp.zoho.com", port: 465, security: "ssl", note: "" },
    { name: "Brevo", host: "smtp-relay.brevo.com", port: 587, security: "starttls", note: "Use the SMTP key as password." },
    { name: "Resend", host: "smtp.resend.com", port: 465, security: "ssl", note: "Username is \"resend\", password is your API key." },
    { name: "Mailgun", host: "smtp.mailgun.org", port: 587, security: "starttls", note: "" },
] as const;

/** What the admin form submits. Empty password = keep the saved one. */
export const EmailSettingsInputSchema = z.object({
    enabled: z.boolean().default(false),
    host: z.string().trim().max(200).default(""),
    port: z.coerce.number().int().min(1).max(65535).default(587),
    security: z.enum(["starttls", "ssl", "none"]).default("starttls"),
    username: z.string().trim().max(200).default(""),
    password: z.string().max(500).default(""),
    clearPassword: z.boolean().default(false),
    fromName: z.string().trim().max(80).default("7r00t"),
    fromAddress: z.union([z.literal(""), email]).default(""),
    notifyTo: z.array(email).max(5).default([]),
    notify: z.object({
        comment: z.boolean().default(true),
        donation: z.boolean().default(true),
        jobFailed: z.boolean().default(true),
        loginLocked: z.boolean().default(true),
    }).default({ comment: true, donation: true, jobFailed: true, loginLocked: true }),
    // Public contact email shown on the homepage (lives in homepage_config).
    contactEmail: z.union([z.literal(""), email]).default(""),
}).superRefine((s, ctx) => {
    if (!s.enabled) return;
    if (!s.host) ctx.addIssue({ code: "custom", path: ["host"], message: "SMTP host is required when email is on" });
    if (!s.fromAddress) ctx.addIssue({ code: "custom", path: ["fromAddress"], message: "\"From\" address is required when email is on" });
});

export type EmailSettingsInput = z.infer<typeof EmailSettingsInputSchema>;

/** Safe to show in the browser. */
export type EmailSettingsView = Omit<EmailSettingsInput, "password" | "clearPassword"> & {
    hasPassword: boolean;
    passwordUnreadable: boolean;
};
