import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/secret-box";
import { logActivity } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site";
import {
    EMAIL_SETTINGS_KEY,
    NOTIFY_EVENTS,
    type EmailSettingsInput,
    type EmailSettingsView,
    type NotifyEvent,
} from "./settings";

type Stored = Omit<EmailSettingsInput, "password" | "clearPassword" | "contactEmail"> & { passwordEnc?: string };

const DEFAULTS: Stored = {
    enabled: false, host: "", port: 587, security: "starttls", username: "",
    fromName: "7r00t", fromAddress: "", notifyTo: [],
    notify: { comment: true, donation: true, jobFailed: true, loginLocked: true },
};

async function readStored(): Promise<Stored> {
    const row = await prisma.setting.findUnique({ where: { key: EMAIL_SETTINGS_KEY } });
    if (!row) return DEFAULTS;
    try {
        return { ...DEFAULTS, ...JSON.parse(row.value) };
    } catch {
        return DEFAULTS;
    }
}

export async function getEmailSettingsView(contactEmail: string): Promise<EmailSettingsView> {
    const { passwordEnc, ...rest } = await readStored();
    return {
        ...rest,
        contactEmail,
        hasPassword: !!passwordEnc,
        passwordUnreadable: !!passwordEnc && decryptSecret(passwordEnc) === null,
    };
}

/** Saves the form; an empty password keeps the existing one. */
export async function saveEmailSettings(input: EmailSettingsInput) {
    const current = await readStored();
    const { password, clearPassword, contactEmail: _contact, ...rest } = input;
    void _contact;
    const passwordEnc = clearPassword ? undefined : password ? encryptSecret(password) : current.passwordEnc;
    const value = JSON.stringify({ ...rest, ...(passwordEnc ? { passwordEnc } : {}) });
    await prisma.setting.upsert({ where: { key: EMAIL_SETTINGS_KEY }, create: { key: EMAIL_SETTINGS_KEY, value }, update: { value } });
}

function transportFor(s: Pick<Stored, "host" | "port" | "security" | "username">, password: string | null) {
    return nodemailer.createTransport({
        host: s.host,
        port: s.port,
        secure: s.security === "ssl",
        requireTLS: s.security === "starttls",
        ignoreTLS: s.security === "none",
        auth: s.username ? { user: s.username, pass: password ?? "" } : undefined,
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
    });
}

/** Turns nodemailer errors into something an admin can act on. */
export function explainSmtpError(err: unknown): string {
    const e = err as { code?: string; responseCode?: number; message?: string };
    const msg = e?.message ?? String(err);
    if (e?.code === "EAUTH" || e?.responseCode === 535) {
        return "Login rejected by the mail server — check username/password. Gmail and Outlook need an App Password, not your normal password.";
    }
    if (e?.code === "EDNS" || /ENOTFOUND|EAI_AGAIN/.test(msg)) return "Couldn't find that SMTP host — check the spelling.";
    if (e?.code === "ETIMEDOUT" || /timeout|ETIMEDOUT/i.test(msg)) {
        return "Connection timed out — check the port, and that the server's firewall/provider allows outgoing SMTP (many VPS block port 25; use 587 or 465).";
    }
    // nodemailer reports these as code ESOCKET with the OS error in the message.
    if (e?.code === "ECONNREFUSED" || /ECONNREFUSED/.test(msg)) return "Connection refused — wrong port, or the host doesn't accept SMTP on it.";
    if (/ECONNRESET|EHOSTUNREACH|ENETUNREACH/.test(msg)) return `Couldn't reach the mail server (${msg.match(/E[A-Z]+/)?.[0]}) — check host, port and the server's outbound firewall.`;
    if (/wrong version number|ssl3_get_record|ERR_SSL/i.test(msg)) {
        return "TLS mismatch — use \"SSL/TLS\" for port 465 and \"STARTTLS\" for port 587.";
    }
    if (/self[- ]signed|certificate/i.test(msg)) return `Certificate problem: ${msg}`;
    if (e?.responseCode && e.responseCode >= 500) return `Mail server refused the message (${e.responseCode}): ${msg}`;
    return msg;
}

function renderEmail(title: string, lines: string[], link?: { href: string; label: string }) {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const html = `<!doctype html><html><body style="margin:0;background:#0b0f14;padding:24px;font-family:ui-monospace,Menlo,Consolas,monospace">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#11161d;border:1px solid #1f2a36;border-radius:12px">
<tr><td style="padding:20px 24px;border-bottom:1px solid #1f2a36;color:#00f5ff;font-weight:bold;font-size:16px">7r00t<span style="color:#00ff41">_</span></td></tr>
<tr><td style="padding:24px;color:#e2e8f0;font-size:14px;line-height:1.6">
<h1 style="margin:0 0 12px;font-size:18px;color:#ffffff">${esc(title)}</h1>
${lines.map((l) => `<p style="margin:0 0 8px;color:#94a3b8">${esc(l)}</p>`).join("")}
${link ? `<p style="margin:20px 0 0"><a href="${esc(link.href)}" style="display:inline-block;background:#00ff41;color:#000;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:6px">${esc(link.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:14px 24px;border-top:1px solid #1f2a36;color:#64748b;font-size:11px">Sent by ${esc(SITE_URL)} · change notifications in Admin → Email</td></tr>
</table></body></html>`;
    const text = [title, "", ...lines, ...(link ? ["", `${link.label}: ${link.href}`] : [])].join("\n");
    return { html, text };
}

/** Test the given (possibly unsaved) settings: connect, log in, send. */
export async function sendTestEmail(input: EmailSettingsInput, to: string) {
    const stored = await readStored();
    const password = input.password || (stored.passwordEnc ? decryptSecret(stored.passwordEnc) : null);
    if (input.username && !password) throw new Error("No SMTP password saved — enter it in the form.");
    const transport = transportFor(input, password);
    try {
        await transport.verify();
        const { html, text } = renderEmail("SMTP test successful ✅", [
            `This message was sent from ${SITE_URL} using ${input.host}:${input.port} (${input.security.toUpperCase()}).`,
            "If you can read this, email is working. Remember to press Save in the admin.",
        ]);
        const info = await transport.sendMail({
            from: { name: input.fromName || "7r00t", address: input.fromAddress },
            to,
            subject: "7r00t — SMTP test",
            text,
            html,
        });
        return { messageId: info.messageId, accepted: info.accepted.map(String) };
    } catch (err) {
        throw new Error(explainSmtpError(err));
    } finally {
        transport.close();
    }
}

/**
 * Sends an admin notification if email is on and that event is enabled.
 * Never throws — a broken mail server must not break the action that triggered it.
 */
export async function notify(event: NotifyEvent, title: string, lines: string[], linkPath?: string) {
    try {
        const s = await readStored();
        if (!s.enabled || !s.notify?.[event] || s.notifyTo.length === 0 || !s.host || !s.fromAddress) return;
        // Cap per event so a spam wave or a flapping job can't flood the inbox.
        if (!rateLimit(`notify:${event}`, 10, 60 * 60_000).ok) return;

        const password = s.passwordEnc ? decryptSecret(s.passwordEnc) : null;
        if (s.username && !password) throw new Error("Saved SMTP password can't be decrypted (AUTH_SECRET changed?) — re-enter it in Admin → Email.");
        const transport = transportFor(s, password);
        const { html, text } = renderEmail(title, lines, linkPath ? { href: `${SITE_URL}${linkPath}`, label: "Open in admin" } : undefined);
        try {
            await transport.sendMail({
                from: { name: s.fromName || "7r00t", address: s.fromAddress },
                to: s.notifyTo,
                subject: `[7r00t] ${title}`,
                text,
                html,
            });
        } finally {
            transport.close();
        }
        await logActivity("EMAIL_SENT", `${NOTIFY_EVENTS[event].label}: ${title}`);
    } catch (err) {
        await logActivity("EMAIL_FAILED", `${NOTIFY_EVENTS[event].label}: ${explainSmtpError(err)}`.slice(0, 500)).catch(() => {});
    }
}
