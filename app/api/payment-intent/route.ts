import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const { channel } = await req.json();

        if (!channel) {
            return NextResponse.json({ error: "Channel is required" }, { status: 400 });
        }

        const intentId = `${channel}_INTENT_${Date.now()}`;

        // Record the intent in the database reusing the MpesaTransaction table for tracking
        await prisma.$executeRaw`
            INSERT INTO "MpesaTransaction" ("id", "checkoutRequestId", "phoneNumber", "amount", "status", "createdAt", "updatedAt")
            VALUES (${crypto.randomUUID()}, ${intentId}, ${channel}, 0, 'REDIRECTED', ${new Date().toISOString()}, ${new Date().toISOString()})
        `;

        return NextResponse.json({ success: true });

    } catch (error) {
        console.error("[PAYMENT_INTENT_ERROR]", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
