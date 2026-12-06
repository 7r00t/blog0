"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export function SpaceBackground() {
    // Twinkling stops for people who asked their OS for less motion.
    const still = useReducedMotion();
    const [stars, setStars] = React.useState<{ left: string; top: string; size: number; duration: number }[]>([]);

    React.useEffect(() => {
        const generatedStars = Array.from({ length: 150 }).map(() => ({
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            size: Math.random() * 2 + 1,
            duration: Math.random() * 3 + 2,
        }));
        setStars(generatedStars);
    }, []);

    return (
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-[0] bg-black">
            {/* Starfield */}
            {stars.map((star, i) => (
                <motion.div
                    key={i}
                    initial={{ opacity: 0.1 }}
                    animate={still ? { opacity: 0.4 } : { opacity: [0.1, 0.8, 0.1] }}
                    transition={{
                        duration: star.duration,
                        repeat: Infinity,
                        ease: "easeInOut",
                    }}
                    className="absolute bg-white rounded-full bg-glow-star"
                    style={{
                        left: star.left,
                        top: star.top,
                        width: `${star.size}px`,
                        height: `${star.size}px`,
                        boxShadow: star.size > 2 ? `0 0 10px rgba(255,255,255,0.5)` : "none",
                    }}
                />
            ))}

            {/* Space Nebula/Glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.03)_0%,transparent_70%)]" />
            <div className="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-black to-transparent opacity-80" />
        </div>
    );
}
