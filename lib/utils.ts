import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow } from "date-fns";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string) {
    return format(new Date(date), "MMMM d, yyyy");
}

export function formatRelative(date: Date | string) {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function getInitials(name: string): string {
    return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
}

export const CATEGORY_COLORS: Record<string, string> = {
    CTF: "#00FF41",
    "Web Security": "#3b82f6",
    "Reverse Engineering": "#a855f7",
    "Binary Exploitation": "#ff4040",
    Cryptography: "#ff8c00",
    Forensics: "#22d3ee",
    "Cloud Security": "#f59e0b",
    "Penetration Testing": "#ec4899",
    DevSecOps: "#10b981",
    Writeups: "#00FF41",
};

export const DIFFICULTY_CONFIG = {
    EASY: { label: "Easy", color: "#00FF41" },
    MEDIUM: { label: "Medium", color: "#ff8c00" },
    HARD: { label: "Hard", color: "#ff4040" },
    INSANE: { label: "Insane", color: "#a855f7" },
};
