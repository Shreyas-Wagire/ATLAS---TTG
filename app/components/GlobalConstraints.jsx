"use client";

import React, { useState } from "react";
import { Sliders, Plus, Trash2, Calendar, Clock, BookOpen, Users, Layers } from "lucide-react";
import { useAppFeedback } from "./AppFeedbackProvider";

function formatConstraintItem(item) {
    const yearOrGroup = item.year || item.groupName || "GLOBAL";
    const courseTitle = item.courseName || item.course || item.subject || "Untitled Session";
    const daysText = Array.isArray(item.days)
        ? item.days.join(", ")
        : item.day || item.days || "—";
    const timeText = item.slotTime || item.time || "—";
    const hasLtp = item.L !== undefined || item.T !== undefined || item.P !== undefined;
    const ltpText = hasLtp ? `${Number(item.L || 0)}-${Number(item.T || 0)}-${Number(item.P || 0)}` : null;
    const divisionEntries = Object.entries(item.divisions || {}).filter(([, f]) => Boolean(f));
    const batchEntries = Object.entries(item.batches || {}).filter(([, f]) => Boolean(f));

    return {
        yearOrGroup,
        courseTitle,
        daysText,
        timeText,
        ltpText,
        divisionEntries,
        batchEntries,
        prBatch: item.prBatch || null,
    };
}

export default function GlobalConstraints({
    globalConstraints = [],
    setGlobalConstraints,
    fixedConstraints = [],
    setFixedConstraints,
    activeDepartment = "",
}) {
    const { notifySuccess, notifyError, confirmDelete } = useAppFeedback();
    const [year, setYear] = useState("SY");
    const [days, setDays] = useState("");
    const [slotTime, setSlotTime] = useState("");
    const [courseName, setCourseName] = useState("");
    const [facA, setFacA] = useState("");
    const [facB, setFacB] = useState("");
    const [facC, setFacC] = useState("");
    const [prBatch, setPrBatch] = useState("");
    const [L, setL] = useState(3);
    const [T, setT] = useState(0);
    const [P, setP] = useState(0);
    const [formError, setFormError] = useState("");

    const totalCount = globalConstraints.length + fixedConstraints.length;

    const handleAddConstraint = (e) => {
        e.preventDefault();
        if (!year.trim() || !days.trim() || !slotTime.trim() || !courseName.trim()) {
            const msg = "Please fill in Year/Group, Days, Time Slot, and Course Name.";
            setFormError(msg);
            notifyError("Missing constraint details", [msg]);
            return;
        }
        setFormError("");

        const daysArr = days
            .split(/[,\-]+/)
            .map((d) => d.trim())
            .filter(Boolean);

        const divisions = {};
        if (facA.trim()) divisions.A = facA.trim().toUpperCase();
        if (facB.trim()) divisions.B = facB.trim().toUpperCase();
        if (facC.trim()) divisions.C = facC.trim().toUpperCase();

        const newConstraint = {
            year: year.trim().toUpperCase(),
            groupName: year.trim().toUpperCase(),
            days: daysArr,
            day: days.trim(),
            slotTime: slotTime.trim(),
            time: slotTime.trim(),
            courseName: courseName.trim(),
            course: courseName.trim(),
            L: Number(L) || 0,
            T: Number(T) || 0,
            P: Number(P) || 0,
            divisions,
            prBatch: prBatch ? Number(prBatch) || prBatch : null,
        };

        setGlobalConstraints([...globalConstraints, newConstraint]);
        notifySuccess(`Added Global Constraint: ${newConstraint.courseName}`, [`${newConstraint.year} · ${newConstraint.day} (${newConstraint.slotTime})`]);
        setDays("");
        setSlotTime("");
        setCourseName("");
        setFacA("");
        setFacB("");
        setFacC("");
        setPrBatch("");
    };

    const handleDeleteGlobal = (index) => {
        const target = globalConstraints[index];
        const label = target?.courseName || target?.course || "this global constraint";
        confirmDelete({
            title: "Delete Global Constraint",
            message: `Are you sure you want to delete "${label}"?`,
            confirmLabel: "Delete Constraint",
            onConfirm: () => {
                setGlobalConstraints(globalConstraints.filter((_, i) => i !== index));
                notifySuccess(`Deleted constraint "${label}"`);
            },
        });
    };

    const handleDeleteFixed = (index) => {
        if (!setFixedConstraints) return;
        const target = fixedConstraints[index];
        const label = target?.courseName || target?.course || "this fixed constraint";
        confirmDelete({
            title: "Delete Fixed Session Constraint",
            message: `Are you sure you want to delete "${label}" from ${activeDepartment || "this department"}?`,
            confirmLabel: "Delete Constraint",
            onConfirm: () => {
                setFixedConstraints(fixedConstraints.filter((_, i) => i !== index));
                notifySuccess(`Deleted fixed constraint "${label}"`);
            },
        });
    };

    const renderConstraintCard = (item, index, onDelete, badgeLabel) => {
        const info = formatConstraintItem(item);
        return (
            <div
                key={`${badgeLabel}-${index}`}
                className="p-4 rounded-xl bg-white border border-[#b8ccc8] flex flex-col gap-2.5 hover:border-[#4338ca] transition-all shadow-2xs"
            >
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-[#eef2ff] text-[#3730a3] border border-[#c7d2fe] font-extrabold text-xs">
                            {info.yearOrGroup}
                        </span>

                        <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#ebf4f2] text-[#0f172a] text-xs font-bold">
                            <BookOpen className="w-3 h-3 text-[#4338ca]" />
                            {info.courseTitle}
                        </span>

                        {info.ltpText && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-extrabold">
                                LTP: {info.ltpText}
                            </span>
                        )}

                        <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#ebf4f2] text-[#334155] text-xs font-bold">
                            <Calendar className="w-3 h-3 text-[#3730a3]" />
                            {info.daysText}
                        </span>

                        <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#ebf4f2] text-[#334155] text-xs font-bold">
                            <Clock className="w-3 h-3 text-[#3730a3]" />
                            {info.timeText}
                        </span>

                        {info.prBatch && (
                            <span className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 text-amber-900 border border-amber-200 text-xs font-extrabold">
                                <Layers className="w-3 h-3 text-amber-700" />
                                PR-Batch: {info.prBatch}
                            </span>
                        )}
                    </div>

                    {onDelete && (
                        <button
                            type="button"
                            onClick={() => onDelete(index)}
                            className="p-1.5 rounded-md hover:bg-red-50 text-[#64748b] hover:text-red-600 transition-colors cursor-pointer"
                            title="Delete Constraint"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {(info.divisionEntries.length > 0 || info.batchEntries.length > 0) && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#edf1ef] text-[11px]">
                        {info.divisionEntries.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#64748b] flex items-center gap-1">
                                    <Users className="w-3 h-3" /> Divisions:
                                </span>
                                {info.divisionEntries.map(([div, fac]) => (
                                    <span
                                        key={div}
                                        className="px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200 font-bold"
                                    >
                                        {div}: {fac}
                                    </span>
                                ))}
                            </div>
                        )}

                        {info.batchEntries.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1">
                                <span className="font-bold text-[#64748b] ml-1">Batches:</span>
                                {info.batchEntries.map(([bNum, fac]) => (
                                    <span
                                        key={bNum}
                                        className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-900 border border-teal-200 font-bold text-[10px]"
                                    >
                                        B{bNum}: {fac}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="atlas-settings-card rounded-[22px] bg-white border border-[#e1e9e6] shadow-[0_12px_40px_-32px_rgba(20,57,51,0.3)] overflow-hidden">
            {/* Header */}
            <div className="px-5 sm:px-6 py-5 bg-white border-b border-[#edf1ef] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#edf6f3] border border-[#dcebe6] flex items-center justify-center text-[#3730a3]">
                        <Sliders className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold tracking-tight text-[#142d2a]">
                            Global & Fixed Session Constraints
                        </h3>
                        <p className="text-xs text-[#71817d] mt-0.5">
                            View and manage all Global sheet sessions, Minor courses, PR-Batch reservations, and department fixed slots
                        </p>
                    </div>
                </div>
                <span className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#f1f7f4] text-[#3e6c5e] border border-[#dcebe3]">
                    {totalCount} Active Constraint{totalCount !== 1 ? "s" : ""}
                </span>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
                {/* Form Inputs */}
                <form onSubmit={handleAddConstraint} className="p-5 rounded-2xl bg-[#f7f9f8] border border-[#e7eeeb] space-y-4">
                    <h4 className="text-xs font-extrabold uppercase text-[#3730a3] tracking-wider">
                        Add New Global / Fixed Constraint
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Year / Group
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. SY, TY, BTECH"
                                value={year}
                                onChange={(e) => setYear(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Course Name
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Minor Course - I"
                                value={courseName}
                                onChange={(e) => setCourseName(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Target Days
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. MON-TUE-FRI or THUS"
                                value={days}
                                onChange={(e) => setDays(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Time Slot
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. 12.30 - 1.30 or 2.15 - 4.15"
                                value={slotTime}
                                onChange={(e) => setSlotTime(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">L</label>
                            <input
                                type="number"
                                min="0"
                                value={L}
                                onChange={(e) => setL(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">T</label>
                            <input
                                type="number"
                                min="0"
                                value={T}
                                onChange={(e) => setT(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">P</label>
                            <input
                                type="number"
                                min="0"
                                value={P}
                                onChange={(e) => setP(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">Div A Fac</label>
                            <input
                                type="text"
                                placeholder="e.g. RGK"
                                value={facA}
                                onChange={(e) => setFacA(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">Div B Fac</label>
                            <input
                                type="text"
                                placeholder="e.g. CSA"
                                value={facB}
                                onChange={(e) => setFacB(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">Div C Fac</label>
                            <input
                                type="text"
                                placeholder="e.g. SDK"
                                value={facC}
                                onChange={(e) => setFacC(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">PR-Batch</label>
                            <input
                                type="number"
                                min="0"
                                placeholder="e.g. 8"
                                value={prBatch}
                                onChange={(e) => setPrBatch(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                            />
                        </div>
                    </div>

                    {formError && (
                        <p className="text-xs font-bold text-rose-700">{formError}</p>
                    )}

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4338ca] hover:bg-[#3730a3] text-white text-xs font-extrabold transition-all shadow-xs cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Add Global Constraint</span>
                        </button>
                    </div>
                </form>

                {/* Global Sheet Constraints */}
                <div>
                    <h4 className="text-xs font-extrabold uppercase text-[#3730a3] tracking-wider mb-3">
                        Global Constraints ({globalConstraints.length})
                    </h4>

                    {globalConstraints.length === 0 ? (
                        <div className="p-6 rounded-xl bg-[#ebf4f2]/40 border border-[#b8ccc8] text-center text-[#64748b] text-xs font-medium">
                            No global constraints configured yet. Upload a Global sheet or add one above.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {globalConstraints.map((item, index) =>
                                renderConstraintCard(item, index, handleDeleteGlobal, "global")
                            )}
                        </div>
                    )}
                </div>

                {/* Department Fixed Sheet Constraints (multi-dept) */}
                {fixedConstraints.length > 0 && (
                    <div>
                        <h4 className="text-xs font-extrabold uppercase text-[#0f766e] tracking-wider mb-3">
                            {activeDepartment ? `${activeDepartment} Fixed Sheet Sessions` : "Department Fixed Sessions"} ({fixedConstraints.length})
                        </h4>
                        <div className="space-y-3">
                            {fixedConstraints.map((item, index) =>
                                renderConstraintCard(item, index, setFixedConstraints ? handleDeleteFixed : null, "fixed")
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
