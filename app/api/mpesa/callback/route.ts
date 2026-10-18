import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { isValidCallbackToken, mpesaConfig, queryStkStatus } from "@/lib/mpesa";
import { notify } from "@/lib/email/server";

type CallbackItem = { Name: string; Value?: string | number };

// Safaricom posts the STK result here. Daraja doesn't sign callbacks, so:
//  1. the URL must carry our secret token (set when the push was sent),
//  2. only an existing PENDING transaction can be updated, and
//  3. a claimed success is confirmed with Safaricom's status query.
export async function POST(req: Request) {
    const accepted = NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });

    if (!isValidCallbackToken(new URL(req.url).searchParams.get("token"))) {
        console.warn("[MPESA_CALLBACK] rejected: bad or missing token");
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data = await req.json().catch(() => null);
    const cb = data?.Body?.stkCallback;
    if (!cb?.CheckoutRequestID) return NextResponse.json({ error: "Invalid callback payload" }, { status: 400 });

    const tx = await prisma.mpesaTransaction.findUnique({ where: { checkoutRequestId: String(cb.CheckoutRequestID) } });
    // Unknown or already-settled: acknowledge so Safaricom stops retrying, change nothing.
    if (!tx || tx.status !== "PENDING") return accepted;

    let success = Number(cb.ResultCode) === 0;
    let resultDesc = String(cb.ResultDesc ?? "").slice(0, 300);
    const items: CallbackItem[] = cb.CallbackMetadata?.Item ?? [];
    const receipt = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value;
    const paid = items.find((i) => i.Name === "Amount")?.Value;

    if (success) {
        if (paid !== undefined && Number(paid) !== tx.amount) {
            success = false;
            resultDesc = `Amount mismatch (expected ${tx.amount}, got ${paid})`;
        } else if (mpesaConfig().configured) {
            try {
                const check = await queryStkStatus(tx.checkoutRequestId);
                if (check.resultCode !== 0) {
                    success = false;
                    resultDesc = `Not confirmed by M-Pesa: ${check.desc || "unknown"}`.slice(0, 300);
                }
            } catch (err) {
                // Token already authenticated the callback; record it but flag it.
                console.error("[MPESA_CALLBACK] status query failed:", err);
                resultDesc = `${resultDesc} (unverified: status query failed)`.slice(0, 300);
            }
        }
    }

    await prisma.mpesaTransaction.update({
        where: { id: tx.id },
        data: {
            status: success ? "SUCCESS" : "FAILED",
            resultDesc,
            receiptNumber: success && receipt ? String(receipt).slice(0, 40) : null,
        },
    });
    console.log(`[MPESA_CALLBACK] ${tx.checkoutRequestId} -> ${success ? "SUCCESS" : "FAILED"}`);
    if (success) {
        // Phone number masked in the email (254712****78).
        const maskedPhone = tx.phoneNumber.replace(/^(\d{6})\d+(\d{2})$/, "$1****$2");
        after(() => notify("donation", `Donation received: KES ${tx.amount.toLocaleString()}`, [
            `M-Pesa receipt: ${receipt ?? "—"}`,
            `From: ${maskedPhone}`,
        ], "/admin/transactions"));
    }
    return accepted;
}
