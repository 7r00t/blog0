import { createHmac, timingSafeEqual } from "node:crypto";
import { SITE_URL } from "@/lib/site";

// Safaricom Daraja (M-Pesa Express / STK Push) helpers.
//
// Env: MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_PASSKEY, MPESA_SHORTCODE,
//      MPESA_IS_TILL ("true" for Buy Goods), MPESA_ENV ("production" | "sandbox").

export const MIN_AMOUNT = 10;
export const MAX_AMOUNT = 150_000; // M-Pesa per-transaction ceiling

export function mpesaConfig() {
    const consumerKey = process.env.MPESA_CONSUMER_KEY ?? "";
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET ?? "";
    const passkey = process.env.MPESA_PASSKEY ?? "";
    const shortcode = process.env.MPESA_SHORTCODE ?? "";
    const configured = !!(consumerKey && consumerSecret && passkey && shortcode) && !consumerKey.includes("your_sandbox");
    // Explicit switch; never infer production from NODE_ENV alone.
    const production = process.env.MPESA_ENV === "production";
    return {
        configured,
        consumerKey, consumerSecret, passkey, shortcode,
        isTill: process.env.MPESA_IS_TILL === "true",
        baseUrl: production ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke",
        production,
    };
}

/** "0712 345 678", "+254712345678", "712345678" → "254712345678"; null if not a Kenyan mobile. */
export function normalizeKenyanPhone(input: string): string | null {
    const digits = input.replace(/[\s()-]/g, "").replace(/^\+/, "");
    let local: string | null = null;
    if (/^254[17]\d{8}$/.test(digits)) local = digits.slice(3);
    else if (/^0[17]\d{8}$/.test(digits)) local = digits.slice(1);
    else if (/^[17]\d{8}$/.test(digits)) local = digits;
    return local ? `254${local}` : null;
}

export function parseAmount(input: unknown): number | null {
    const n = Number(input);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < MIN_AMOUNT || n > MAX_AMOUNT) return null;
    return n;
}

/** Daraja wants local (East Africa Time) YYYYMMDDHHmmss. */
export function darajaTimestamp(date = new Date()) {
    const eat = new Date(date.getTime() + 3 * 3_600_000); // UTC+3, no DST
    return eat.toISOString().replace(/[^0-9]/g, "").slice(0, 14);
}

async function accessToken(cfg: ReturnType<typeof mpesaConfig>) {
    const auth = Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString("base64");
    const res = await fetch(`${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Daraja auth failed (${res.status})`);
    return (await res.json()).access_token as string;
}

function stkPassword(cfg: ReturnType<typeof mpesaConfig>, timestamp: string) {
    return Buffer.from(`${cfg.shortcode}${cfg.passkey}${timestamp}`).toString("base64");
}

// Daraja callbacks aren't signed, so the callback URL carries a secret derived
// from AUTH_SECRET; callbacks without it are rejected.
export function callbackToken() {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) throw new Error("AUTH_SECRET is not set");
    return createHmac("sha256", secret).update("mpesa-callback").digest("base64url");
}

export function isValidCallbackToken(given: string | null) {
    if (!given) return false;
    const a = Buffer.from(given);
    const b = Buffer.from(callbackToken());
    return a.length === b.length && timingSafeEqual(a, b);
}

export async function sendStkPush(phone: string, amount: number) {
    const cfg = mpesaConfig();
    const timestamp = darajaTimestamp();
    const token = await accessToken(cfg);
    const res = await fetch(`${cfg.baseUrl}/mpesa/stkpush/v1/processrequest`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
            BusinessShortCode: cfg.shortcode,
            Password: stkPassword(cfg, timestamp),
            Timestamp: timestamp,
            TransactionType: cfg.isTill ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
            Amount: amount,
            PartyA: phone,
            PartyB: cfg.shortcode,
            PhoneNumber: phone,
            CallBackURL: `${SITE_URL}/api/mpesa/callback?token=${callbackToken()}`,
            AccountReference: "7r00t",
            TransactionDesc: "Support 7r00t research",
        }),
        signal: AbortSignal.timeout(20_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.errorCode || data.ResponseCode !== "0") {
        throw new Error(data.errorMessage || data.ResponseDescription || `STK push rejected (${res.status})`);
    }
    return data.CheckoutRequestID as string;
}

/** Asks Safaricom for the real outcome of an STK push (used to double-check callbacks). */
export async function queryStkStatus(checkoutRequestId: string): Promise<{ resultCode: number | null; desc: string }> {
    const cfg = mpesaConfig();
    const timestamp = darajaTimestamp();
    const token = await accessToken(cfg);
    const res = await fetch(`${cfg.baseUrl}/mpesa/stkpushquery/v1/query`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
            BusinessShortCode: cfg.shortcode,
            Password: stkPassword(cfg, timestamp),
            Timestamp: timestamp,
            CheckoutRequestID: checkoutRequestId,
        }),
        signal: AbortSignal.timeout(20_000),
    });
    const data = await res.json().catch(() => ({}));
    const code = data.ResultCode === undefined ? null : Number(data.ResultCode);
    return { resultCode: Number.isFinite(code) ? code : null, desc: data.ResultDesc ?? data.errorMessage ?? "" };
}
