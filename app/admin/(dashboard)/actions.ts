"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { toPostType } from "@/lib/post-types";
import { FEATURED_SETTING_KEY } from "@/lib/home";
import { CURRENTLY_HACKING_KEY, CurrentlyHackingSaveSchema } from "@/lib/currently-hacking";
import { CertsSchema } from "@/lib/certs";
import { DEFAULT_CONFIG } from "@/lib/default-config";
import { logActivity } from "@/lib/logger";
// Server actions are publicly reachable endpoints — every one must check the caller.
import { requireAdmin } from "@/lib/require-admin";

function revalidatePosts() {
    revalidatePath("/admin");
    revalidatePath("/blog");
    revalidatePath("/writeups");
    revalidatePath("/");
}

export async function deletePost(id: string) {
    await requireAdmin();
    await prisma.post.delete({ where: { id } });
    revalidatePosts();
}

export async function togglePostStatus(id: string, currentStatus: string) {
    await requireAdmin();
    const newStatus = currentStatus === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    await prisma.post.update({ where: { id }, data: { status: newStatus } });
    revalidatePosts();
}

export async function togglePostLock(id: string, currentLock: boolean) {
    await requireAdmin();
    await prisma.post.update({ where: { id }, data: { isLocked: !currentLock } });
    revalidatePosts();
}

export async function setPostType(id: string, type: string) {
    await requireAdmin();
    const postType = toPostType(type);
    if (!postType) throw new Error("Invalid post type");
    await prisma.post.update({ where: { id }, data: { type: postType } });
    revalidatePosts();
}

// Pins one post to the homepage "Featured" slot (null = automatic: latest article).
export async function setFeaturedPost(id: string | null) {
    await requireAdmin();
    if (id) {
        const post = await prisma.post.findUnique({ where: { id }, select: { status: true } });
        if (!post || post.status !== "PUBLISHED") throw new Error("Only published posts can be featured");
        await prisma.setting.upsert({
            where: { key: FEATURED_SETTING_KEY },
            create: { key: FEATURED_SETTING_KEY, value: id },
            update: { value: id },
        });
    } else {
        await prisma.setting.deleteMany({ where: { key: FEATURED_SETTING_KEY } });
    }
    revalidatePosts();
}

export async function saveCurrentlyHacking(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
    await requireAdmin();
    const parsed = CurrentlyHackingSaveSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" · ") };
    }
    const value = JSON.stringify(parsed.data);
    await prisma.setting.upsert({
        where: { key: CURRENTLY_HACKING_KEY },
        create: { key: CURRENTLY_HACKING_KEY, value },
        update: { value },
    });
    revalidatePath("/");
    revalidatePath("/admin/currently-hacking");
    return { ok: true };
}

export async function saveCertifications(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
    await requireAdmin();
    const parsed = CertsSchema.safeParse(input);
    if (!parsed.success) {
        return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" · ") };
    }
    // Certs live inside homepage_config; keep every other field as it is.
    const setting = await prisma.setting.findUnique({ where: { key: "homepage_config" } });
    let config: Record<string, unknown> = { ...DEFAULT_CONFIG };
    if (setting) {
        try {
            config = { ...config, ...JSON.parse(setting.value) };
        } catch {
            return { ok: false, error: "The saved homepage config is not valid JSON — fix it in Configuration first." };
        }
    }
    const value = JSON.stringify({ ...config, certs: parsed.data });
    await prisma.setting.upsert({
        where: { key: "homepage_config" },
        create: { key: "homepage_config", value },
        update: { value },
    });
    revalidatePath("/");
    revalidatePath("/pwned");
    revalidatePath("/admin/certifications");
    return { ok: true };
}

export async function saveSupportConfig(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
    await requireAdmin();
    const { SupportSchema, SUPPORT_KEY } = await import("@/lib/support");
    const parsed = SupportSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" · ") };
    const value = JSON.stringify(parsed.data);
    await prisma.setting.upsert({ where: { key: SUPPORT_KEY }, create: { key: SUPPORT_KEY, value }, update: { value } });
    revalidatePath("/blog", "layout");
    revalidatePath("/admin/support");
    return { ok: true };
}

export async function saveEmailSettingsAction(input: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
    const session = await requireAdmin();
    const { EmailSettingsInputSchema } = await import("@/lib/email/settings");
    const { saveEmailSettings } = await import("@/lib/email/server");
    const parsed = EmailSettingsInputSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" · ") };

    await saveEmailSettings(parsed.data);

    // The public contact email lives in homepage_config with the rest of the profile.
    if (parsed.data.contactEmail) {
        const setting = await prisma.setting.findUnique({ where: { key: "homepage_config" } });
        let config: Record<string, unknown> = { ...DEFAULT_CONFIG };
        try {
            if (setting) config = { ...config, ...JSON.parse(setting.value) };
        } catch {
            return { ok: false, error: "Email settings saved, but the homepage config is invalid JSON — fix it in Configuration to change the contact email." };
        }
        const value = JSON.stringify({ ...config, contactEmail: parsed.data.contactEmail });
        await prisma.setting.upsert({ where: { key: "homepage_config" }, create: { key: "homepage_config", value }, update: { value } });
        revalidatePath("/");
    }
    await logActivity("UPDATE_SETTINGS", "Email settings updated", session.user?.id);
    revalidatePath("/admin/email");
    return { ok: true };
}

export async function testEmailSettingsAction(input: unknown, to: string): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
    await requireAdmin();
    const { rateLimit } = await import("@/lib/rate-limit");
    if (!rateLimit("email-test", 10, 10 * 60_000).ok) return { ok: false, error: "Too many test emails — wait a few minutes." };

    const { z } = await import("zod");
    const recipient = z.string().trim().email().safeParse(to);
    if (!recipient.success) return { ok: false, error: "Enter a valid address to send the test to." };

    const { EmailSettingsInputSchema } = await import("@/lib/email/settings");
    // Test what's in the form, even if email isn't switched on yet.
    const parsed = EmailSettingsInputSchema.safeParse({ ...(input as object), enabled: true });
    if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => i.message).join(" · ") };

    const { sendTestEmail } = await import("@/lib/email/server");
    try {
        const res = await sendTestEmail(parsed.data, recipient.data);
        return { ok: true, text: `Sent to ${res.accepted.join(", ") || recipient.data}. Check the inbox (and spam folder).` };
    } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Test failed." };
    }
}

export async function runJobNow(key: string) {
    await requireAdmin();
    const { isJobKey, runJob } = await import("@/lib/jobs/registry");
    if (!isJobKey(key)) throw new Error("Unknown job");
    const run = await runJob(key);
    revalidatePath("/admin/automation");
    revalidatePosts();
    return run;
}

export async function toggleCommentApproval(id: string) {
    await requireAdmin();

    const comment = await prisma.comment.findUnique({ where: { id } });
    if (!comment) throw new Error("Comment not found");

    await prisma.comment.update({
        where: { id },
        data: { approved: !comment.approved }
    });
    revalidatePath("/admin/comments");
    revalidatePath("/blog");
}

export async function deleteComment(id: string) {
    await requireAdmin();

    await prisma.comment.delete({ where: { id } });
    revalidatePath("/admin/comments");
    revalidatePath("/blog");
}
