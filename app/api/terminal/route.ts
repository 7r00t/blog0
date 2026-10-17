import { NextResponse } from "next/server";
import { getPwnedBoxes } from "@/lib/pwned";

export const revalidate = 300;

// Public, read-only list used by the `~` terminal easter egg.
export async function GET() {
    const boxes = await getPwnedBoxes();
    return NextResponse.json(
        boxes.map((b) => ({ slug: b.slug, name: b.name, difficulty: b.difficulty, os: b.os, locked: b.isLocked })),
    );
}
