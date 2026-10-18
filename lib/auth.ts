import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "./auth.config";
import { clientIp, isLimited, rateLimit, resetLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/logger";
import { notify } from "@/lib/email/server";

const MAX_ACCOUNT_FAILURES = 5;
const MAX_IP_FAILURES = 20;
const LOCK_WINDOW_MS = 15 * 60_000;
// Hash of a random string, compared against when the email is unknown (same cost as real hashes).
const DUMMY_HASH = bcrypt.hashSync(crypto.randomUUID(), 8);

export const { handlers, auth, signIn, signOut } = NextAuth({
    ...authConfig,
    adapter: PrismaAdapter(prisma),
    session: { strategy: "jwt" },
    providers: [
        Credentials({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials, request) {
                const parsed = z
                    .object({ email: z.string().email(), password: z.string().min(8) })
                    .safeParse(credentials);

                if (!parsed.success) return null;

                const { password } = parsed.data;
                const email = parsed.data.email.trim().toLowerCase();
                const ip = request ? clientIp(request.headers) : "unknown";
                const accountKey = `login:acct:${email}`;
                const ipKey = `login:ip:${ip}`;

                // Brute-force protection: refuse while locked, without checking the password.
                if (isLimited(accountKey, MAX_ACCOUNT_FAILURES) || isLimited(ipKey, MAX_IP_FAILURES)) return null;

                const user = await prisma.user.findFirst({ where: { email: { in: [email, parsed.data.email.trim()] } } });
                const canLogIn = !!user?.passwordHash && user.role === "ADMIN";
                // Always run bcrypt so unknown emails take as long as wrong passwords.
                const valid = await bcrypt.compare(password, canLogIn ? user!.passwordHash! : DUMMY_HASH);

                if (!valid || !canLogIn) {
                    const acct = rateLimit(accountKey, MAX_ACCOUNT_FAILURES, LOCK_WINDOW_MS);
                    rateLimit(ipKey, MAX_IP_FAILURES, LOCK_WINDOW_MS);
                    if (!acct.ok) {
                        await logActivity("LOGIN_LOCKED", `Login locked for ${email} after repeated failures`, undefined, ip);
                        void notify("loginLocked", "Admin login locked", [
                            `5 wrong passwords for ${email} — logins for it are paused for 15 minutes.`,
                            `Last attempt from IP ${ip}.`,
                            "If this wasn't you, someone is guessing your password. Make sure it's long and unique.",
                        ], "/admin");
                    }
                    return null;
                }

                resetLimit(accountKey);

                return {
                    id: user!.id,
                    email: user!.email,
                    name: user!.username || user!.name,
                    role: user!.role,
                    username: user!.username,
                };
            },
        }),
    ],
    callbacks: {
        ...authConfig.callbacks,
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
                token.role = (user as { role?: string }).role;
            }
            return token;
        },
    },
});
