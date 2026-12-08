"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";

const LOADING_PHASES = [
    "Initializing ATLAS Engine v9…",
    "Preparing constraint solver & matrix…",
    "Ready to schedule.",
];

export default function WelcomeExperience({ onSkip }) {
    const [progress, setProgress] = useState(0);
    const [phaseIdx, setPhaseIdx] = useState(0);

    useEffect(() => {
        const start = performance.now();
        const duration = 2200;
        let rafId = 0;

        const tick = (now) => {
            const elapsed = now - start;
            const ratio = Math.min(1, elapsed / duration);
            // Smooth easeOutCubic
            const eased = 1 - Math.pow(1 - ratio, 3);
            const pct = Math.round(eased * 100);
            setProgress(pct);
            if (pct >= 85) setPhaseIdx(2);
            else if (pct >= 40) setPhaseIdx(1);

            if (ratio < 1) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                window.setTimeout(() => onSkip?.(), 240);
            }
        };

        rafId = window.requestAnimationFrame(tick);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            window.cancelAnimationFrame(rafId);
            document.body.style.overflow = prevOverflow;
        };
    }, [onSkip]);

    return (
        <motion.div
            role="status"
            aria-label="Loading ATLAS Engine"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
            className="fixed inset-0 z-[98] flex flex-col items-center justify-center overflow-hidden bg-[#0D1C42] px-6 text-white"
        >
            {/* Subtle Radial Glow & Architectural Grid */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                    backgroundImage:
                        "radial-gradient(circle at 50% 45%, rgba(96, 165, 250, 0.35), transparent 58%), linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
                    backgroundSize: "100% 100%, 48px 48px, 48px 48px",
                }}
            />

            <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
                {/* Orbital Ring + Emblem */}
                <div className="relative mb-8 flex h-28 w-28 items-center justify-center">
                    <motion.span
                        aria-hidden="true"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-0 rounded-full border border-dashed border-sky-300/35"
                    />
                    <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.7, 0.35] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute inset-2 rounded-full bg-sky-400/20 blur-md"
                    />
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className="relative grid h-18 w-18 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-md"
                    >
                        <Image
                            src="/fav-icon.png"
                            alt="ATLAS"
                            width={44}
                            height={44}
                            className="h-11 w-11 rounded-xl object-contain"
                            priority
                        />
                    </motion.div>
                </div>

                {/* Brand Wordmark */}
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="space-y-1.5"
                >
                    <div className="inline-flex items-center gap-2">
                        <h1 className="text-3xl font-extrabold tracking-[-0.04em] text-white sm:text-4xl">
                            ATLAS
                        </h1>
                        <span className="rounded-lg border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-extrabold text-sky-200">
                            v9
                        </span>
                    </div>
                    <p className="text-xs font-medium tracking-wide text-slate-300">
                        Automated Academic Timetable Engine
                    </p>
                </motion.div>

                {/* Animated Mini Matrix Cells */}
                <div className="mt-7 grid w-64 grid-cols-5 gap-1.5" aria-hidden="true">
                    {Array.from({ length: 10 }).map((_, idx) => (
                        <motion.span
                            key={idx}
                            initial={{ opacity: 0.15, scale: 0.9 }}
                            animate={{
                                opacity: progress > idx * 9 ? 1 : 0.2,
                                scale: progress > idx * 9 ? 1 : 0.92,
                            }}
                            transition={{ duration: 0.25 }}
                            className={`h-2.5 rounded-full ${
                                idx % 3 === 0
                                    ? "bg-sky-400"
                                    : idx % 2 === 0
                                      ? "bg-emerald-400"
                                      : "bg-white/75"
                            }`}
                        />
                    ))}
                </div>

                {/* Smooth Progress Bar + Status */}
                <div className="mt-6 w-full max-w-xs space-y-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-300 to-emerald-300 transition-[width] duration-75"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
                        <span>{LOADING_PHASES[phaseIdx]}</span>
                        <span className="tabular-nums text-white">{progress}%</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={onSkip}
                    className="mt-6 text-[11px] font-semibold text-slate-400 transition-colors hover:text-white cursor-pointer"
                >
                    Skip intro →
                </button>
            </div>
        </motion.div>
    );
}
