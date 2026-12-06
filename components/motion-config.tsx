"use client";

import { MotionConfig } from "framer-motion";

// framer-motion follows the visitor's "reduce motion" OS setting.
export function MotionPreferences({ children }: { children: React.ReactNode }) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
