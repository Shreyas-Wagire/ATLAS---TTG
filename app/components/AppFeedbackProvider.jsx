"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Play, Trash2, Volume2, VolumeX, X } from "lucide-react";
import {
    getSoundSettings,
    playClickSound,
    playDangerSound,
    playGenerationSound,
    playSoundByKey,
    playSuccessSound,
    saveSoundSettings,
} from "../utils/sfx";

const AppFeedbackContext = createContext(null);

const TOAST_DURATION_MS = 5000;

export function AppFeedbackProvider({ children }) {
    const [toasts, setToasts] = useState([]);
    const [deleteDialog, setDeleteDialog] = useState(null);
    const [soundOpen, setSoundOpen] = useState(false);
    const [soundSettings, setSoundSettings] = useState(() => getSoundSettings());

    const updateSoundSettings = useCallback((updater) => {
        setSoundSettings((prev) => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            saveSoundSettings(next);
            return next;
        });
    }, []);

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const pushToast = useCallback((type, title, details = [], options = {}) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const detailList = Array.isArray(details)
            ? details.filter(Boolean)
            : details
                ? [String(details)]
                : [];

        if (options.sound === "generation") {
            playGenerationSound();
        } else if (type === "success") {
            playSuccessSound();
        } else if (type === "error") {
            playDangerSound();
        }

        setToasts((prev) => [...prev.slice(-4), { id, type, title, details: detailList }]);

        setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== id));
        }, TOAST_DURATION_MS);

        return id;
    }, []);

    const notifySuccess = useCallback(
        (title, details = [], options = {}) => pushToast("success", title, details, options),
        [pushToast]
    );

    const notifyError = useCallback(
        (title, details = [], options = {}) => pushToast("error", title, details, options),
        [pushToast]
    );

    const notifyInfo = useCallback(
        (title, details = [], options = {}) => pushToast("info", title, details, options),
        [pushToast]
    );

    const confirmDelete = useCallback(({
        title = "Confirm Deletion",
        message = "Are you sure you want to delete this item? This action cannot be undone.",
        confirmLabel = "Delete",
        onConfirm,
    }) => {
        playDangerSound();
        setDeleteDialog({ title, message, confirmLabel, onConfirm });
    }, []);

    // Global click sound on interactive controls across the whole site
    useEffect(() => {
        const handleGlobalClick = (e) => {
            const target = e.target;
            if (!target || typeof target.closest !== "function") return;
            const interactive = target.closest("button, [role='button'], a[href]");
            if (!interactive || interactive.disabled) return;
            playClickSound();
        };
        document.addEventListener("click", handleGlobalClick, true);
        return () => document.removeEventListener("click", handleGlobalClick, true);
    }, []);

    // Close delete confirmation modal on Escape
    useEffect(() => {
        if (!deleteDialog) return undefined;
        const onKey = (e) => {
            if (e.key === "Escape") setDeleteDialog(null);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [deleteDialog]);

    const handleConfirmDelete = () => {
        const fn = deleteDialog?.onConfirm;
        setDeleteDialog(null);
        if (typeof fn === "function") fn();
    };

    return (
        <AppFeedbackContext.Provider
            value={{
                notifySuccess,
                notifyError,
                notifyInfo,
                confirmDelete,
                dismissToast,
            }}
        >
            {children}

            {/* Global Bottom-Right Toast Stack (5s auto-dismiss) */}
            {toasts.length > 0 && (
                <div
                    aria-live="polite"
                    className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
                >
                    {toasts.map((toast) => {
                        const isError = toast.type === "error";
                        const isSuccess = toast.type === "success";
                        return (
                            <div
                                key={toast.id}
                                role={isError ? "alert" : "status"}
                                className={`pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 shadow-2xl text-xs backdrop-blur-sm ${
                                    isError
                                        ? "bg-[#FEF2F2]/95 border-rose-300 text-rose-950"
                                        : isSuccess
                                            ? "bg-[#E6F4F1]/95 border-emerald-300 text-emerald-950"
                                            : "bg-[#EAF6FF]/95 border-sky-300 text-sky-950"
                                }`}
                            >
                                <div className="flex items-start gap-2.5 min-w-0">
                                    {isError ? (
                                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                    ) : isSuccess ? (
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    ) : (
                                        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                                    )}
                                    <div className="space-y-1 min-w-0">
                                        <p className="font-extrabold leading-snug">{toast.title}</p>
                                        {toast.details.length > 0 && (
                                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] font-medium">
                                                {toast.details.map((msg, idx) => (
                                                    <li key={idx} className="break-words">{msg}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => dismissToast(toast.id)}
                                    className="p-0.5 rounded-md hover:bg-black/5 shrink-0 cursor-pointer"
                                    aria-label="Close notification"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Global Delete Confirmation Modal */}
            {deleteDialog && (
                <div
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
                    onClick={() => setDeleteDialog(null)}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="atlas-delete-modal-title"
                        className="w-full max-w-md rounded-2xl bg-white border border-[#dce8ef] shadow-2xl p-5 sm:p-6 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                                <Trash2 className="w-5 h-5" />
                            </div>
                            <div className="space-y-1">
                                <h3 id="atlas-delete-modal-title" className="text-sm font-extrabold text-[#005B91]">
                                    {deleteDialog.title}
                                </h3>
                                <p className="text-xs text-[#005B91] leading-relaxed font-medium">
                                    {deleteDialog.message}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#dce8ef]">
                            <button
                                type="button"
                                onClick={() => setDeleteDialog(null)}
                                className="px-4 py-2 rounded-xl border border-[#dce8ef] bg-white hover:bg-white text-xs font-extrabold text-[#005B91] transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDelete}
                                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition-colors shadow-xs cursor-pointer"
                            >
                                {deleteDialog.confirmLabel || "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Global Floating Sound Control Panel */}
            <div className="atlas-sound-control fixed bottom-5 left-5 z-[95] flex flex-col items-start gap-2">
                {soundOpen && (
                    <div
                        role="dialog"
                        aria-label="Sound control panel"
                        className="w-72 rounded-2xl bg-white/95 backdrop-blur-md border border-[#dce8ef] shadow-2xl p-4 space-y-3.5 text-xs atlas-reveal"
                    >
                        <div className="flex items-center justify-between border-b border-[#dce8ef] pb-2.5">
                            <div className="flex items-center gap-2 font-extrabold text-[#005B91]">
                                {soundSettings.muted ? (
                                    <VolumeX className="w-4 h-4 text-rose-600" />
                                ) : (
                                    <Volume2 className="w-4 h-4 text-[#005B91]" />
                                )}
                                <span>Sound Control Panel</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSoundOpen(false)}
                                className="p-1 rounded-lg hover:bg-white text-[#005B91] cursor-pointer"
                                aria-label="Close sound panel"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>

                        {/* Master Mute & Volume */}
                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-[#005B91]">Master Audio</span>
                                <button
                                    type="button"
                                    onClick={() => updateSoundSettings((s) => ({ ...s, muted: !s.muted }))}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                                        soundSettings.muted
                                            ? "bg-[#FEF2F2] text-rose-700 border-rose-200"
                                            : "bg-[#E6F4F1] text-emerald-700 border-emerald-200"
                                    }`}
                                >
                                    {soundSettings.muted ? "Muted" : "Enabled"}
                                </button>
                            </div>

                            <label className="block space-y-1">
                                <div className="flex items-center justify-between text-[11px] font-semibold text-[#005B91]">
                                    <span>Volume</span>
                                    <span className="font-extrabold text-[#005B91]">
                                        {Math.round((soundSettings.volume ?? 0.55) * 100)}%
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={Math.round((soundSettings.volume ?? 0.55) * 100)}
                                    onChange={(e) =>
                                        updateSoundSettings((s) => ({
                                            ...s,
                                            muted: false,
                                            volume: Number(e.target.value) / 100,
                                        }))
                                    }
                                    className="w-full accent-[#005B91] cursor-pointer"
                                />
                            </label>
                        </div>

                        {/* Individual Sound Toggles & Test */}
                        <div className="space-y-1.5 pt-2 border-t border-[#dce8ef]">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#005B91]">
                                Individual SFX Channels
                            </p>
                            {[
                                ["click", "Click SFX"],
                                ["success", "Success Toast SFX"],
                                ["danger", "Error / Delete SFX"],
                                ["generation", "TT Generation SFX"],
                            ].map(([key, label]) => {
                                const isOn = soundSettings.enabled?.[key] !== false;
                                return (
                                    <div
                                        key={key}
                                        className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 border border-[#dce8ef]"
                                    >
                                        <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#005B91] text-[11px]">
                                            <input
                                                type="checkbox"
                                                checked={isOn}
                                                onChange={(e) =>
                                                    updateSoundSettings((s) => ({
                                                        ...s,
                                                        enabled: { ...s.enabled, [key]: e.target.checked },
                                                    }))
                                                }
                                                className="accent-[#005B91]"
                                            />
                                            <span>{label}</span>
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => playSoundByKey(key, true)}
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#dce8ef] hover:border-[#005B91] text-[10px] font-extrabold text-[#005B91] cursor-pointer"
                                            title={`Test ${label}`}
                                        >
                                            <Play className="w-2.5 h-2.5" />
                                            Test
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => setSoundOpen((o) => !o)}
                    aria-expanded={soundOpen}
                    aria-label="Open sound control panel"
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border shadow-lg text-xs font-extrabold backdrop-blur-md transition-all cursor-pointer ${
                        soundSettings.muted
                            ? "bg-[#FEF2F2]/95 border-rose-200 text-rose-800 hover:bg-[#FEF2F2]"
                            : "bg-white/95 border-[#dce8ef] text-[#005B91] hover:border-[#005B91]"
                    }`}
                >
                    {soundSettings.muted ? (
                        <VolumeX className="w-3.5 h-3.5 text-rose-600" />
                    ) : (
                        <Volume2 className="w-3.5 h-3.5 text-[#005B91]" />
                    )}
                    <span suppressHydrationWarning>{soundSettings.muted ? "Muted" : `Sound ${Math.round((soundSettings.volume ?? 0.55) * 100)}%`}</span>
                </button>
            </div>
        </AppFeedbackContext.Provider>
    );
}

export function useAppFeedback() {
    const ctx = useContext(AppFeedbackContext);
    if (!ctx) {
        return {
            notifySuccess: () => {},
            notifyError: () => {},
            notifyInfo: () => {},
            confirmDelete: ({ onConfirm }) => { if (typeof onConfirm === "function") onConfirm(); },
            dismissToast: () => {},
        };
    }
    return ctx;
}
