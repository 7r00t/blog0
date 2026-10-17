"use client";

import { useState } from "react";
import { updateUsername, updatePassword } from "./actions";
import { Save, User, Key, AlertTriangle, CheckCircle2 } from "lucide-react";

export function IdentityEditor({ admin }: { admin: { username: string; email: string } }) {
    const [username, setUsername] = useState(admin.username || "");
    const [usernameStatus, setUsernameStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [usernameMessage, setUsernameMessage] = useState("");

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [passwordStatus, setPasswordStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [passwordMessage, setPasswordMessage] = useState("");

    async function handleUsernameSubmit(e: React.FormEvent) {
        e.preventDefault();
        setUsernameStatus("loading");
        setUsernameMessage("");

        if (username === admin.username) {
            setUsernameStatus("idle");
            return;
        }

        const res = await updateUsername(username);
        if (res.error) {
            setUsernameStatus("error");
            setUsernameMessage(res.error);
        } else {
            setUsernameStatus("success");
            setUsernameMessage("Username successfully updated.");
            setTimeout(() => setUsernameStatus("idle"), 3000);
        }
    }

    async function handlePasswordSubmit(e: React.FormEvent) {
        e.preventDefault();
        setPasswordStatus("loading");
        setPasswordMessage("");

        const res = await updatePassword(currentPassword, newPassword);
        if (res.error) {
            setPasswordStatus("error");
            setPasswordMessage(res.error);
        } else {
            setPasswordStatus("success");
            setPasswordMessage("Credentials securely rotated.");
            setCurrentPassword("");
            setNewPassword("");
            setTimeout(() => setPasswordStatus("idle"), 3000);
        }
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 max-w-5xl">
            {/* Username Update Panel */}
            <div className="glass p-6 border-l-[var(--cyan)] relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-br from-[rgba(0,245,255,0.1)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-xl blur pointer-events-none"></div>
                <div className="relative">
                    <h3 className="text-xl font-bold mono flex items-center gap-2 mb-6">
                        <User className="text-[var(--cyan)]" size={20} /> [EDIT_ALIAS]
                    </h3>
                    <form onSubmit={handleUsernameSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label className="mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest block">
                                Operator Alias
                            </label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="[ENTER_ALIAS]"
                                className="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(0,245,255,0.2)] focus:border-[var(--cyan)] mono text-sm p-3 rounded text-white transition-all outline-none focus:shadow-[0_0_15px_rgba(0,245,255,0.1)]"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={usernameStatus === "loading"}
                            className="flex items-center gap-2 bg-[rgba(0,245,255,0.1)] text-[var(--cyan)] hover:bg-[var(--cyan)] hover:text-black border border-[var(--cyan)] px-4 py-2 rounded mono text-[10px] uppercase font-bold tracking-wider transition-all disabled:opacity-50"
                        >
                            {usernameStatus === "loading" ? (
                                <span className="animate-pulse">PROCESSING...</span>
                            ) : (
                                <>
                                    <Save size={14} /> COMMIT_ALIAS
                                </>
                            )}
                        </button>

                        {usernameStatus === "success" && (
                            <p className="text-[var(--green)] mono text-[10px] mt-2 flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-2">
                                <CheckCircle2 size={12} /> {usernameMessage}
                            </p>
                        )}
                        {usernameStatus === "error" && (
                            <p className="text-[var(--red)] mono text-[10px] mt-2 flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-2">
                                <AlertTriangle size={12} /> {usernameMessage}
                            </p>
                        )}
                    </form>
                </div>
            </div>

            {/* Password Update Panel */}
            <div className="glass p-6 border-l-[var(--red)] relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-br from-[rgba(255,64,64,0.1)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-xl blur pointer-events-none"></div>
                <div className="relative">
                    <h3 className="text-xl font-bold mono flex items-center gap-2 mb-6">
                        <Key className="text-[var(--red)]" size={20} /> [ROTATE_CREDENTIALS]
                    </h3>
                    <form onSubmit={handlePasswordSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label className="mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest block">
                                Current Passphrase
                            </label>
                            <input
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="[ENTER_CURRENT_PASSPHRASE]"
                                className="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(255,64,64,0.2)] focus:border-[var(--red)] mono text-sm p-3 rounded text-white transition-all outline-none focus:shadow-[0_0_15px_rgba(255,64,64,0.1)]"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="mono text-[10px] text-[var(--text-muted)] uppercase tracking-widest block">
                                New Passphrase
                            </label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="[ENTER_NEW_PASSPHRASE]"
                                className="w-full bg-[rgba(0,0,0,0.3)] border border-[rgba(255,64,64,0.2)] focus:border-[var(--red)] mono text-sm p-3 rounded text-white transition-all outline-none focus:shadow-[0_0_15px_rgba(255,64,64,0.1)]"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={passwordStatus === "loading"}
                            className="flex items-center gap-2 bg-[rgba(255,64,64,0.1)] text-[var(--red)] hover:bg-[var(--red)] hover:text-black border border-[var(--red)] px-4 py-2 rounded mono text-[10px] uppercase font-bold tracking-wider transition-all disabled:opacity-50"
                        >
                            {passwordStatus === "loading" ? (
                                <span className="animate-pulse">ENCRYPTING...</span>
                            ) : (
                                <>
                                    <Save size={14} /> INJECT_NEW_CREDENTIALS
                                </>
                            )}
                        </button>

                        {passwordStatus === "success" && (
                            <p className="text-[var(--green)] mono text-[10px] mt-2 flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-2">
                                <CheckCircle2 size={12} /> {passwordMessage}
                            </p>
                        )}
                        {passwordStatus === "error" && (
                            <p className="text-[var(--red)] mono text-[10px] mt-2 flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-2">
                                <AlertTriangle size={12} /> {passwordMessage}
                            </p>
                        )}
                    </form>
                </div>
            </div>
        </div>
    );
}
