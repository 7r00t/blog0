import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    const session = await auth();
    if (!session || (session.user as any).role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await req.json();

        const setting = await prisma.setting.upsert({
            where: { key: "homepage_config" },
            update: { value: JSON.stringify(body) },
            create: { key: "homepage_config", value: JSON.stringify(body) },
        });

        return NextResponse.json({ data: setting });
    } catch (e) {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }
}
