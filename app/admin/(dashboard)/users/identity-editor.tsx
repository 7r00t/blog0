"use client";

import { useState } from "react";
import { updateUsername, updatePassword } from "./actions";
import { INPUT, BTN_PRIMARY, Field, Section, StatusText } from "@/components/admin/editor-ui";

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
            setUsernameMessage("Saved.");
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
            setPasswordMessage("Password updated.");
            setCurrentPassword("");
            setNewPassword("");
            setTimeout(() => setPasswordStatus("idle"), 3000);
        }
    }

    return (
        <div className="space-y-6">
            <form onSubmit={handleUsernameSubmit}>
                <Section
                    title="Display name"
                    description="Shown in the admin. Your sign-in email doesn't change."
                    footer={
                        <>
                            <button type="submit" disabled={usernameStatus === "loading" || username === admin.username} className={BTN_PRIMARY}>
                                {usernameStatus === "loading" ? "Saving…" : "Save"}
                            </button>
                            <StatusText status={usernameStatus} message={usernameMessage} />
                        </>
                    }
                >
                    <Field label="Name" htmlFor="admin-username">
                        <input
                            id="admin-username"
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="username"
                            className={`${INPUT} max-w-sm`}
                        />
                    </Field>
                </Section>
            </form>

            <form onSubmit={handlePasswordSubmit}>
                <Section
                    title="Password"
                    description="The password you sign in to the admin with."
                    footer={
                        <>
                            <button type="submit" disabled={passwordStatus === "loading" || !currentPassword || !newPassword} className={BTN_PRIMARY}>
                                {passwordStatus === "loading" ? "Updating…" : "Update password"}
                            </button>
                            <StatusText status={passwordStatus} message={passwordMessage} />
                        </>
                    }
                >
                    <div className="grid sm:grid-cols-2 gap-4 max-w-xl">
                        <Field label="Current password" htmlFor="current-password">
                            <input
                                id="current-password"
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                autoComplete="current-password"
                                className={INPUT}
                            />
                        </Field>
                        <Field label="New password" htmlFor="new-password">
                            <input
                                id="new-password"
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                autoComplete="new-password"
                                className={INPUT}
                            />
                        </Field>
                    </div>
                </Section>
            </form>
        </div>
    );
}
