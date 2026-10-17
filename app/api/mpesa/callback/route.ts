import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const data = await req.json();

        if (!data.Body || !data.Body.stkCallback) {
            return NextResponse.json({ error: "Invalid callback payload" }, { status: 400 });
        }

        const { stkCallback } = data.Body;
        const checkoutRequestId = stkCallback.CheckoutRequestID;
        const resultCode = stkCallback.ResultCode;
        const resultDesc = stkCallback.ResultDesc;

        let status = "FAILED";
        let receiptNumber = null;

        if (resultCode === 0) {
            status = "SUCCESS";
            // Extract receipt number from CallbackMetadata if present
            const items = stkCallback.CallbackMetadata?.Item || [];
            const receiptItem = items.find((item: any) => item.Name === "MpesaReceiptNumber");
            if (receiptItem) {
                receiptNumber = receiptItem.Value;
            }
        }

        // Update the database transaction record using raw SQL to be safe if Prisma Client hasn't fully updated
        await prisma.$executeRaw`
            UPDATE "MpesaTransaction" 
            SET "status" = ${status}, 
                "resultDesc" = ${resultDesc}, 
                "receiptNumber" = ${receiptNumber},
                "updatedAt" = ${new Date().toISOString()}
            WHERE "checkoutRequestId" = ${checkoutRequestId}
        `;

        console.log(`[MPESA_CALLBACK] Processed ${checkoutRequestId} -> ${status}`);

        // Daraja expects a generic success response so it doesn't retry
        return NextResponse.json({
            ResultCode: 0,
            ResultDesc: "Accepted"
        });

    } catch (error) {
        console.error("[MPESA_CALLBACK_ERROR]", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
