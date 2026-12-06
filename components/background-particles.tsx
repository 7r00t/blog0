"use client";

import React, { useEffect, useRef } from "react";

export function BackgroundParticles() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let particles: Particle[] = [];
        let animationFrameId = 0;
        // Reduced motion: draw one still frame, no animation loop.
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const resize = () => {
            if (!canvas) return;
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };

        class Particle {
            x: number;
            y: number;
            size: number;
            speedX: number;
            speedY: number;
            opacity: number;

            constructor() {
                this.x = Math.random() * (canvas?.width || window.innerWidth);
                this.y = Math.random() * (canvas?.height || window.innerHeight);
                this.size = Math.random() * 1.5 + 0.5;
                this.speedX = (Math.random() - 0.5) * 0.5;
                this.speedY = (Math.random() - 0.5) * 0.5;
                this.opacity = Math.random() * 0.5 + 0.1;
            }

            update(mouseX: number, mouseY: number) {
                this.x += this.speedX;
                this.y += this.speedY;

                // Interaction
                const dx = mouseX - this.x;
                const dy = mouseY - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < 150) {
                    const force = (150 - distance) / 150;
                    this.x -= dx * force * 0.02;
                    this.y -= dy * force * 0.02;
                }

                if (canvas) {
                    if (this.x > canvas.width) this.x = 0;
                    else if (this.x < 0) this.x = canvas.width;
                    if (this.y > canvas.height) this.y = 0;
                    else if (this.y < 0) this.y = canvas.height;
                }
            }

            draw() {
                if (!ctx) return;
                ctx.fillStyle = `rgba(0, 245, 255, ${this.opacity})`; // Cyan particles
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        const init = () => {
            particles = [];
            const count = Math.min(100, Math.floor((window.innerWidth * window.innerHeight) / 15000));
            for (let i = 0; i < count; i++) {
                particles.push(new Particle());
            }
        };

        let mouseX = 0;
        let mouseY = 0;

        const handleMouseMove = (e: MouseEvent) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        };

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach((p) => {
                p.update(mouseX, mouseY);
                p.draw();
            });
            if (!still) animationFrameId = requestAnimationFrame(animate);
        };

        // Resizing clears the canvas; redraw the still frame.
        const onResize = () => { resize(); if (still) animate(); };
        window.addEventListener("resize", onResize);
        window.addEventListener("mousemove", handleMouseMove);
        resize();
        init();
        animate();

        return () => {
            window.removeEventListener("resize", onResize);
            window.removeEventListener("mousemove", handleMouseMove);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-0 opacity-40"
            style={{ filter: "blur(0.5px)" }}
        />
    );
}
