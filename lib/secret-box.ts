import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Encrypts secrets stored in the database (e.g. the SMTP password) with
// AES-256-GCM, keyed from AUTH_SECRET. If AUTH_SECRET changes, stored secrets
// can't be decrypted and must be re-entered in the admin.

function key() {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) throw new Error("AUTH_SECRET is not set");
    return createHash("sha256").update(`settings-encryption:${secret}`).digest();
}

export function encryptSecret(plain: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key(), iv);
    const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(":");
}

/** Returns null when the value can't be decrypted (tampered, or AUTH_SECRET changed). */
export function decryptSecret(sealed: string): string | null {
    try {
        const [version, iv, tag, data] = sealed.split(":");
        if (version !== "v1") return null;
        const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
        decipher.setAuthTag(Buffer.from(tag, "base64"));
        return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
    } catch {
        return null;
    }
}
