import type { NextAuthConfig } from "next-auth";

export const authConfig = {
    trustHost: true,
    session: { strategy: "jwt" },
    pages: {
        signIn: "/admin/login",
    },
    callbacks: {
        async signIn({ user }) {
            return (user as { role?: string }).role === "ADMIN";
        },
        async jwt({ token, user }) {
            if (user) {
                token.role = (user as { role?: string }).role;
                token.username = (user as { username?: string }).username;
                token.id = user.id;
            }
            return token;
        },
        async session({ session, token }) {
            if (token) {
                session.user.id = token.id as string;
                session.user.role = token.role as string;
                session.user.username = token.username as string;
            }
            return session;
        },
    },
    providers: [], // This is populated in auth.ts to keep Edge runtime clean
} satisfies NextAuthConfig;
