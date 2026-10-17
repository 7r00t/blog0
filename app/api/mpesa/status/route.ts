import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const checkoutRequestId = searchParams.get("checkoutRequestId");

    if (!checkoutRequestId) {
        return NextResponse.json({ error: "Missing checkoutRequestId" }, { status: 400 });
    }

    try {
        // Using raw SQL ensures compatibility even if Prisma Client isn't freshly generated
        const result: any[] = await prisma.$queryRaw`
            SELECT status, "resultDesc" 
            FROM "MpesaTransaction" 
            WHERE "checkoutRequestId" = ${checkoutRequestId} 
            LIMIT 1
        `;

        if (!result || result.length === 0) {
            return NextResponse.json({ status: "NOT_FOUND" }, { status: 404 });
        }

        const transaction = result[0];

        return NextResponse.json({
            status: transaction.status,
            message: transaction.resultDesc
        });

    } catch (error) {
        console.error("[MPESA_STATUS_ERROR]", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
