import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { MAX_AMOUNT, MIN_AMOUNT, mpesaConfig, normalizeKenyanPhone, parseAmount, sendStkPush } from "@/lib/mpesa";
import { getSupportConfig } from "@/lib/support-server";

// Sends an M-Pesa PIN prompt to the donor's phone. Public endpoint, so it's
// strictly limited: otherwise anyone could flood strangers' phones with prompts
// from this shortcode.
export async function POST(req: Request) {
    const support = await getSupportConfig();
    if (!support.enabled || !support.mpesaEnabled) {
        return NextResponse.json({ error: "M-Pesa donations are turned off." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const phone = normalizeKenyanPhone(String(body?.phone ?? ""));
    const amount = parseAmount(body?.amount);
    if (!phone) {
        return NextResponse.json({ error: "Enter a Safaricom number like 0712 345 678." }, { status: 400 });
    }
    if (!amount) {
        return NextResponse.json({ error: `Amount must be a whole number between KES ${MIN_AMOUNT} and ${MAX_AMOUNT.toLocaleString()}.` }, { status: 400 });
    }

    const ip = clientIp(req.headers);
    // Per visitor 3 / 10 min; per phone 3 / 30 min (protects the phone's owner even
    // if the attacker rotates IPs); site-wide 30 / 10 min.
    const limits = [
        rateLimit(`stk:ip:${ip}`, 3, 10 * 60_000),
        rateLimit(`stk:phone:${phone}`, 3, 30 * 60_000),
        rateLimit("stk:global", 30, 10 * 60_000),
    ];
    if (limits.some((l) => !l.ok)) {
        return NextResponse.json({ error: "Too many payment requests. Please try again later." }, { status: 429 });
    }

    const cfg = mpesaConfig();
    if (!cfg.configured) {
        // Simulation is for local development only — never fake payments in production.
        if (process.env.NODE_ENV === "production") {
            return NextResponse.json({ error: "M-Pesa is not available right now." }, { status: 503 });
        }
        const checkoutRequestId = `ws_CO_DEV_${Date.now()}`;
        await prisma.mpesaTransaction.create({ data: { checkoutRequestId, phoneNumber: phone, amount, status: "PENDING" } });
        setTimeout(() => {
            prisma.mpesaTransaction
                .update({ where: { checkoutRequestId }, data: { status: "SUCCESS", resultDesc: "Simulated payment (dev)", receiptNumber: "DEVSIM" } })
                .catch(() => {});
        }, 5_000);
        return NextResponse.json({ CheckoutRequestID: checkoutRequestId, simulated: true });
    }

    try {
        const checkoutRequestId = await sendStkPush(phone, amount);
        await prisma.mpesaTransaction.create({ data: { checkoutRequestId, phoneNumber: phone, amount, status: "PENDING" } });
        return NextResponse.json({ CheckoutRequestID: checkoutRequestId });
    } catch (error) {
        console.error("[STK_PUSH_ERROR]", error);
        return NextResponse.json({ error: "Couldn't reach M-Pesa. Please try again in a moment." }, { status: 502 });
    }
}
