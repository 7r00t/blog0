import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { phone, amount } = body;

        if (!phone || !amount) {
            return NextResponse.json({ error: "Phone number and amount are required" }, { status: 400 });
        }

        // Environment variables for Safaricom Daraja
        const consumerKey = process.env.MPESA_CONSUMER_KEY;
        const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
        const passkey = process.env.MPESA_PASSKEY;
        const shortcode = process.env.MPESA_SHORTCODE; // Usually the Paybill or Till Number (Buy Goods)
        const isTillNumber = process.env.MPESA_IS_TILL === 'true'; // Set to true if Buy Goods, false if Paybill

        // For local development / testing without keys, we can just simulate success
        if (!consumerKey || !consumerSecret || !passkey || !shortcode || consumerKey.includes("your_sandbox")) {
            console.warn("M-PESA credentials missing in .env. Simulating STK push for development.");
            const checkoutId = `ws_CO_${Date.now()}`;

            // Record transaction in DB
            await prisma.$executeRaw`
                INSERT INTO "MpesaTransaction" ("id", "checkoutRequestId", "phoneNumber", "amount", "status", "createdAt", "updatedAt")
                VALUES (${crypto.randomUUID()}, ${checkoutId}, ${phone}, ${Number(amount)}, 'PENDING', ${new Date().toISOString()}, ${new Date().toISOString()})
            `;

            // Auto-simulate a successful callback after 5 seconds
            setTimeout(async () => {
                try {
                    await prisma.$executeRaw`
                        UPDATE "MpesaTransaction" 
                        SET "status" = 'SUCCESS', "resultDesc" = 'Simulated Payment Successful', 
                            "receiptNumber" = 'SIM123456789', "updatedAt" = ${new Date().toISOString()}
                        WHERE "checkoutRequestId" = ${checkoutId}
                    `;
                } catch (e) { }
            }, 5000);

            return NextResponse.json({
                success: true,
                ResponseDescription: "Success. Request accepted for processing.",
                CheckoutRequestID: checkoutId
            });
        }

        // 1. Generate Access Token
        const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");
        const tokenRes = await fetch("https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials", {
            headers: { Authorization: `Basic ${auth}` },
        });

        if (!tokenRes.ok) {
            const error = await tokenRes.text();
            console.error("[STK_PUSH_ERROR] Token generation failed:", error);
            return NextResponse.json({ error: "Payment gateway auth failed" }, { status: 500 });
        }

        const { access_token } = await tokenRes.json();

        // 2. Generate STK Push Password
        const timestamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, -3);
        const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");

        // Format phone number to 254... if it starts with 0
        let formattedPhone = phone.replace(/\s+/g, "");
        if (formattedPhone.startsWith('0')) {
            formattedPhone = `254${formattedPhone.substring(1)}`;
        } else if (formattedPhone.startsWith('+')) {
            formattedPhone = formattedPhone.substring(1);
        }

        // 3. Initiate STK Push
        const baseUrl = process.env.NODE_ENV === "production" && !consumerKey.includes("sandbox")
            ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";

        const payload = {
            BusinessShortCode: shortcode,
            Password: password,
            Timestamp: timestamp,
            TransactionType: isTillNumber ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
            Amount: Math.ceil(Number(amount)),
            PartyA: formattedPhone,
            PartyB: shortcode,
            PhoneNumber: formattedPhone,
            CallBackURL: `${process.env.NEXT_PUBLIC_APP_URL || "https://dockandroot.com"}/api/mpesa/callback`,
            AccountReference: "Support",
            TransactionDesc: "Support Security Research",
        };

        const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${access_token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });

        const stkData = await stkRes.json();

        if (!stkRes.ok || stkData.errorCode) {
            console.error("[STK_PUSH_ERROR] Safaricom rejected request:", stkData);
            return NextResponse.json({ error: stkData.errorMessage || stkData.ResponseDescription || "Failed to initiate STK push" }, { status: stkRes.status || 400 });
        }

        // Record transaction in DB before returning to client
        if (stkData.CheckoutRequestID) {
            await prisma.$executeRaw`
                INSERT INTO "MpesaTransaction" ("id", "checkoutRequestId", "phoneNumber", "amount", "status", "createdAt", "updatedAt")
                VALUES (${crypto.randomUUID()}, ${stkData.CheckoutRequestID}, ${formattedPhone}, ${Number(amount)}, 'PENDING', ${new Date().toISOString()}, ${new Date().toISOString()})
            `;
        }

        return NextResponse.json(stkData);

    } catch (error) {
        console.error("[STK_PUSH_ERROR]", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
