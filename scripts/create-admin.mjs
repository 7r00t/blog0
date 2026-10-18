// Create an admin account, or reset an existing account's password.
// Works inside the Docker container (no dev dependencies needed):
//
//   docker compose exec app node scripts/create-admin.mjs you@example.com
//
// You'll be prompted for the password, so it never lands in your shell history.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";

const email = (process.argv[2] ?? "").trim().toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error("Usage: node scripts/create-admin.mjs <email>");
    process.exit(1);
}

let password = process.env.NEW_ADMIN_PASSWORD ?? "";
if (!password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    password = await rl.question("New password (12+ characters): ");
    rl.close();
}
if (password.length < 12 || /^(change-?me|password|admin)/i.test(password)) {
    console.error("Refusing: use a unique password of at least 12 characters.");
    process.exit(1);
}

const prisma = new PrismaClient();
try {
    const passwordHash = await bcrypt.hash(password, 10);
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        await prisma.user.update({ where: { email }, data: { passwordHash, role: "ADMIN" } });
        console.log(`Password updated for ${email} (role: ADMIN).`);
    } else {
        await prisma.user.create({ data: { email, username: email.split("@")[0], passwordHash, role: "ADMIN" } });
        console.log(`Admin created: ${email}`);
    }
} finally {
    await prisma.$disconnect();
}
