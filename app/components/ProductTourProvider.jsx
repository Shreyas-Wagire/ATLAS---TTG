"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import {
    BookOpen, CheckCircle2, Compass, Play, RotateCcw, Sparkles, X
} from "lucide-react";
import WelcomeExperience from "./WelcomeExperience";
import { FULL_TOUR_ID, MODULE_TOURS } from "../utils/tourDefinitions";
import {
    dismissWelcomePrompt,
    loadTourState,
    markTourCompleted,
    resetAllTours,
} from "../utils/tourStore";

const ProductTourContext = createContext({
    startTour: () => {},
    openTourMenu: () => {},
    closeTourMenu: () => {},
    isTourMenuOpen: false,
    isTourActive: false,
    tourState: { dismissedWelcome: true, completedTours: [] },
    registerNavigator: () => {},
    registerCapabilities: () => {},
});

export function useProductTour() {
    return useContext(ProductTourContext);
}

export function ProductTourProvider({ children }) {
    const [tourState, setTourState] = useState({ dismissedWelcome: true, completedTours: [] });
    const [showWelcome, setShowWelcome] = useState(false);
    const [isTourMenuOpen, setIsTourMenuOpen] = useState(false);
    const [isTourActive, setIsTourActive] = useState(false);
    const [noticeMessage, setNoticeMessage] = useState("");
    const navigatorRef = useRef(null);
    const capabilitiesRef = useRef({ hasData: false, hasTimetable: false, activeView: "home" });
    const activeDriverRef = useRef(null);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            const loaded = loadTourState();
            setTourState(loaded);
            if (!loaded.dismissedWelcome) {
                setShowWelcome(true);
            }
        }, 600);
        return () => window.clearTimeout(timer);
    }, []);

    const registerNavigator = useCallback((fn) => {
        navigatorRef.current = fn;
    }, []);

    const registerCapabilities = useCallback((caps) => {
        capabilitiesRef.current = { ...capabilitiesRef.current, ...caps };
    }, []);

    const handleDismissWelcome = useCallback(() => {
        const next = dismissWelcomePrompt();
        setTourState(next);
        setShowWelcome(false);
    }, []);

    const runDriverSteps = useCallback((steps, tourId) => {
        if (typeof window === "undefined") return;
        if (activeDriverRef.current) {
            try { activeDriverRef.current.destroy(); } catch { /* ignore */ }
        }

        if (!steps || steps.length === 0) {
            setNoticeMessage("Open a workspace or load a workbook first to highlight elements in this module.");
            return;
        }

        const navigateForStep = (step, cb) => {
            if (navigatorRef.current && (step?.targetView || typeof step?.targetStep === "number" || step?.targetConfigTab || step?.targetStudioTab)) {
                navigatorRef.current({
                    view: step.targetView,
                    step: step.targetStep,
                    configTab: step.targetConfigTab,
                    studioTab: step.targetStudioTab,
                });
                window.setTimeout(cb, 160);
            } else {
                cb();
            }
        };

        const resolvedSteps = steps.map((s) => ({
            ...s,
            element: () => {
                const primary = s.element ? document.querySelector(s.element) : null;
                if (primary) return primary;
                if (s.fallbackElement) {
                    const fallback = document.querySelector(s.fallbackElement);
                    if (fallback) return fallback;
                }
                return document.body;
            },
        }));

        const firstStep = steps[0];
        setIsTourActive(true);
        navigateForStep(firstStep, () => {
            const instance = driver({
                showProgress: true,
                progressText: "Step {{current}} of {{total}}",
                allowClose: true,
                overlayColor: "rgba(15, 23, 42, 0.62)",
                stagePadding: 8,
                stageRadius: 14,
                popoverClass: "atlas-driver-popover",
                prevBtnText: "← Previous",
                nextBtnText: "Next →",
                doneBtnText: "Finish",
                steps: resolvedSteps,
                onDestroyed: () => {
                    activeDriverRef.current = null;
                    setIsTourActive(false);
                },
                onNextClick: () => {
                    if (instance.isLastStep()) {
                        const next = markTourCompleted(tourId);
                        setTourState(next);
                        instance.destroy();
                        return;
                    }
                    const nextIdx = instance.getActiveIndex() + 1;
                    const nextStep = steps[nextIdx];
                    navigateForStep(nextStep, () => {
                        instance.moveNext();
                    });
                },
                onPrevClick: () => {
                    const activeIdx = instance.getActiveIndex();
                    if (activeIdx <= 0) return;
                    const prevStep = steps[activeIdx - 1];
                    navigateForStep(prevStep, () => {
                        instance.movePrevious();
                    });
                },
            });

            activeDriverRef.current = instance;
            instance.drive();
        });
    }, []);

    const startTour = useCallback((tourId = FULL_TOUR_ID) => {
        setShowWelcome(false);
        setIsTourMenuOpen(false);
        setNoticeMessage("");

        const caps = capabilitiesRef.current || {};

        if (tourId === FULL_TOUR_ID) {
            const combinedSteps = [];
            MODULE_TOURS.forEach((mod) => {
                const canEnterStage = (!mod.requiresData || caps.hasData) && (!mod.requiresTimetable || caps.hasTimetable);
                mod.steps.forEach((s) => {
                    combinedSteps.push({
                        ...s,
                        targetView: s.targetView || mod.targetView,
                        targetStep: canEnterStage
                            ? (typeof s.targetStep === "number" ? s.targetStep : mod.targetStep)
                            : 1,
                        targetConfigTab: canEnterStage ? (s.targetConfigTab || mod.targetConfigTab) : undefined,
                        targetStudioTab: canEnterStage ? (s.targetStudioTab || mod.targetStudioTab) : undefined,
                    });
                });
            });

            runDriverSteps(combinedSteps, FULL_TOUR_ID);
            return;
        }

        const mod = MODULE_TOURS.find((m) => m.id === tourId);
        if (!mod) return;

        if (mod.requiresData && !caps.hasData) {
            setNoticeMessage(`"${mod.title}" requires an uploaded workbook first. Starting Data Import tour instead.`);
            const fallback = MODULE_TOURS.find((m) => m.id === "data-import");
            if (fallback) {
                const stepsWithNav = fallback.steps.map((s) => ({
                    ...s,
                    targetView: fallback.targetView,
                    targetStep: fallback.targetStep,
                }));
                runDriverSteps(stepsWithNav, fallback.id);
            }
            return;
        }

        if (mod.requiresTimetable && !caps.hasTimetable) {
            setNoticeMessage(`"${mod.title}" requires a generated or imported timetable first.`);
            return;
        }

        const stepsWithNav = mod.steps.map((s) => ({
            ...s,
            targetView: s.targetView || mod.targetView,
            targetStep: typeof s.targetStep === "number" ? s.targetStep : mod.targetStep,
            targetConfigTab: s.targetConfigTab || mod.targetConfigTab,
            targetStudioTab: s.targetStudioTab || mod.targetStudioTab,
        }));
        runDriverSteps(stepsWithNav, mod.id);
    }, [runDriverSteps]);

    const handleResetTours = useCallback(() => {
        const next = resetAllTours();
        setTourState(next);
        setNoticeMessage("Tour progress has been reset.");
    }, []);

    return (
        <ProductTourContext.Provider
            value={{
                startTour,
                openTourMenu: () => setIsTourMenuOpen(true),
                closeTourMenu: () => setIsTourMenuOpen(false),
                isTourMenuOpen,
                isTourActive,
                tourState,
                registerNavigator,
                registerCapabilities,
            }}
        >
            {children}

            {/* First-Time Animated Loading Splash (Shown once per user) */}
            {showWelcome && (
                <WelcomeExperience onSkip={handleDismissWelcome} />
            )}

            {/* Help & Guided Tour Launcher Modal */}
            {isTourMenuOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Help and Guided Tour"
                    className="fixed inset-0 z-[95] flex items-center justify-center bg-[#0f172a]/50 p-4 backdrop-blur-sm"
                    onClick={() => setIsTourMenuOpen(false)}
                >
                    <div
                        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#dce8ef] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#dce8ef] px-6 py-4">
                            <div className="flex items-center gap-3">
                                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-[#005B91]">
                                    <Compass className="h-5 w-5" />
                                </span>
                                <div>
                                    <h2 className="text-base font-extrabold text-[#17212B]">Help &amp; Guided Tour</h2>
                                    <p className="text-xs text-[#005B91]">Interactive step-by-step walkthroughs for every ATLAS module</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsTourMenuOpen(false)}
                                aria-label="Close guided tour menu"
                                className="rounded-xl p-2 text-[#005B91] hover:bg-white hover:text-[#17212B]"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="flex-1 space-y-4 overflow-y-auto p-6">
                            {noticeMessage && (
                                <div className="rounded-xl border border-amber-200 bg-[#FEF3C7] px-4 py-2.5 text-xs font-semibold text-amber-900">
                                    {noticeMessage}
                                </div>
                            )}

                            {/* Complete App Tour Banner */}
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce8ef] bg-white/60 p-4">
                                <div>
                                    <p className="text-xs font-extrabold text-[#17212B]">Complete Application Tour</p>
                                    <p className="mt-0.5 text-[11px] text-[#005B91]">
                                        Walk through all currently available modules from start to finish.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => startTour(FULL_TOUR_ID)}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0D1C42] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#162B5E]"
                                >
                                    <Play className="h-3.5 w-3.5" />
                                    {tourState.completedTours.includes(FULL_TOUR_ID) ? "Restart Full Tour" : "Start Full Tour"}
                                </button>
                            </div>

                            {/* Individual Module Tours */}
                            <div className="grid gap-3 sm:grid-cols-2">
                                {MODULE_TOURS.map((mod) => {
                                    const isDone = tourState.completedTours.includes(mod.id);
                                    return (
                                        <div
                                            key={mod.id}
                                            className="flex flex-col justify-between rounded-2xl border border-[#dce8ef] bg-white p-4"
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <h3 className="text-xs font-extrabold text-[#17212B]">{mod.title}</h3>
                                                    {isDone && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                                            <CheckCircle2 className="h-3 w-3" /> Done
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1 text-[11px] leading-4 text-[#005B91]">{mod.description}</p>
                                            </div>
                                            <div className="mt-3 flex items-center justify-between pt-2">
                                                <span className="text-[10px] font-semibold text-[#005B91]">
                                                    {mod.steps.length} steps
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => startTour(mod.id)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-[#dce8ef] bg-white px-2.5 py-1 text-[11px] font-bold text-[#005B91] hover:bg-white"
                                                >
                                                    {isDone ? <RotateCcw className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                                                    {isDone ? "Restart" : "Start"}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dce8ef] bg-white px-6 py-3.5">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={handleResetTours}
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005B91] hover:text-[#17212B]"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Reset Progress
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsTourMenuOpen(false);
                                        setShowWelcome(true);
                                    }}
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D1C42] hover:underline"
                                >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    Replay Loading Intro
                                </button>
                                <Link
                                    href="/how-to-use"
                                    onClick={() => setIsTourMenuOpen(false)}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#005B91] hover:underline"
                                >
                                    <BookOpen className="h-3.5 w-3.5" />
                                    Open Full User Guide
                                </Link>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsTourMenuOpen(false)}
                                className="rounded-xl bg-[#0D1C42] px-4 py-2 text-xs font-bold text-white hover:bg-[#162B5E]"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </ProductTourContext.Provider>
    );
}
