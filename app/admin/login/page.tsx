"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setLoading(true);
        setError("");
        const result = await signIn("credentials", {
            email,
            password,
            redirect: false,
        });
        setLoading(false);
        if (result?.error) {
            setError("Invalid credentials. Try again.");
        } else {
            router.push("/admin");
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-6">
            <div className="w-full max-w-md">
                <div className="glass p-8">
                    <div className="text-center mb-8">
                        <div className="mono text-[var(--green)] text-2xl font-black mb-2">7r00t_</div>
                        <p className="mono text-[var(--text-muted)] text-sm">Admin console — authorized personnel only</p>
                    </div>

                    <div className="mono text-[var(--green)] text-xs mb-6 bg-[var(--surface-2)] p-3 rounded border border-[var(--border)]">
                        <span className="text-[var(--text-muted)]">$ </span>ssh admin@7r00t.dev
                    </div>

                    {error && (
                        <div className="mb-4 p-3 rounded border border-[var(--red)] bg-[rgba(255,64,64,0.08)] mono text-sm text-[var(--red)]">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mono text-xs text-[var(--text-muted)] mb-1 block">Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full px-4 py-3 bg-[var(--surface-2)] border border-[var(--border)] rounded mono text-sm text-[var(--text)] focus:outline-none focus:border-[var(--green)] transition-colors"
                                placeholder="admin@7r00t.dev"
                            />
                        </div>
                        <div>
                            <label className="mono text-xs text-[var(--text-muted)] mb-1 block">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="w-full px-4 py-3 bg-[var(--surface-2)] border border-[var(--border)] rounded mono text-sm text-[var(--text)] focus:outline-none focus:border-[var(--green)] transition-colors"
                                placeholder="••••••••"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-[var(--green)] text-black font-bold mono text-sm rounded hover:bg-[var(--green-dim)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? "Authenticating..." : "$ authenticate →"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
