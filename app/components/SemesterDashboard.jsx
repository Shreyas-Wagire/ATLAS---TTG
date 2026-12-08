"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Plus, Calendar, Trash2,
    Eye, Archive, Clock,
    CheckCircle2, Layers,
    Search, ArrowRight, X, MoreVertical,
    FileSpreadsheet, Download, Upload, Copy, Compass
} from "lucide-react";
import {
    getAllSemesters, deleteSemester, archiveSemester, setSemesterStatus,
    getSemesterStats, createSemester, getSemesterBackupPayload, importSemesterBackup, rolloverSemester
} from "../utils/semesterStore";

import CreateSemesterModal from "./CreateSemesterModal";
import { useAppFeedback } from "./AppFeedbackProvider";
import { useProductTour } from "./ProductTourProvider";

const STATUS_CONFIG = {
    active: {
        label: "Active",
        badge: "bg-[#E6F4F1] text-emerald-700 border-emerald-200",
        dot: "bg-emerald-500",
    },
    draft: {
        label: "Draft",
        badge: "bg-[#FEF3C7] text-amber-700 border-amber-200",
        dot: "bg-amber-400",
    },
    archived: {
        label: "Archived",
        badge: "bg-white text-[#64748b] border-[#dce8ef]",
        dot: "bg-slate-400",
    },
};

function getWorkspaceTitle(semester) {
    const name = semester.name?.trim();
    const legacySemesterName = /^(?:semester\s+(?:[ivx]+|\d+)|sem\s*\d+|(?:odd|even)\s+sem)(?:\s*\([^)]*\)|\s+\d{4}[-–]\d{2,4})?$/i;
    return !name || legacySemesterName.test(name) ? "Timetable workspace" : name;
}

function formatAcademicYear(year) {
    return year ? String(year).replace(/-/g, "–") : "Academic year not set";
}

function SemesterCard({ semester, onEnter, onDelete, onStatusChange, onExportBackup, onRollover }) {
    const stats = getSemesterStats(semester);
    const cfg = STATUS_CONFIG[semester.status] || STATUS_CONFIG.draft;
    const [showMenu, setShowMenu] = useState(false);

    const createdDate = new Date(semester.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit", month: "short", year: "numeric"
    });
    const updatedDate = new Date(semester.updatedAt).toLocaleDateString("en-IN", {
        day: "2-digit", month: "short", year: "numeric"
    });

    return (
        <motion.article
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            whileHover={{ y: -2, boxShadow: "0 18px 38px -28px rgba(0,62,100,0.28)" }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="group relative flex flex-col justify-between overflow-visible rounded-2xl border border-[#dce8ef] bg-white shadow-[0_8px_28px_-24px_rgba(0,62,100,0.28)]"
        >
            <div className="flex flex-1 flex-col gap-4 p-5">
                {/* Header: Badges & Actions */}
                <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dce8ef] bg-white px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#005B91]">
                            <Calendar className="h-3 w-3 text-[#005B91]" />
                            AY {semester.academicYear ? formatAcademicYear(semester.academicYear) : "—"}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${cfg.badge}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
                            {cfg.label}
                        </span>
                    </div>

                    {/* Quick Menu / Actions */}
                    <div className="relative">
                        <button
                            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#8795a0] transition-colors hover:bg-white hover:text-[#005B91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40"
                            title="Workspace options"
                            aria-label="Workspace options"
                        >
                            <MoreVertical className="w-4 h-4" />
                        </button>

                        {showMenu && (
                            <>
                                <div
                                    className="fixed inset-0 z-30"
                                    onClick={(e) => { e.stopPropagation(); setShowMenu(false); }}
                                />
                                <div className="absolute right-0 top-7 z-40 w-40 bg-white rounded-xl shadow-xl border border-[#dce8ef]/60 py-1 text-xs font-semibold animate-in fade-in zoom-in-95 duration-150">
                                    <div className="px-3 py-1 text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider border-b border-[#dce8ef]">
                                        Status
                                    </div>
                                    {semester.status !== "active" && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onStatusChange(semester.id, "active"); setShowMenu(false); }}
                                            className="w-full text-left px-3 py-1.5 hover:bg-[#E6F4F1] text-emerald-700 flex items-center gap-2 cursor-pointer"
                                        >
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            Set as Active
                                        </button>
                                    )}
                                    {semester.status !== "draft" && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onStatusChange(semester.id, "draft"); setShowMenu(false); }}
                                            className="w-full text-left px-3 py-1.5 hover:bg-[#FEF3C7] text-amber-700 flex items-center gap-2 cursor-pointer"
                                        >
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                                            Set as Draft
                                        </button>
                                    )}
                                    {semester.status !== "archived" && (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onStatusChange(semester.id, "archived"); setShowMenu(false); }}
                                            className="w-full text-left px-3 py-1.5 hover:bg-white text-[#64748b] flex items-center gap-2 cursor-pointer"
                                        >
                                            <Archive className="w-3.5 h-3.5 text-slate-400" />
                                            Archive
                                        </button>
                                    )}
                                    <div className="border-t border-[#dce8ef] my-1" />
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setShowMenu(false); onRollover?.(semester.id); }}
                                        className="w-full text-left px-3 py-1.5 hover:bg-[#EAF6FF] text-sky-700 flex items-center gap-2 cursor-pointer"
                                    >
                                        <Copy className="w-3.5 h-3.5" />
                                        Rollover Setup
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setShowMenu(false); onExportBackup?.(semester.id); }}
                                        className="w-full text-left px-3 py-1.5 hover:bg-[#E6F4F1] text-teal-700 flex items-center gap-2 cursor-pointer"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        Export Backup (.json)
                                    </button>
                                    <div className="border-t border-[#dce8ef] my-1" />
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setShowMenu(false); onDelete(semester.id); }}
                                        className="w-full text-left px-3 py-1.5 hover:bg-[#FEF2F2] text-red-600 flex items-center gap-2 cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        Delete
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Workspace Title & Meta */}
                <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold leading-tight tracking-[-0.03em] text-[#17212B] transition-colors duration-200 group-hover:text-[#005B91]">
                        {getWorkspaceTitle(semester)}
                    </h3>
                    <p className="mt-1.5 flex min-w-0 items-center gap-1.5 text-xs font-medium text-[#17212B]">
                        {semester.department && (
                            <>
                                <span className="truncate">{semester.department}</span>
                                <span className="text-[#cbd5e1]">·</span>
                                <span className="truncate">All year levels</span>
                            </>
                        )}
                        {!semester.department && (
                            <span className="truncate">All year levels</span>
                        )}
                    </p>
                </div>

                {stats.hasData ? (
                    <div className="grid grid-cols-3 divide-x divide-[#e3edf3] rounded-xl border border-[#dce8ef] bg-white px-2 py-3">
                        <div className="text-center">
                            <div className={`text-sm font-extrabold ${stats.allocationRate === 100 ? "text-[#005B91]" : stats.allocationRate > 0 ? "text-amber-600" : "text-[#94a3b8]"}`}>{stats.allocationRate}%</div>
                            <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#83928d]">Allocated</div>
                        </div>
                        <div className="text-center">
                            <div className={`text-sm font-extrabold ${stats.conflictCount === 0 ? "text-[#005B91]" : "text-red-600"}`}>{stats.conflictCount}</div>
                            <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#83928d]">Conflicts</div>
                        </div>
                        <div className="text-center">
                            <div className={`text-sm font-extrabold ${stats.validationScore >= 90 ? "text-[#005B91]" : stats.validationScore > 70 ? "text-amber-600" : "text-[#005B91]"}`}>{stats.validationScore}</div>
                            <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#83928d]">Quality</div>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#dce8ef] bg-white px-3.5 py-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-[#005B91] shadow-[0_2px_8px_rgba(0,62,100,0.06)]"><FileSpreadsheet className="h-4 w-4" /></span>
                        <span className="min-w-0"><span className="block text-xs font-bold text-[#005B91]">Ready for workbook</span><span className="mt-0.5 block text-[10px] text-[#81909a]">Course loads for all year levels</span></span>
                    </div>
                )}

                {/* Timestamps */}
                <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] font-medium text-[#8997a1]">
                    <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-[#a0adb6]" />
                        Created {createdDate}
                    </span>
                    {semester.status === "active" && (
                        <span className="flex items-center gap-1 text-[#005B91] font-semibold">
                            <CheckCircle2 className="h-3 w-3 text-[#005B91]" />
                            {updatedDate}
                        </span>
                    )}
                </div>
            </div>

            {/* Action Footer */}
            <div className="px-5 pb-5 pt-0">
                <motion.button
                    onClick={() => onEnter(semester)}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer ${
                        semester.status === "archived"
                            ? "bg-white text-[#005B91] hover:bg-white border border-[#dce8ef]"
                            : "bg-[#005B91] hover:bg-[#005B91] text-white shadow-[0_6px_16px_-11px_rgba(30,27,75,0.75)] hover:shadow-md"
                    }`}
                >
                    {semester.status === "archived" ? (
                        <>
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Timetable</span>
                        </>
                    ) : (
                        <>
                            <span>Open workspace</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </>
                    )}
                </motion.button>
            </div>
        </motion.article>
    );
}

export default function SemesterDashboard({ onEnterSemester, createRequested = false, onCreateRequestHandled, onSemestersChanged }) {
    const { notifySuccess, notifyError, confirmDelete } = useAppFeedback();
    const { startTour } = useProductTour();
    const [semesters, setSemesters] = useState(() => getAllSemesters());
    const [showModal, setShowModal] = useState(false);
    const [filter, setFilter] = useState("all"); // 'all' | 'active' | 'draft' | 'archived'
    const [searchQuery, setSearchQuery] = useState("");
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
        const newSem = createSemester(data);
        setShowModal(false);
        refresh();
        onEnterSemester(newSem);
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
        <div className="mx-auto max-w-[1520px] space-y-7 px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-5 border-b border-[#dce8ef] pb-6 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#005B91]">Workspace library</p>
                    <h1 className="text-2xl font-bold tracking-[-0.04em] text-[#17212B] sm:text-3xl">Timetable workspaces</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#005B91]">
                        Keep each academic year’s setup, schedules, and exports together.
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
                        className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-[#005B91] transition-colors hover:bg-white hover:text-[#005B91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40"
                    >
                        <Compass className="w-3.5 h-3.5" />
                        <span>Tour</span>
                    </button>
                    <button
                        type="button"
                        data-tour="semesters-import-backup"
                        onClick={() => backupInputRef.current?.click()}
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#dce8ef] bg-white px-3.5 text-xs font-semibold text-[#005B91] transition-colors hover:border-[#dce8ef] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40"
                    >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Import backup</span>
                    </button>
                </div>
            </div>

            {/* ── Consolidated Filter Tabs & Search Bar (Merged from duplicate rows) ── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {/* Unified Segmented Filter Pills */}
                <div data-tour="semesters-filters" className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#dce8ef] bg-white p-1 no-scrollbar">
                    {[
                        { key: "all", label: "All" },
                        { key: "active", label: "Active" },
                        { key: "draft", label: "Draft" },
                        { key: "archived", label: "Archived" },
                    ].map(({ key, label }) => {
                        const count = counts[key];
                        const isSelected = filter === key;
                        return (
                    <motion.button
                        key={key}
                        type="button"
                        onClick={() => setFilter(key)}
                        whileTap={{ scale: 0.96 }}
                        className={`relative flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors duration-200 ${
                            isSelected ? "text-white" : "text-[#17212B] hover:bg-white hover:text-[#005B91]"
                        }`}
                    >
                        {isSelected && <motion.span layoutId="workspace-filter-active" className="absolute inset-0 rounded-full bg-[#005B91] shadow-[0_2px_8px_rgba(0,61,105,0.22)]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                        <span className="relative">{label}</span>
                        <span className={`relative rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                            isSelected ? "bg-white/15 text-white" : "bg-white text-[#17212B]"
                        }`}>
                            {count}
                        </span>
                    </motion.button>
                        );
                    })}
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:max-w-[280px]">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8b9aa5]" />
                    <input
                        type="text"
                        placeholder="Search workspaces"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-11 w-full rounded-xl border border-[#dce8ef] bg-white py-2.5 pl-10 pr-9 text-sm font-medium text-[#17212B] placeholder-[#94a3ad] shadow-[0_2px_8px_rgba(0,62,100,0.03)] transition-all focus:border-[#005B91] focus:outline-none focus:ring-4 focus:ring-[#005B91]/10"
                    />
                    {searchQuery && (
                        <motion.button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.92 }}
                            aria-label="Clear search"
                            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-1 text-[#94a3ad] transition-colors hover:text-[#17212B]"
                        >
                            <X className="w-3.5 h-3.5" />
                        </motion.button>
                    )}
                </div>
            </div>

            {/* ── Timetable Workspaces ── */}
            {semesters.length > 0 && (
                <p className="text-xs font-medium text-[#81909a]">
                    Showing <span className="font-semibold text-[#005B91]">{filtered.length}</span> of {semesters.length} workspaces
                </p>
            )}

            {semesters.length === 0 ? (
                /* Empty state when no timetable workspaces exist yet */
                <div className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-dashed border-[#dce8ef] bg-white p-9 text-center sm:p-12">
                    <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-white text-[#005B91]">
                        <Layers className="h-6 w-6" />
                    </div>
                    <h3 className="mb-2 text-lg font-bold tracking-[-0.02em] text-[#17212B]">
                        Start with a workspace
                    </h3>
                    <p className="mb-6 max-w-md text-sm leading-6 text-[#17212B]">
                        Create an academic year workspace to organize its workbook, scheduling rules, and timetable.
                    </p>
                    <motion.button
                        onClick={() => setShowModal(true)}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.98 }}
                        className="flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[#005B91] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#005B91] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/50 focus-visible:ring-offset-2"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Create first workspace</span>
                    </motion.button>
                </div>
            ) : filtered.length === 0 ? (
                /* Filter or search yielded no results */
                <div className="mx-auto max-w-md rounded-2xl border border-[#dce8ef] bg-white p-8 text-center">
                    <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-white text-[#17212B]">
                        <Search className="h-5 w-5" />
                    </div>
                    <h4 className="mb-1 text-sm font-bold text-[#17212B]">
                        No matching workspaces
                    </h4>
                    <p className="mb-4 text-xs leading-5 text-[#17212B]">
                        {searchQuery ? `No results for "${searchQuery}".` : `No ${filter} workspaces available.`}
                    </p>
                    <motion.button
                        onClick={() => { setFilter("all"); setSearchQuery(""); }}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                        className="h-9 rounded-lg border border-[#dce8ef] bg-white px-3 text-xs font-semibold text-[#005B91] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40"
                    >
                        Clear Filters
                    </motion.button>
                </div>
            ) : (
                /* Timetable workspace cards */
                <motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                    {filtered.map((sem) => (
                        <SemesterCard
                            key={sem.id}
                            semester={sem}
                            onEnter={onEnterSemester}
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
