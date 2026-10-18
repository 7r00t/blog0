import { NextResponse } from "next/server";
import { getPwnedBoxes } from "@/lib/pwned";

// Read per request (cheap SQLite query) — no DB is available at Docker build time.
export const dynamic = "force-dynamic";

// Public, read-only list used by the `~` terminal easter egg.
export async function GET() {
    const boxes = await getPwnedBoxes();
    return NextResponse.json(
        boxes.map((b) => ({ slug: b.slug, name: b.name, difficulty: b.difficulty, os: b.os, locked: b.isLocked })),
    );
}
