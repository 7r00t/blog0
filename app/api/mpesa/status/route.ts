import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// Polled by the donation widget while the donor enters their PIN.
export async function GET(req: Request) {
    const checkoutRequestId = new URL(req.url).searchParams.get("checkoutRequestId");
    if (!checkoutRequestId || checkoutRequestId.length > 100) {
        return NextResponse.json({ error: "Missing checkoutRequestId" }, { status: 400 });
    }
    // The widget polls every 3s for ~2 minutes; anything far beyond that is scraping.
    if (!rateLimit(`stk-status:${clientIp(req.headers)}`, 120, 10 * 60_000).ok) {
        return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const tx = await prisma.mpesaTransaction.findUnique({
        where: { checkoutRequestId },
        select: { status: true },
    });
    if (!tx) return NextResponse.json({ status: "NOT_FOUND" }, { status: 404 });

    // Only the outcome — never the phone number, amount or receipt.
    const message =
        tx.status === "SUCCESS" ? "Payment received — thank you!" :
        tx.status === "FAILED" ? "The payment was cancelled or didn't go through." :
        undefined;
    return NextResponse.json({ status: tx.status, message });
}
