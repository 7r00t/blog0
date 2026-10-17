import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
    console.log("🌱 Seeding database...");

    const adminEmail = process.env.ADMIN_EMAIL ?? "admin@7r00t.dev";
    const adminPassword = process.env.ADMIN_PASSWORD ?? "";

    // Create admin user
    const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existing) {
        // Never create an admin with a default or short password.
        if (adminPassword.length < 12 || /^(change-?me|choose-a|password|admin)/i.test(adminPassword)) {
            throw new Error("Set ADMIN_PASSWORD to a unique password of 12+ characters before seeding.");
        }
        const passwordHash = await bcrypt.hash(adminPassword, 8);
        await prisma.user.create({
            data: {
                email: adminEmail,
                username: "7r00t",
                passwordHash,
                role: "ADMIN",
                bio: "Cybersecurity researcher, CTF player, penetration tester.",
            },
        });
        console.log(`✅ Admin user created: ${adminEmail}`);
    } else {
        console.log("ℹ️  Admin user already exists.");
    }

    // Create default categories
    const categories = [
        { name: "CTF", slug: "ctf", color: "#00FF41" },
        { name: "Writeups", slug: "writeups", color: "#00FF41" },
        { name: "Web Security", slug: "web-security", color: "#3b82f6" },
        { name: "Reverse Engineering", slug: "reverse-engineering", color: "#a855f7" },
        { name: "Binary Exploitation", slug: "binary-exploitation", color: "#ff4040" },
        { name: "Cryptography", slug: "cryptography", color: "#ff8c00" },
        { name: "Forensics", slug: "forensics", color: "#22d3ee" },
        { name: "Cloud Security", slug: "cloud-security", color: "#f59e0b" },
        { name: "Penetration Testing", slug: "penetration-testing", color: "#ec4899" },
        { name: "DevSecOps", slug: "devsecops", color: "#10b981" },
    ];

    for (const cat of categories) {
        await prisma.category.upsert({
            where: { slug: cat.slug },
            create: cat,
            update: {},
        });
    }
    console.log("✅ Categories seeded.");

    console.log("🎉 Done!");
}

main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
