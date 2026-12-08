"use client";

import React, { useState, useMemo, useRef, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
    Plus, Calendar, Trash2,
    Eye, Archive, Clock,
    Layers, Search, ArrowRight, X, MoreVertical,
    Download, Upload, Copy, Compass,
    LayoutGrid, List, RotateCcw, ShieldCheck, AlertTriangle, FileSpreadsheet
} from "lucide-react";
import {
    getAllSemesters, deleteSemester, resetSemester, setSemesterStatus,
    getSemesterStats, createSemester, getSemesterBackupPayload, importSemesterBackup, rolloverSemester
} from "../utils/semesterStore";

import CreateSemesterModal from "./CreateSemesterModal";
import { useAppFeedback } from "./AppFeedbackProvider";
import { useProductTour } from "./ProductTourProvider";

const STATUS_CONFIG = {
    active: {
        label: "Active",
        badge: "bg-[#E6F4F1] text-emerald-700 border-emerald-200/80",
        dot: "bg-emerald-500",
        accent: "from-[#005B91] via-[#0076b5] to-[#38bdf8]",
    },
    draft: {
        label: "Draft",
        badge: "bg-[#FEF3C7] text-amber-800 border-amber-200/80",
        dot: "bg-amber-400",
        accent: "from-amber-400 via-amber-500 to-orange-400",
    },
    archived: {
        label: "Archived",
        badge: "bg-[#f4f8fc] text-[#5b6b79] border-[#dce8ef]",
        dot: "bg-slate-400",
        accent: "from-slate-300 to-slate-400",
    },
};

function getWorkspaceTitle(semester) {
    const name = semester.name?.trim();
    const legacySemesterName = /^(?:semester\s+(?:[ivx]+|\d+)|sem\s*\d+|(?:odd|even)\s+sem)(?:\s*\([^)]*\)|\s+\d{4}[-–]\d{2,4})?$/i;
    return !name || legacySemesterName.test(name) ? "Timetable workspace" : name;
}

function formatAcademicYear(year) {
    return year ? String(year).replace(/-/g, "–") : "—";
}

function formatShortDate(dateValue) {
    if (!dateValue) return "—";
    return new Date(dateValue).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function WorkspaceMenu({ semester, onStatusChange, onRollover, onExportBackup, onReset, onDelete }) {
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({ top: 0, right: 0 });
    const buttonRef = useRef(null);

    const updatePosition = () => {
        const rect = buttonRef.current?.getBoundingClientRect();
        if (!rect) return;
        const estimatedHeight = 250;
        const openUpward = rect.bottom + estimatedHeight > window.innerHeight - 12 && rect.top > estimatedHeight;
        setCoords({
            top: openUpward ? rect.top - estimatedHeight : rect.bottom + 6,
            right: Math.max(12, window.innerWidth - rect.right),
        });
    };

    useEffect(() => {
        if (!open) return;
        const handleClose = () => setOpen(false);
        const handleKey = (e) => {
            if (e.key === "Escape") setOpen(false);
        };
        window.addEventListener("scroll", handleClose, true);
        window.addEventListener("resize", handleClose);
        window.addEventListener("keydown", handleKey);
        return () => {
            window.removeEventListener("scroll", handleClose, true);
            window.removeEventListener("resize", handleClose);
            window.removeEventListener("keydown", handleKey);
        };
    }, [open]);

    return (
        <div className="relative">
            <button
                ref={buttonRef}
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    if (!open) updatePosition();
                    setOpen((v) => !v);
                }}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-transparent text-[#6f8596] transition-colors hover:border-[#dce8ef] hover:bg-[#EAF6FF]/60 hover:text-[#005B91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40 cursor-pointer"
                title="Workspace options"
                aria-label="Workspace options"
                aria-expanded={open}
            >
                <MoreVertical className="h-4 w-4" />
            </button>

            {open && typeof document !== "undefined" && createPortal(
                <>
                    <div
                        className="fixed inset-0 z-[90]"
                        onClick={(e) => { e.stopPropagation(); setOpen(false); }}
                    />
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{ top: `${coords.top}px`, right: `${coords.right}px` }}
                        className="fixed z-[95] w-44 rounded-2xl border border-[#dce8ef] bg-white py-1.5 text-xs font-semibold text-[#17212B] shadow-[0_18px_40px_-16px_rgba(13,28,66,0.22)]"
                    >
                        <div className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#7c919e]">
                            Status
                        </div>
                        {semester.status !== "active" && (
                            <button
                                type="button"
                                onClick={() => { onStatusChange(semester.id, "active"); setOpen(false); }}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-emerald-700 transition-colors hover:bg-[#E6F4F1] cursor-pointer"
                            >
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                Set as Active
                            </button>
                        )}
                        {semester.status !== "draft" && (
                            <button
                                type="button"
                                onClick={() => { onStatusChange(semester.id, "draft"); setOpen(false); }}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-amber-700 transition-colors hover:bg-[#FEF3C7]/70 cursor-pointer"
                            >
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                Set as Draft
                            </button>
                        )}
                        {semester.status !== "archived" && (
                            <button
                                type="button"
                                onClick={() => { onStatusChange(semester.id, "archived"); setOpen(false); }}
                                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#5b6b79] transition-colors hover:bg-[#f4f8fc] cursor-pointer"
                            >
                                <Archive className="h-3.5 w-3.5 text-[#7c919e]" />
                                Archive
                            </button>
                        )}

                        <div className="my-1 border-t border-[#eef4f8]" />

                        <button
                            type="button"
                            onClick={() => { setOpen(false); onRollover?.(semester.id); }}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#005B91] transition-colors hover:bg-[#EAF6FF] cursor-pointer"
                        >
                            <Copy className="h-3.5 w-3.5" />
                            Rollover Setup
                        </button>
                        <button
                            type="button"
                            onClick={() => { setOpen(false); onExportBackup?.(semester.id); }}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#17212B] transition-colors hover:bg-[#f4f8fc] cursor-pointer"
                        >
                            <Download className="h-3.5 w-3.5 text-[#005B91]" />
                            Export Backup
                        </button>
                        <button
                            type="button"
                            onClick={() => { setOpen(false); onReset?.(semester.id); }}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-amber-700 transition-colors hover:bg-[#FEF3C7]/70 cursor-pointer"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reset Data
                        </button>

                        <div className="my-1 border-t border-[#eef4f8]" />

                        <button
                            type="button"
                            onClick={() => { setOpen(false); onDelete(semester.id); }}
                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-red-600 transition-colors hover:bg-[#FEF2F2] cursor-pointer"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                        </button>
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}

function CoverageRing({ percentage = 0, size = 56, strokeWidth = 5, hasData = true }) {
    const gradId = useId();
    const clamped = Math.min(100, Math.max(0, percentage));
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (clamped / 100) * circumference;

    return (
        <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
                <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="#dce8ef"
                    strokeWidth={strokeWidth}
                />
                {hasData && (
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={`url(#${gradId})`}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        className="transition-all duration-500"
                    />
                )}
                <defs>
                    <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#005B91" />
                        <stop offset="100%" stopColor="#38bdf8" />
                    </linearGradient>
                </defs>
            </svg>
            <span className="absolute text-[11px] font-extrabold tracking-tight text-[#0D1C42] tabular-nums">
                {hasData ? `${clamped}%` : "—"}
            </span>
        </div>
    );
}

function MiniTimetableMatrix({ allocationRate = 0, conflictCount = 0, rows = 3, cols = 5 }) {
    const totalCells = rows * cols;
    const filledCells = Math.round((Math.min(100, Math.max(0, allocationRate)) / 100) * totalCells);
    const clashCells = conflictCount > 0 ? Math.min(conflictCount, Math.max(1, Math.floor(filledCells / 3))) : 0;

    return (
        <div
            aria-hidden="true"
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
            {Array.from({ length: totalCells }, (_, idx) => {
                const isFilled = idx < filledCells;
                const isClash = isFilled && clashCells > 0 && idx >= filledCells - clashCells;
                let cellClass = "bg-[#e3eef6]/80";
                if (isClash) {
                    cellClass = "bg-red-400/80";
                } else if (isFilled) {
                    cellClass = idx % 3 === 0 ? "bg-[#005B91]/85" : idx % 2 === 0 ? "bg-[#0076b5]/70" : "bg-[#38bdf8]/75";
                }
                return (
                    <span
                        key={idx}
                        className={`h-2 rounded-[3px] transition-colors ${cellClass}`}
                    />
                );
            })}
        </div>
    );
}

function SemesterCard({ semester, onEnter, onReset, onDelete, onStatusChange, onExportBackup, onRollover }) {
    const stats = getSemesterStats(semester);
    const cfg = STATUS_CONFIG[semester.status] || STATUS_CONFIG.draft;
    const title = getWorkspaceTitle(semester);
    const reduceMotion = useReducedMotion();

    return (
        <motion.article
            layout={!reduceMotion}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => onEnter(semester)}
            className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border border-[#dce8ef] bg-white shadow-[0_10px_30px_-24px_rgba(0,91,145,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9ed1ef] hover:shadow-[0_22px_44px_-26px_rgba(0,91,145,0.34)]"
        >
            {/* Top ATLAS Accent Strip */}
            <div className={`h-1.5 w-full bg-gradient-to-r ${cfg.accent} opacity-80 transition-opacity group-hover:opacity-100`} />

            <div className="flex flex-1 flex-col p-5">
                {/* Header Badges & Menu */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dce8ef] bg-[#f4f8fc] px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#005B91] tabular-nums">
                            <Calendar className="h-3 w-3 text-[#0076b5]" />
                            AY {formatAcademicYear(semester.academicYear)}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${cfg.badge}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot} ${semester.status === "active" && !reduceMotion ? "animate-pulse" : ""}`} />
                            {cfg.label}
                        </span>
                    </div>

                    <WorkspaceMenu
                        semester={semester}
                        onStatusChange={onStatusChange}
                        onRollover={onRollover}
                        onExportBackup={onExportBackup}
                        onReset={onReset}
                        onDelete={onDelete}
                    />
                </div>

                {/* Title & Department */}
                <div className="mt-4">
                    <h3 className="truncate text-[17px] font-extrabold tracking-[-0.03em] text-[#17212B] transition-colors group-hover:text-[#005B91]">
                        {title}
                    </h3>
                    <p className="mt-1 truncate text-xs font-medium text-[#64748b]">
                        {semester.department || "College-wide timetable workspace"}
                    </p>
                </div>

                {/* ATLAS Schedule Telemetry */}
                {stats.hasData && (
                    <div className="mt-5">
                        <div className="rounded-2xl border border-[#e3eef6] bg-gradient-to-br from-[#f8fbfe] to-[#f1f7fc] p-3.5">
                            <div className="flex items-center gap-3.5">
                                <CoverageRing percentage={stats.allocationRate} size={48} strokeWidth={4.5} hasData />
                                <div className="min-w-0 flex-1 space-y-1.5">
                                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.08em] text-[#5b6b79]">
                                        <span>Matrix</span>
                                        <span className="text-[#005B91] tabular-nums">{stats.allocationRate}%</span>
                                    </div>
                                    <MiniTimetableMatrix
                                        allocationRate={stats.allocationRate}
                                        conflictCount={stats.conflictCount}
                                        rows={3}
                                        cols={5}
                                    />
                                </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#e3eef6] pt-2.5 text-[11px]">
                                <span className={`inline-flex items-center gap-1 font-bold ${stats.conflictCount === 0 ? "text-emerald-700" : "text-red-600"}`}>
                                    {stats.conflictCount === 0 ? (
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                    ) : (
                                        <AlertTriangle className="h-3.5 w-3.5" />
                                    )}
                                    <span className="tabular-nums">{stats.conflictCount}</span>
                                    <span>{stats.conflictCount === 1 ? "clash" : "clashes"}</span>
                                </span>
                                <span className="rounded-md bg-white px-2 py-0.5 font-bold text-[#0D1C42] ring-1 ring-[#dce8ef] tabular-nums">
                                    Quality {stats.validationScore}
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Footer Actions */}
                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#edf4f8] pt-3.5">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#7c919e] tabular-nums">
                        <Clock className="h-3 w-3 text-[#94a8b6]" />
                        {formatShortDate(semester.updatedAt || semester.createdAt)}
                    </span>

                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onReset?.(semester.id); }}
                            title="Reset workspace data"
                            aria-label={`Reset ${title}`}
                            className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[#64748b] transition-colors hover:bg-[#FEF3C7]/80 hover:text-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 cursor-pointer"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset</span>
                        </button>

                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); onEnter(semester); }}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#005B91] px-3.5 text-xs font-bold text-white shadow-[0_6px_16px_-10px_rgba(0,91,145,0.8)] transition-all hover:bg-[#004A76] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/50 cursor-pointer"
                        >
                            {semester.status === "archived" ? (
                                <>
                                    <Eye className="h-3.5 w-3.5" />
                                    <span>View</span>
                                </>
                            ) : (
                                <>
                                    <span>Open</span>
                                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </motion.article>
    );
}

function SemesterListRow({ semester, onEnter, onReset, onDelete, onStatusChange, onExportBackup, onRollover }) {
    const stats = getSemesterStats(semester);
    const cfg = STATUS_CONFIG[semester.status] || STATUS_CONFIG.draft;
    const title = getWorkspaceTitle(semester);

    return (
        <motion.div
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => onEnter(semester)}
            className="group flex cursor-pointer flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#f4f9fd] sm:px-5 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
        >
            {/* Left: Status, Title, Meta */}
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${cfg.dot}`} title={cfg.label} />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-extrabold tracking-[-0.02em] text-[#17212B] transition-colors group-hover:text-[#005B91]">
                            {title}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#dce8ef] bg-[#f4f8fc] px-2 py-0.5 text-[10px] font-bold text-[#005B91]">
                            AY {formatAcademicYear(semester.academicYear)}
                        </span>
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${cfg.badge}`}>
                            {cfg.label}
                        </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-[#64748b]">
                        {semester.department || "College-wide workspace"} · Updated {formatShortDate(semester.updatedAt || semester.createdAt)}
                    </p>
                </div>
            </div>

            {/* Middle: ATLAS Schedule Telemetry */}
            <div className="flex shrink-0 items-center gap-4 pl-6 lg:pl-0">
                {stats.hasData ? (
                    <div className="flex items-center gap-4 text-xs tabular-nums">
                        <div className="flex items-center gap-2">
                            <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-[#dce8ef] sm:block">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-[#005B91] to-[#38bdf8]"
                                    style={{ width: `${Math.min(100, Math.max(4, stats.allocationRate))}%` }}
                                />
                            </div>
                            <span className="font-bold text-[#17212B]">{stats.allocationRate}%</span>
                        </div>
                        <span className={`inline-flex items-center gap-1 font-bold ${stats.conflictCount === 0 ? "text-emerald-700" : "text-red-600"}`}>
                            {stats.conflictCount === 0 ? <ShieldCheck className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
                            {stats.conflictCount} {stats.conflictCount === 1 ? "clash" : "clashes"}
                        </span>
                        <span className="hidden rounded-md bg-[#f4f8fc] px-2 py-0.5 font-bold text-[#0D1C42] ring-1 ring-[#dce8ef] sm:inline-block">
                            Q {stats.validationScore}
                        </span>
                    </div>
                ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7c919e]">
                        <FileSpreadsheet className="h-3.5 w-3.5 text-[#005B91]" />
                        Awaiting workbook
                    </span>
                )}
            </div>

            {/* Right: Actions */}
            <div className="flex shrink-0 items-center justify-end gap-1.5 pl-6 lg:pl-0">
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onReset?.(semester.id); }}
                    title="Reset workspace data"
                    aria-label={`Reset ${title}`}
                    className="inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[#64748b] transition-colors hover:bg-[#FEF3C7]/80 hover:text-amber-800 cursor-pointer"
                >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset</span>
                </button>

                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onEnter(semester); }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#005B91] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#004A76] cursor-pointer"
                >
                    {semester.status === "archived" ? (
                        <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                        </>
                    ) : (
                        <>
                            <span>Open</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </>
                    )}
                </button>

                <WorkspaceMenu
                    semester={semester}
                    onStatusChange={onStatusChange}
                    onRollover={onRollover}
                    onExportBackup={onExportBackup}
                    onReset={onReset}
                    onDelete={onDelete}
                />
            </div>
        </motion.div>
    );
}

export default function SemesterDashboard({ onEnterSemester, createRequested = false, onCreateRequestHandled, onSemestersChanged }) {
    const { notifySuccess, notifyError, confirmDelete } = useAppFeedback();
    const { startTour } = useProductTour();
    const [semesters, setSemesters] = useState(() => getAllSemesters());
    const [showModal, setShowModal] = useState(false);
    const [filter, setFilter] = useState("all"); // 'all' | 'active' | 'draft' | 'archived'
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'list'
    const backupInputRef = useRef(null);

    const refresh = () => {
        const updated = getAllSemesters();
        setSemesters(updated);
        onSemestersChanged?.(updated[0] || null);
    };

    useEffect(() => {
        if (!createRequested) return;
        const timer = window.setTimeout(() => {
            setShowModal(true);
            onCreateRequestHandled?.();
        }, 0);
        return () => window.clearTimeout(timer);
    }, [createRequested, onCreateRequestHandled]);

    const handleCreate = (data) => {
        try {
            const newSem = createSemester(data);
            setShowModal(false);
            refresh();
            onEnterSemester(newSem);
        } catch (err) {
            notifyError("Duplicate workspace", [err?.message || "A workspace with this name and academic year already exists."]);
        }
    };

    const handleReset = (id) => {
        const target = semesters.find((s) => s.id === id);
        confirmDelete({
            title: "Reset Semester Workspace",
            message: `Reset "${target?.name || "this workspace"}"? All uploaded workbooks, constraints, and generated timetables will be cleared while keeping the workspace itself.`,
            confirmLabel: "Reset Workspace",
            onConfirm: () => {
                resetSemester(id);
                refresh();
                notifySuccess(`Reset workspace "${target?.name || "Semester"}"`);
            },
        });
    };

    const handleDelete = (id) => {
        const target = semesters.find((s) => s.id === id);
        confirmDelete({
            title: "Delete Semester Workspace",
            message: `Permanently delete "${target?.name || "this workspace"}"? All saved timetables and settings for this workspace will be lost.`,
            confirmLabel: "Delete Workspace",
            onConfirm: () => {
                deleteSemester(id);
                refresh();
                notifySuccess(`Deleted workspace "${target?.name || "Semester"}"`);
            },
        });
    };

    const handleStatusChange = (id, newStatus) => {
        setSemesterStatus(id, newStatus);
        refresh();
    };

    const handleExportBackup = (id) => {
        const payload = getSemesterBackupPayload(id);
        if (!payload) return;
        const safeName = String(payload.semester?.name || "workspace").replace(/[^a-z0-9_-]/gi, "_");
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${safeName}.atlas.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        notifySuccess(`Exported workspace backup "${safeName}.atlas.json"`);
    };

    const handleImportBackup = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const parsed = JSON.parse(String(ev.target?.result || "{}"));
                const imported = importSemesterBackup(parsed);
                if (!imported) {
                    notifyError("Invalid backup file", ["Selected JSON is not a valid ATLAS workspace backup."]);
                    return;
                }
                refresh();
                notifySuccess(`Imported workspace "${imported.name}"`);
            } catch {
                notifyError("Failed to parse backup", ["Ensure the file is a valid .atlas.json backup."]);
            }
        };
        reader.readAsText(file);
        e.target.value = "";
    };

    const handleRollover = (id) => {
        const rolled = rolloverSemester(id);
        if (!rolled) return;
        refresh();
        notifySuccess(`Rolled over setup to "${rolled.name}"`, [
            "Copied rooms, global constraints, sync rules, and faculty availability.",
        ]);
    };

    const counts = useMemo(() => ({
        all: semesters.length,
        active: semesters.filter((s) => s.status === "active").length,
        draft: semesters.filter((s) => s.status === "draft").length,
        archived: semesters.filter((s) => s.status === "archived").length,
    }), [semesters]);

    const filtered = useMemo(() => {
        return semesters.filter((s) => {
            const matchesFilter = filter === "all" || s.status === filter;
            if (!matchesFilter) return false;
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            return (
                (s.name && s.name.toLowerCase().includes(q)) ||
                (s.academicYear && s.academicYear.toLowerCase().includes(q)) ||
                (s.department && s.department.toLowerCase().includes(q))
            );
        });
    }, [semesters, filter, searchQuery]);

    return (
        <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
            {/* Compact Workspace Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-xl font-extrabold tracking-[-0.03em] text-[#17212B] sm:text-2xl">
                        Academic Timetable Workspaces
                    </h1>
                    <p className="mt-0.5 text-xs font-medium text-[#5b6b79] sm:text-sm">
                        Coordinate academic years, scheduling constraints, and conflict-free timetables.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <input
                        ref={backupInputRef}
                        type="file"
                        accept=".json,.atlas.json"
                        onChange={handleImportBackup}
                        className="hidden"
                        aria-label="Import workspace backup"
                    />
                    <button
                        type="button"
                        onClick={() => startTour()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#dce8ef] bg-white px-3 text-xs font-semibold text-[#5b6b79] transition-colors hover:border-[#b6d7eb] hover:bg-[#EAF6FF]/60 hover:text-[#005B91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40 cursor-pointer"
                    >
                        <Compass className="h-3.5 w-3.5" />
                        <span>Tour</span>
                    </button>
                    <button
                        type="button"
                        data-tour="semesters-import-backup"
                        onClick={() => backupInputRef.current?.click()}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#dce8ef] bg-white px-3 text-xs font-semibold text-[#17212B] transition-colors hover:border-[#b6d7eb] hover:bg-[#EAF6FF]/60 hover:text-[#005B91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40 cursor-pointer"
                    >
                        <Upload className="h-3.5 w-3.5 text-[#005B91]" />
                        <span>Import</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#005B91] px-4 text-xs font-extrabold text-white shadow-[0_8px_20px_-10px_rgba(0,91,145,0.8)] transition-all hover:bg-[#004A76] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/50 cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        <span>New workspace</span>
                    </button>
                </div>
            </div>

            {/* Unified ATLAS Filter, Search & View Bar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                    data-tour="semesters-filters"
                    className="inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-[#dce8ef] bg-white p-1 shadow-2xs no-scrollbar"
                >
                    {[
                        { key: "all", label: "All" },
                        { key: "active", label: "Active" },
                        { key: "draft", label: "Draft" },
                        { key: "archived", label: "Archived" },
                    ].map(({ key, label }) => {
                        const isSelected = filter === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setFilter(key)}
                                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                    isSelected ? "text-white" : "text-[#5b6b79] hover:text-[#005B91]"
                                }`}
                            >
                                {isSelected && (
                                    <motion.span
                                        layoutId="atlas-workspace-filter"
                                        className="absolute inset-0 rounded-xl bg-[#005B91] shadow-[0_4px_12px_-4px_rgba(0,91,145,0.5)]"
                                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                                    />
                                )}
                                <span className="relative">{label}</span>
                                <span className={`relative text-[10px] font-extrabold tabular-nums ${isSelected ? "text-[#d9f0ff]" : "text-[#8fa3b0]"}`}>
                                    {counts[key]}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative flex-1 sm:w-64">
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7c919e]" />
                        <input
                            type="text"
                            placeholder="Search workspaces..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-10 w-full rounded-xl border border-[#dce8ef] bg-white pl-9 pr-8 text-xs font-medium text-[#17212B] placeholder-[#8fa3b0] transition-colors focus:border-[#005B91] focus:outline-none focus:ring-4 focus:ring-[#005B91]/10"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                aria-label="Clear search"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8fa3b0] hover:text-[#17212B] cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    <div
                        role="group"
                        aria-label="Workspace view mode"
                        className="inline-flex h-10 shrink-0 items-center gap-0.5 rounded-xl border border-[#dce8ef] bg-white p-1"
                    >
                        <button
                            type="button"
                            onClick={() => setViewMode("grid")}
                            aria-pressed={viewMode === "grid"}
                            title="Grid view"
                            className={`grid h-8 w-8 place-items-center rounded-lg transition-colors cursor-pointer ${
                                viewMode === "grid"
                                    ? "bg-[#EAF6FF] text-[#005B91]"
                                    : "text-[#8fa3b0] hover:text-[#005B91]"
                            }`}
                        >
                            <LayoutGrid className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("list")}
                            aria-pressed={viewMode === "list"}
                            title="List view"
                            className={`grid h-8 w-8 place-items-center rounded-lg transition-colors cursor-pointer ${
                                viewMode === "list"
                                    ? "bg-[#EAF6FF] text-[#005B91]"
                                    : "text-[#8fa3b0] hover:text-[#005B91]"
                            }`}
                        >
                            <List className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Content Area */}
            {semesters.length === 0 ? (
                <div className="relative mx-auto flex max-w-lg flex-col items-center overflow-hidden rounded-[24px] border border-dashed border-[#c9dfee] bg-white p-10 text-center">
                    <div aria-hidden="true" className="atlas-grid-bg pointer-events-none absolute inset-0 opacity-40" />
                    <div className="relative mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#EAF6FF] text-[#005B91]">
                        <Layers className="h-5 w-5" />
                    </div>
                    <h3 className="relative text-base font-extrabold tracking-[-0.02em] text-[#17212B]">
                        No workspaces yet
                    </h3>
                    <p className="relative mt-1.5 text-xs leading-5 text-[#64748b]">
                        Create an academic year workspace to upload your workbook, configure rules, and generate timetables.
                    </p>
                    <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="relative mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#005B91] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#004A76] cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Create first workspace</span>
                    </button>
                </div>
            ) : filtered.length === 0 ? (
                <div className="mx-auto max-w-md rounded-[22px] border border-[#dce8ef] bg-white p-8 text-center">
                    <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-[#EAF6FF] text-[#005B91]">
                        <Search className="h-4 w-4" />
                    </div>
                    <h4 className="text-sm font-extrabold text-[#17212B]">No matching workspaces</h4>
                    <p className="mt-1 text-xs text-[#64748b]">
                        {searchQuery ? `No results for "${searchQuery}".` : `No ${filter} workspaces available.`}
                    </p>
                    <button
                        type="button"
                        onClick={() => { setFilter("all"); setSearchQuery(""); }}
                        className="mt-4 inline-flex h-8 items-center rounded-xl border border-[#dce8ef] bg-[#f4f8fc] px-3 text-xs font-bold text-[#005B91] hover:bg-[#EAF6FF] cursor-pointer"
                    >
                        Clear filters
                    </button>
                </div>
            ) : viewMode === "list" ? (
                <div className="overflow-hidden rounded-[22px] border border-[#dce8ef] bg-white divide-y divide-[#eef4f8] shadow-[0_10px_30px_-24px_rgba(0,91,145,0.22)]">
                    <AnimatePresence mode="popLayout">
                        {filtered.map((sem) => (
                            <SemesterListRow
                                key={sem.id}
                                semester={sem}
                                onEnter={onEnterSemester}
                                onReset={handleReset}
                                onDelete={handleDelete}
                                onStatusChange={handleStatusChange}
                                onExportBackup={handleExportBackup}
                                onRollover={handleRollover}
                            />
                        ))}
                    </AnimatePresence>
                </div>
            ) : (
                <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                        {filtered.map((sem) => (
                            <SemesterCard
                                key={sem.id}
                                semester={sem}
                                onEnter={onEnterSemester}
                                onReset={handleReset}
                                onDelete={handleDelete}
                                onStatusChange={handleStatusChange}
                                onExportBackup={handleExportBackup}
                                onRollover={handleRollover}
                            />
                        ))}
                    </AnimatePresence>
                </motion.div>
            )}

            {/* Create Workspace Modal */}
            {showModal && (
                <CreateSemesterModal
                    onClose={() => setShowModal(false)}
                    onCreate={handleCreate}
                />
            )}
        </div>
    );
}
