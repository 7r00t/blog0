import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// Records a click on an external donation link (Coffee, PayPal, Crypto) so the
// Transactions page can show interest per channel. Stored in MpesaTransaction
// with status REDIRECTED.
const CHANNELS = new Set(["BMAC", "PAYPAL", "CRYPTO"]);

export async function POST(req: Request) {
    const body = await req.json().catch(() => ({}));
    const channel = String(body?.channel ?? "").toUpperCase();
    if (!CHANNELS.has(channel)) {
        return NextResponse.json({ error: "Unknown channel" }, { status: 400 });
    }
    // Clicks are analytics, not money — drop excess quietly.
    if (!rateLimit(`intent:${clientIp(req.headers)}`, 10, 10 * 60_000).ok || !rateLimit("intent:global", 300, 10 * 60_000).ok) {
        return NextResponse.json({ success: true });
    }

    await prisma.mpesaTransaction.create({
        data: { checkoutRequestId: `${channel}_INTENT_${crypto.randomUUID()}`, phoneNumber: channel, amount: 0, status: "REDIRECTED" },
    });
    return NextResponse.json({ success: true });
}
