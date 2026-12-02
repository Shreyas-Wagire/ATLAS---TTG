"use client";

import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { Search, ChevronDown, Coffee, Utensils, Info, GripVertical, Lock, AlertTriangle, CheckCircle2, Undo2, Redo2, Pin, PinOff, X, Sparkles } from "lucide-react";
import {
    evaluateSessionMove,
    evaluateUnallocatedPlacement,
    getImmovableReason,
    getRoomOptionsAtSlot,
    isSessionImmovable,
} from "../utils/validateSessionMove";
import { useAppFeedback } from "./AppFeedbackProvider";

export default function TimetableGrid({
    timetable,
    timetableObj,
    fullTimetable,
    resources,
    onApplyTimetable,
    canUndo = false,
    canRedo = false,
    onUndo,
    onRedo,
    focusedPlacement = null,
    onCompleteFocusedPlacement,
    onCancelFocusedPlacement,
}) {
    const { notifySuccess, notifyError } = useAppFeedback();
    const activeTimetable = timetable || timetableObj;
    const isInteractive = typeof onApplyTimetable === "function";
    const [selectedClass, setSelectedClass] = useState("ALL");
    const [searchQuery, setSearchQuery] = useState("");
    const [tooltip, setTooltip] = useState(null); // { x, y, content }
    const [dragSource, setDragSource] = useState(null); // { divKey, day, slotIndex, session }
    const [dragPreview, setDragPreview] = useState(null); // { divKey, day, slotIndex, valid, isNoOp, action, overlaps }
    const [inspector, setInspector] = useState(null); // { divKey, day, slotIndex, session, fixed, location, batchLabs }

    const hasSaturday = Object.values(timetableObj || {}).some((d) => Array.isArray(d?.Saturday));
    const days = hasSaturday
        ? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const slots = [
        "9.15 - 10.15 AM",
        "10.15 - 11.15 AM",
        "11.30 - 12.30 PM",
        "12.30 - 1.30 PM",
        "2.15 - 3.15 PM",
        "3.15 - 4.15 PM",
    ];

    const availableClasses = useMemo(
        () => (activeTimetable ? Object.keys(activeTimetable) : []),
        [activeTimetable]
    );

    const filteredClasses = useMemo(() => {
        if (!searchQuery.trim()) return availableClasses;
        const q = searchQuery.toLowerCase();
        return availableClasses.filter((cls) => cls.toLowerCase().includes(q));
    }, [availableClasses, searchQuery]);

    if (!activeTimetable || Object.keys(activeTimetable).length === 0) {
        return null;
    }

    const displayClasses =
        selectedClass === "ALL"
            ? filteredClasses
            : availableClasses.filter((c) => c === selectedClass);

    const highlightText = (text, query) => {
        if (!query || !text) return text;
        const strText = String(text);
        const q = query.trim();
        if (!q) return strText;

        const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
        const parts = strText.split(regex);

        return parts.map((part, i) =>
            part.toLowerCase() === q.toLowerCase() ? (
                <mark key={i} className="bg-amber-300 text-[#0f172a] px-0.5 rounded font-extrabold shadow-2xs">
                    {part}
                </mark>
            ) : (
                part
            )
        );
    };

    const getSessionCellStyle = (session) => {
        if (!session) return "bg-white text-[#64748B]";

        if (session.fixed) {
            return "bg-[#FEF2F2] text-[#991B1B]";
        }

        if (session.syncGroupId || session.isSync || session.isElective) {
            return "bg-[#ECFDF5] text-[#065F46]";
        }

        if (session.type === "PRACTICAL" || session.type === "LAB") {
            return "bg-[#E6F4F1] text-[#0F766E]";
        }

        if (session.type === "TUTORIAL" || session.type === "TUT") {
            return "bg-[#F3E8FF] text-[#5B21B6]";
        }

        return "bg-[#EBF5FF] text-[#1E40AF]";
    };

    // Format the lab display string cleanly without cryptic symbols
    function formatLabDisplay(alloc) {
        const lab     = alloc?.labAssignedInitial || alloc?.location || alloc?.primaryLabInitial || "";
        const status  = alloc?.labAssignedStatus  || "";
        if (status === "UNRESOLVED") return "No Lab";
        if (!lab || lab === "TBD") return "LAB";
        return lab;
    }

    // Get badge colour for lab status
    function getLabStatusBadgeStyle(status) {
        if (status === "FALLBACK")   return "bg-amber-100 text-amber-800 border-amber-300";
        if (status === "MANUAL")     return "bg-purple-100 text-purple-800 border-purple-300";
        if (status === "UNRESOLVED") return "bg-red-100 text-red-700 border-red-300";
        if (status === "UNMAPPED")   return "bg-orange-100 text-orange-700 border-orange-300";
        return ""; // MAPPED: no badge
    }

    // Build tooltip content for a batch allocation
    function buildAllocTooltip(alloc) {
        if (!alloc) return null;
        const status      = alloc.labAssignedStatus  || "MAPPED";
        const primaryLab  = alloc.primaryLabInitial  || alloc.labAssignedInitial || alloc.location || "-";
        const assignedLab = alloc.labAssignedInitial || alloc.location || "-";
        const reason      = alloc.labAssignedReason  || "";
        return {
            course:     alloc.subjectName || alloc.subject || "-",
            faculty:    alloc.faculty || "-",
            primaryLab,
            assignedLab,
            status,
            reason,
        };
    }

    const activeHighlightQuery = searchQuery.trim() || (selectedClass !== "ALL" ? selectedClass : "");

    const handleDragStart = (e, divKey, day, slotIndex, session) => {
        if (!isInteractive || !session || isSessionImmovable(session)) {
            e.preventDefault();
            return;
        }
        setTooltip(null);
        setDragSource({ divKey, day, slotIndex, session });
        setDragPreview(null);
        e.dataTransfer.effectAllowed = "move";
        try {
            e.dataTransfer.setData("text/plain", `${divKey}|${day}|${slotIndex}`);
        } catch {
            // Some browsers restrict setData in synthetic tests
        }
    };

    const handleDragEnd = () => {
        setDragSource(null);
        setDragPreview(null);
    };

    const formatSlotWindow = (startIdx, span = 1) => {
        if (span === 2 && startIdx + 1 < slots.length) {
            const startPart = slots[startIdx].split("-")[0].trim();
            const endPart = slots[startIdx + 1].split("-")[1]?.trim() || slots[startIdx + 1];
            return `${startPart} - ${endPart}`;
        }
        return slots[startIdx] || `Slot ${startIdx + 1}`;
    };

    const handleDragOver = (e, divKey, day, slotIndex) => {
        if (!isInteractive || !dragSource) return;
        if (dragSource.divKey !== divKey) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";

        if (
            dragPreview &&
            dragPreview.divKey === divKey &&
            dragPreview.day === day &&
            dragPreview.slotIndex === slotIndex
        ) {
            return;
        }

        const evaluation = evaluateSessionMove({
            departmentTimetable: activeTimetable,
            fullTimetable: fullTimetable || activeTimetable,
            resources,
            divKey,
            sourceDay: dragSource.day,
            sourceSlot: dragSource.slotIndex,
            targetDay: day,
            targetSlot: slotIndex,
        });

        setDragPreview({
            divKey,
            day,
            slotIndex,
            effectiveSlotIndex: evaluation.effectiveTargetSlot ?? slotIndex,
            targetSpan: evaluation.targetSpan ?? 1,
            valid: evaluation.valid,
            isNoOp: Boolean(evaluation.isNoOp),
            action: evaluation.action,
            overlaps: evaluation.overlaps || [],
            reassignedLocations: evaluation.reassignedLocations || [],
        });
    };

    const handleDrop = (e, divKey, day, slotIndex) => {
        if (!isInteractive || !dragSource) return;
        e.preventDefault();

        const sourceSpan = dragSource.session?.type === "PRACTICAL" || dragSource.session?.type === "LAB" || dragSource.session?.span === 2 ? 2 : 1;

        if (dragSource.divKey !== divKey) {
            notifyError(
                `Reverted to ${dragSource.day} (${formatSlotWindow(dragSource.slotIndex, sourceSpan)})`,
                [`Sessions can only be moved within the same division (${dragSource.divKey}).`]
            );
            setDragSource(null);
            setDragPreview(null);
            return;
        }

        const evaluation = evaluateSessionMove({
            departmentTimetable: activeTimetable,
            fullTimetable: fullTimetable || activeTimetable,
            resources,
            divKey,
            sourceDay: dragSource.day,
            sourceSlot: dragSource.slotIndex,
            targetDay: day,
            targetSlot: slotIndex,
        });

        if (evaluation.isNoOp) {
            setDragSource(null);
            setDragPreview(null);
            return;
        }

        if (!evaluation.valid) {
            notifyError(
                `Overlap detected — reverted to ${dragSource.day} (${formatSlotWindow(dragSource.slotIndex, sourceSpan)})`,
                evaluation.overlaps
            );
            setDragSource(null);
            setDragPreview(null);
            return;
        }

        const targetStart = evaluation.effectiveTargetSlot ?? slotIndex;
        const targetSpan = evaluation.targetSpan ?? 1;
        const reassigned = evaluation.reassignedLocations || [];

        onApplyTimetable(evaluation.updatedDepartmentTimetable);
        notifySuccess(
            evaluation.action === "swap"
                ? `Swapped ${dragSource.day} (${formatSlotWindow(dragSource.slotIndex, sourceSpan)}) ↔ ${day} (${formatSlotWindow(targetStart, targetSpan)})`
                : `Moved session to ${day} (${formatSlotWindow(targetStart, targetSpan)})`,
            [
                ...reassigned,
                "All Division, Faculty, Location, and Batch grids are synced.",
            ]
        );
        setDragSource(null);
        setDragPreview(null);
    };

    const openInspector = (e, divKey, day, slotIndex, session) => {
        if (!isInteractive || !session) return;
        const isLab = session.type === "PRACTICAL" || session.type === "LAB" || session.span === 2;
        const options = getRoomOptionsAtSlot({
            fullTimetable: fullTimetable || activeTimetable,
            resources,
            divKey,
            day,
            slotIdx: slotIndex,
            isLab,
        });
        const popW = 352;
        const popH = isLab ? 360 : 270;
        const rect = e.currentTarget?.getBoundingClientRect?.();
        let left = 100;
        let top = 100;
        if (typeof window !== "undefined") {
            if (rect) {
                const fitsRight = rect.right + 12 + popW <= window.innerWidth - 16;
                const fitsLeft = rect.left - 12 - popW >= 16;
                left = fitsRight
                    ? rect.right + 12
                    : fitsLeft
                        ? rect.left - popW - 12
                        : Math.max(16, Math.min(rect.left, window.innerWidth - popW - 16));
                top = Math.max(16, Math.min(rect.top, window.innerHeight - popH - 20));
            } else {
                left = Math.max(16, Math.min(e.clientX - 40, window.innerWidth - popW - 16));
                top = Math.max(16, Math.min(e.clientY + 10, window.innerHeight - popH - 20));
            }
        }

        setInspector({
            divKey,
            day,
            slotIndex,
            session,
            isLab,
            fixed: Boolean(session.fixed),
            location: session.location || "",
            batchLabs: (session.batchAllocations || []).map((a) => a.labAssignedInitial || a.location || ""),
            roomOptions: options,
            left,
            top,
        });
    };

    const applyInspectorChanges = () => {
        if (!inspector || !isInteractive) return;
        const { divKey, day, slotIndex, isLab, fixed, location, batchLabs } = inspector;
        const nextDept = JSON.parse(JSON.stringify(activeTimetable));
        const head = nextDept?.[divKey]?.[day]?.[slotIndex];
        if (!head) return;

        head.fixed = Boolean(fixed);
        if (!isLab) {
            if (location) head.location = location;
        } else if (Array.isArray(head.batchAllocations)) {
            head.batchAllocations.forEach((alloc, idx) => {
                const nextLab = batchLabs[idx];
                if (nextLab && nextLab !== (alloc.labAssignedInitial || alloc.location)) {
                    alloc.labAssignedInitial = nextLab;
                    alloc.location = nextLab;
                    alloc.labAssignedStatus = "MANUAL";
                    alloc.labAssignedReason = `Manually assigned to ${nextLab} via Cell Inspector.`;
                }
            });
            const tail = nextDept?.[divKey]?.[day]?.[slotIndex + 1];
            if (tail) {
                tail.fixed = Boolean(fixed);
                tail.batchAllocations = JSON.parse(JSON.stringify(head.batchAllocations));
            }
        }

        onApplyTimetable(nextDept);
        notifySuccess(`Updated ${head.subject || "Session"} (${day} ${slots[slotIndex]})`, [
            fixed ? "Session pinned (locked)." : "Changes synced across all grids.",
        ]);
        setInspector(null);
    };

    const handlePlaceFocusedSlot = (divKey, day, slotIndex) => {
        if (!focusedPlacement || !isInteractive) return;
        const res = evaluateUnallocatedPlacement({
            departmentTimetable: activeTimetable,
            fullTimetable: fullTimetable || activeTimetable,
            resources,
            divKey,
            day,
            slotIdx: slotIndex,
            session: focusedPlacement.session,
        });
        if (!res.valid) {
            notifyError("Cannot place here", [res.reason]);
            return;
        }
        onApplyTimetable(res.updatedDepartmentTimetable);
        onCompleteFocusedPlacement?.(focusedPlacement);
        notifySuccess(`Placed ${focusedPlacement.session?.subject || "session"} at ${day} (${slots[slotIndex]})`);
    };

    return (
        <div className="space-y-4" onClick={() => { setTooltip(null); setInspector(null); }}>
            {/* Interactive Drag & Drop + Undo/Redo Bar */}
            {isInteractive && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-teal-50/70 border border-teal-200 text-[11px] font-semibold text-teal-900">
                    <div className="flex items-center gap-2">
                        <GripVertical className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <span>
                            <strong>Interactive Grid:</strong> Drag sessions to move/swap, or <strong>click any cell</strong> to override room/lab or pin/unpin.
                        </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            disabled={!canUndo}
                            onClick={(e) => { e.stopPropagation(); onUndo?.(); }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-300 text-teal-900 text-[11px] font-extrabold hover:bg-teal-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            title="Undo last edit (Ctrl+Z)"
                        >
                            <Undo2 className="w-3 h-3" />
                            Undo
                        </button>
                        <button
                            type="button"
                            disabled={!canRedo}
                            onClick={(e) => { e.stopPropagation(); onRedo?.(); }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-teal-300 text-teal-900 text-[11px] font-extrabold hover:bg-teal-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            title="Redo edit (Ctrl+Y)"
                        >
                            <Redo2 className="w-3 h-3" />
                            Redo
                        </button>
                    </div>
                </div>
            )}

            {/* Feature 3: Highlight Free Slots Placement Banner */}
            {focusedPlacement && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950 text-xs shadow-sm">
                    <div className="flex items-center gap-2.5">
                        <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                            <span className="font-extrabold">
                                Placing {focusedPlacement.session?.subject || "Session"} ({focusedPlacement.session?.faculty || "Faculty"}) in {focusedPlacement.divKey}
                            </span>
                            <p className="text-[11px] font-medium text-emerald-800">
                                Click any green highlighted slot below to place this session without conflicts.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => onCancelFocusedPlacement?.()}
                        className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-[11px] font-extrabold hover:bg-emerald-100 cursor-pointer"
                    >
                        Cancel
                    </button>
                </div>
            )}

            {/* Feature 2: Compact Floating Cell Inspector Popover (Portaled to body for true viewport positioning) */}
            {inspector && typeof document !== "undefined" && createPortal(
                <div
                    className="fixed z-[105] w-[min(22rem,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl bg-white border border-[#d3e6e2] shadow-2xl p-4 space-y-3 text-xs"
                    style={{ left: inspector.left, top: inspector.top }}
                    onClick={(e) => e.stopPropagation()}
                >
                        <div className="flex items-start justify-between border-b border-[#edf1ef] pb-3">
                            <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
                                    Cell Inspector · {inspector.divKey}
                                </p>
                                <h4 className="text-sm font-extrabold text-[#0f172a] mt-0.5">
                                    {inspector.session.subject || inspector.session.type} ({inspector.day} · {slots[inspector.slotIndex]})
                                </h4>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspector(null)}
                                className="p-1 rounded-lg hover:bg-slate-100 text-[#64748b] cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Pin / Lock Toggle */}
                        <div className="flex items-center justify-between rounded-xl bg-[#f7f9f8] border border-[#e7eeeb] px-3.5 py-2.5">
                            <div>
                                <div className="font-extrabold text-[#0f172a]">Pin / Lock Session</div>
                                <div className="text-[11px] text-[#64748b]">Locked sessions cannot be dragged or overwritten</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setInspector((prev) => ({ ...prev, fixed: !prev.fixed }))}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                                    inspector.fixed
                                        ? "bg-rose-50 text-rose-800 border-rose-300"
                                        : "bg-white text-slate-700 border-[#b8ccc8]"
                                }`}
                            >
                                {inspector.fixed ? <><Pin className="w-3.5 h-3.5" /> Pinned</> : <><PinOff className="w-3.5 h-3.5" /> Unlocked</>}
                            </button>
                        </div>

                        {/* Room / Lab Override */}
                        {!inspector.isLab ? (
                            <label className="block space-y-1.5">
                                <span className="text-[11px] font-bold text-[#64748b]">Assigned Classroom / Room</span>
                                <select
                                    value={inspector.location}
                                    onChange={(e) => setInspector((prev) => ({ ...prev, location: e.target.value }))}
                                    className="w-full h-10 px-3 rounded-xl border border-[#b8ccc8] bg-white text-xs font-bold text-[#0f172a]"
                                >
                                    {inspector.location && !inspector.roomOptions.some((o) => o.name === inspector.location) && (
                                        <option value={inspector.location}>{inspector.location} (Current)</option>
                                    )}
                                    {inspector.roomOptions.map((opt) => (
                                        <option key={opt.name} value={opt.name}>
                                            {opt.name} {opt.free ? "(Free)" : `(Busy in ${opt.busyIn})`}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <div className="space-y-2 max-h-56 overflow-y-auto">
                                <span className="block text-[11px] font-bold text-[#64748b]">Batch Lab Assignments</span>
                                {(inspector.session.batchAllocations || []).map((alloc, idx) => (
                                    <div key={idx} className="flex items-center justify-between gap-2 rounded-xl bg-[#f7f9f8] px-3 py-2 border border-[#e7eeeb]">
                                        <span className="font-extrabold text-[#0f172a] text-[11px]">
                                            {alloc.batch} · {alloc.subject} ({alloc.faculty})
                                        </span>
                                        <select
                                            value={inspector.batchLabs[idx] || ""}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                setInspector((prev) => {
                                                    const nextLabs = [...prev.batchLabs];
                                                    nextLabs[idx] = val;
                                                    return { ...prev, batchLabs: nextLabs };
                                                });
                                            }}
                                            className="h-8 px-2 rounded-lg border border-[#b8ccc8] bg-white text-[11px] font-bold text-[#0f172a]"
                                        >
                                            {inspector.batchLabs[idx] && !inspector.roomOptions.some((o) => o.name === inspector.batchLabs[idx]) && (
                                                <option value={inspector.batchLabs[idx]}>{inspector.batchLabs[idx]} (Current)</option>
                                            )}
                                            {inspector.roomOptions.map((opt) => (
                                                <option key={opt.name} value={opt.name}>
                                                    {opt.name} {opt.free ? "(Free)" : `(Busy in ${opt.busyIn})`}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#edf1ef]">
                            <button
                                type="button"
                                onClick={() => setInspector(null)}
                                className="px-4 py-2 rounded-xl border border-[#b8ccc8] bg-white text-xs font-extrabold text-[#0f172a] cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={applyInspectorChanges}
                                className="px-4 py-2 rounded-xl bg-[#4338ca] hover:bg-[#3730a3] text-white text-xs font-extrabold cursor-pointer"
                            >
                                Apply &amp; Sync
                            </button>
                        </div>
                </div>,
                document.body
            )}

            {/* Live Overlap Preview Floating Banner while dragging */}
            {dragSource && dragPreview && !dragPreview.isNoOp && (
                <div
                    className={`fixed bottom-5 right-5 z-50 max-w-md rounded-xl border px-4 py-3 shadow-2xl pointer-events-none text-xs ${
                        dragPreview.valid
                            ? "bg-emerald-50 border-emerald-400 text-emerald-950"
                            : "bg-rose-50 border-rose-400 text-rose-950"
                    }`}
                >
                    <div className="flex items-center gap-2 font-extrabold">
                        {dragPreview.valid ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                        <span>
                            {dragPreview.valid
                                ? `Ready to ${dragPreview.action === "swap" ? "Swap" : "Move"} → ${dragPreview.day} (${formatSlotWindow(dragPreview.effectiveSlotIndex, dragPreview.targetSpan)})`
                                : `Overlap at ${dragPreview.day} (${formatSlotWindow(dragPreview.effectiveSlotIndex, dragPreview.targetSpan)})`}
                        </span>
                    </div>
                    {dragPreview.valid && dragPreview.reassignedLocations?.length > 0 && (
                        <div className="mt-1.5 space-y-0.5 text-[11px] font-semibold text-emerald-900">
                            <p className="font-bold">Auto-updating occupied locations:</p>
                            {dragPreview.reassignedLocations.map((msg, i) => (
                                <p key={i}>• {msg}</p>
                            ))}
                        </div>
                    )}
                    {!dragPreview.valid && dragPreview.overlaps.length > 0 && (
                        <div className="mt-1.5 space-y-1 text-[11px] font-semibold">
                            {dragPreview.overlaps.map((msg, i) => (
                                <p key={i}>• {msg}</p>
                            ))}
                            <p className="text-[10.5px] font-bold text-rose-700 pt-0.5">
                                Dropping here will revert to {dragSource.day} ({formatSlotWindow(dragSource.slotIndex, dragPreview.targetSpan)}).
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Searchable Dropdown & Color Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#EBF4F2] border border-[#D3E6E2]">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex items-center min-w-[220px]">
                        <Search className="w-3.5 h-3.5 absolute left-3 text-[#64748B] pointer-events-none" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search Course, Faculty, Room..."
                            className="w-full pl-9 pr-3 py-1.5 bg-white border border-[#D3E6E2] rounded-lg text-xs font-bold text-[#0F172A] focus:outline-none focus:border-[#0D9488] shadow-2xs"
                        />
                    </div>

                    <div className="relative flex items-center">
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="pl-3 pr-8 py-1.5 bg-white border border-[#D3E6E2] rounded-lg text-xs font-bold text-[#0F172A] appearance-none cursor-pointer focus:outline-none focus:border-[#0D9488] shadow-2xs"
                        >
                            <option value="ALL">View All Divisions ({availableClasses.length})</option>
                            {filteredClasses.map((clsKey) => (
                                <option key={clsKey} value={clsKey}>
                                    {clsKey}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 text-[#64748B] pointer-events-none" />
                    </div>

                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery("")}
                            className="text-[11px] font-bold text-[#0F766E] hover:underline"
                        >
                            Clear Filter
                        </button>
                    )}
                </div>

                {/* Color Legend Bar */}
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                    <span className="px-2 py-0.5 rounded bg-[#EBF5FF] text-[#1E40AF] border border-blue-200">
                        Normal
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#E6F4F1] text-[#0F766E] border border-teal-200">
                        Lab (Merged 2-Slot)
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#F3E8FF] text-[#5B21B6] border border-purple-200">
                        Tut
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#ECFDF5] text-[#065F46] border border-emerald-200">
                        Sync
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#FEF2F2] text-[#991B1B] border border-red-200">
                        Fix
                    </span>
                    {/* Lab status legend */}
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                        Fallback Lab
                    </span>
                    <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 border border-purple-300">
                        Manual Lab
                    </span>
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 border border-red-300">
                        Unresolved Lab
                    </span>
                </div>
            </div>

            {/* v5.5: Lab status tooltip overlay */}
            {tooltip && (
                <div
                    className="fixed z-50 max-w-xs rounded-xl border border-[#D3E6E2] bg-white shadow-xl p-3 text-xs space-y-1"
                    style={{ top: tooltip.y + 8, left: Math.min(tooltip.x, window.innerWidth - 260) }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="font-extrabold text-[#0f172a] text-[11px] pb-1 border-b border-[#E6EEF0]">
                        Lab Resource Details
                    </div>
                    <div className="space-y-0.5 text-[10.5px]">
                        <div><span className="font-bold text-[#64748b]">Course:</span> {tooltip.content.course}</div>
                        <div><span className="font-bold text-[#64748b]">Faculty:</span> {tooltip.content.faculty}</div>
                        <div><span className="font-bold text-[#64748b]">Primary Lab:</span> <span className="font-bold text-[#0f766e]">{tooltip.content.primaryLab}</span></div>
                        <div><span className="font-bold text-[#64748b]">Assigned Lab:</span> <span className="font-bold text-[#0f766e]">{tooltip.content.assignedLab}</span></div>
                        <div>
                            <span className="font-bold text-[#64748b]">Status:</span>{" "}
                            <span className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold border ${
                                tooltip.content.status === "FALLBACK" ? "bg-amber-100 text-amber-800 border-amber-300" :
                                tooltip.content.status === "MANUAL"   ? "bg-purple-100 text-purple-800 border-purple-300" :
                                tooltip.content.status === "UNRESOLVED" ? "bg-red-100 text-red-700 border-red-300" :
                                "bg-teal-100 text-teal-800 border-teal-300"
                            }`}>
                                {tooltip.content.status}
                            </span>
                        </div>
                        {tooltip.content.reason && (
                            <div className="text-[10px] text-[#64748b] pt-0.5 border-t border-[#E6EEF0] mt-1">
                                {tooltip.content.reason}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Direct Cell Colored Table Matrix */}
            {displayClasses.map((divisionKey) => {
                const divisionTable = activeTimetable[divisionKey];
                return (
                    <div
                        key={divisionKey}
                        className="rounded-xl bg-white border border-[#D3E6E2] overflow-hidden shadow-2xs"
                    >
                        <div className="px-4 py-2.5 bg-[#EBF4F2] border-b border-[#D3E6E2] flex items-center justify-between">
                            <h3 className="text-xs font-extrabold text-[#0F172A]">
                                Timetable Matrix | {highlightText(divisionKey, activeHighlightQuery)}
                            </h3>
                            <span className="px-2 py-0.5 text-[9.5px] font-extrabold rounded-full bg-[#CCFBF1] text-[#0F766E] border border-[#99F6E4]">
                                {divisionKey}
                            </span>
                        </div>

                        <div className="overflow-x-auto overscroll-x-contain touch-pan-x" tabIndex={0} aria-label="Scrollable weekly timetable">
                            <table className="w-full border-collapse table-fixed min-w-[850px] text-xs">
                                <thead>
                                    <tr className={`bg-[#EBF4F2]/70 text-[#64748B] border-b border-[#D3E6E2] transition-opacity duration-200 ${inspector ? "opacity-25" : ""}`}>
                                        <th className="py-2 px-2 font-bold text-left w-24 border-r border-[#D3E6E2]">
                                            Slot
                                        </th>
                                        <th className="py-2 px-2 font-bold text-center border-r border-[#D3E6E2] w-24">
                                            Division
                                        </th>
                                        {days.map((day) => (
                                            <th key={day} className="py-2 px-2 font-bold text-center border-r border-[#D3E6E2] last:border-r-0 w-[16.5%]">
                                                {day}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#D3E6E2]">
                                    {slots.map((slotTime, slotIndex) => (
                                        <React.Fragment key={slotIndex}>
                                            <tr>
                                                <td className={`py-2 px-2 font-bold text-[#64748B] bg-[#EBF4F2]/30 border-r border-[#D3E6E2] whitespace-nowrap text-[10.5px] transition-opacity duration-200 ${inspector ? "opacity-25" : ""}`}>
                                                    {slotTime}
                                                </td>

                                                {slotIndex === 0 && (
                                                    <td
                                                        rowSpan={8}
                                                        className={`p-2 border-r border-[#D3E6E2] bg-[#EBF4F2]/40 font-extrabold text-[#0F172A] align-middle text-center text-xs transition-opacity duration-200 ${inspector ? "opacity-25" : ""}`}
                                                    >
                                                        {divisionKey}
                                                    </td>
                                                )}

                                                {days.map((day) => {
                                                    const session = divisionTable[day]?.[slotIndex];

                                                    if (session && session.span === 0) {
                                                        return null;
                                                    }

                                                    const isLab = session?.type === "PRACTICAL" || session?.type === "LAB";
                                                    const rowSpan = isLab || session?.span === 2 ? 2 : 1;
                                                    const cellStyle = getSessionCellStyle(session);
                                                    const immovable = isSessionImmovable(session);
                                                    const canDrag = Boolean(isInteractive && session && !immovable);
                                                    const isDraggingThis = Boolean(
                                                        dragSource &&
                                                        dragSource.divKey === divisionKey &&
                                                        dragSource.day === day &&
                                                        dragSource.slotIndex === slotIndex
                                                    );
                                                    const previewStart = dragPreview?.effectiveSlotIndex ?? dragPreview?.slotIndex;
                                                    const previewEnd = previewStart + ((dragPreview?.targetSpan ?? 1) - 1);
                                                    const isPreviewTarget = Boolean(
                                                        dragPreview &&
                                                        !dragPreview.isNoOp &&
                                                        dragPreview.divKey === divisionKey &&
                                                        dragPreview.day === day &&
                                                        slotIndex >= previewStart &&
                                                        slotIndex <= previewEnd
                                                    );
                                                    const isFreeSlotTarget = Boolean(
                                                        focusedPlacement &&
                                                        focusedPlacement.divKey === divisionKey &&
                                                        !session &&
                                                        evaluateUnallocatedPlacement({
                                                            departmentTimetable: activeTimetable,
                                                            fullTimetable: fullTimetable || activeTimetable,
                                                            resources,
                                                            divKey: divisionKey,
                                                            day,
                                                            slotIdx: slotIndex,
                                                            session: focusedPlacement.session,
                                                        }).valid
                                                    );
                                                    const isInspectedCell = Boolean(
                                                        inspector &&
                                                        inspector.divKey === divisionKey &&
                                                        inspector.day === day &&
                                                        inspector.slotIndex === slotIndex
                                                    );
                                                    const inspectorFocusClass = inspector
                                                        ? isInspectedCell
                                                            ? "ring-4 ring-inset ring-[#4338ca] shadow-[0_0_24px_rgba(67,56,202,0.35)] opacity-100 z-20 brightness-105"
                                                            : "opacity-25 transition-opacity duration-200"
                                                        : "";
                                                    const dragClass = isDraggingThis
                                                        ? "opacity-45 ring-2 ring-dashed ring-[#0D9488]"
                                                        : isPreviewTarget
                                                            ? dragPreview.valid
                                                                ? "ring-2 ring-inset ring-emerald-500 bg-emerald-50/70"
                                                                : "ring-2 ring-inset ring-rose-500 bg-rose-50/80"
                                                            : isFreeSlotTarget
                                                                ? "ring-2 ring-inset ring-emerald-500 bg-emerald-50/80 cursor-pointer hover:bg-emerald-100"
                                                                : canDrag
                                                                    ? "cursor-grab active:cursor-grabbing hover:brightness-98 transition-all"
                                                                    : isInteractive && session
                                                                        ? "cursor-pointer"
                                                                        : "";

                                                    return (
                                                        <td
                                                            key={day}
                                                            rowSpan={rowSpan}
                                                            draggable={canDrag}
                                                            onDragStart={(e) => handleDragStart(e, divisionKey, day, slotIndex, session)}
                                                            onDragEnd={handleDragEnd}
                                                            onDragOver={(e) => handleDragOver(e, divisionKey, day, slotIndex)}
                                                            onDrop={(e) => handleDrop(e, divisionKey, day, slotIndex)}
                                                            onClick={(e) => {
                                                                if (isFreeSlotTarget) {
                                                                    e.stopPropagation();
                                                                    handlePlaceFocusedSlot(divisionKey, day, slotIndex);
                                                                } else if (isInteractive && session && !dragSource) {
                                                                    e.stopPropagation();
                                                                    openInspector(e, divisionKey, day, slotIndex, session);
                                                                }
                                                            }}
                                                            title={
                                                                isFreeSlotTarget
                                                                    ? "Click to place session here"
                                                                    : isInteractive && session
                                                                        ? immovable
                                                                            ? `${getImmovableReason(session)} Click to inspect or unpin.`
                                                                            : "Drag to move/swap, or click to edit room/pin"
                                                                        : undefined
                                                            }
                                                            className={`relative group p-2.5 border-r border-[#D3E6E2] last:border-r-0 align-middle text-center w-[16.5%] whitespace-normal break-words min-h-[56px] h-auto ${cellStyle} ${dragClass} ${inspectorFocusClass}`}
                                                        >
                                                            {isInteractive && session && (
                                                                <span className="absolute top-1 right-1 opacity-0 group-hover:opacity-70 transition-opacity pointer-events-none">
                                                                    {immovable ? (
                                                                        <Lock className="w-3 h-3 text-current" />
                                                                    ) : (
                                                                        <GripVertical className="w-3 h-3 text-current" />
                                                                    )}
                                                                </span>
                                                            )}
                                                            {session ? (
                                                                isLab && session.batchAllocations && session.batchAllocations.length > 0 ? (
                                                                    <div className="space-y-1.5 text-center font-semibold">
                                                                        {(() => {
                                                                            const groupsMap = {};
                                                                            session.batchAllocations.forEach((alloc) => {
                                                                                const key = `${alloc.subject || session.subject}_${alloc.faculty || session.faculty}_${alloc.labAssignedInitial || alloc.location || ""}`;
                                                                                if (!groupsMap[key]) groupsMap[key] = [];
                                                                                groupsMap[key].push(alloc);
                                                                            });

                                                                            return Object.values(groupsMap).map((allocGroup, idx) => {
                                                                                const batchLabels = allocGroup.map((a) => a.batch).join(",");
                                                                                const first = allocGroup[0];
                                                                                const labDisplay = formatLabDisplay(first);
                                                                                const labStatus  = first?.labAssignedStatus || "MAPPED";
                                                                                const badgeStyle = getLabStatusBadgeStyle(labStatus);
                                                                                const tooltipData = buildAllocTooltip(first);

                                                                                return (
                                                                                    <div
                                                                                        key={idx}
                                                                                        className="text-[10.5px] font-bold leading-snug text-center border-b border-[#D3E6E2]/40 last:border-b-0 pb-1 last:pb-0"
                                                                                    >
                                                                                        <span className="font-extrabold">{highlightText(batchLabels, activeHighlightQuery)}</span>{" "}
                                                                                        {highlightText(first.subject, activeHighlightQuery)}{" "}
                                                                                        {highlightText(first.faculty, activeHighlightQuery)}{" "}
                                                                                        {/* Lab with clean status indicator */}
                                                                                        <span
                                                                                            className={`inline-flex items-center gap-1 cursor-pointer font-bold ${
                                                                                                badgeStyle ? `px-1.5 py-0.5 rounded border text-[9.5px] ${badgeStyle}` : "text-[#0F766E]"
                                                                                            }`}
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                if (tooltipData) {
                                                                                                    setTooltip({ x: e.clientX, y: e.clientY, content: tooltipData });
                                                                                                }
                                                                                            }}
                                                                                            title={labStatus !== "MAPPED" ? `${labStatus}: click for details` : ""}
                                                                                        >
                                                                                            <span>{highlightText(labDisplay, activeHighlightQuery)}</span>
                                                                                            {labStatus === "FALLBACK" && (
                                                                                                <span className="text-[8.5px] px-1 py-0.2 rounded font-semibold bg-amber-200/80 text-amber-900">
                                                                                                    Fallback
                                                                                                </span>
                                                                                            )}
                                                                                            {labStatus === "MANUAL" && (
                                                                                                <span className="text-[8.5px] px-1 py-0.2 rounded font-semibold bg-purple-200/80 text-purple-900">
                                                                                                    Manual
                                                                                                </span>
                                                                                            )}
                                                                                            {labStatus === "UNRESOLVED" && (
                                                                                                <span className="text-[8.5px] px-1 py-0.2 rounded font-semibold bg-red-200/80 text-red-900">
                                                                                                    No Lab
                                                                                                </span>
                                                                                            )}
                                                                                            {(labStatus === "FALLBACK" || labStatus === "MANUAL" || labStatus === "UNRESOLVED") && (
                                                                                                <Info className="w-2.5 h-2.5 inline opacity-60" />
                                                                                            )}
                                                                                        </span>
                                                                                    </div>
                                                                                );
                                                                            });
                                                                        })()}
                                                                        {/* Embedded TY/BTECH Tutorial Allocations (lab-merged) */}
                                                                        {session.tutorialAllocations && session.tutorialAllocations.length > 0 && (() => {
                                                                            const seen = new Set();
                                                                            const uniqueTuts = session.tutorialAllocations.filter((t) => {
                                                                                const k = `${t.batch}_${t.subject}`;
                                                                                if (seen.has(k)) return false;
                                                                                seen.add(k);
                                                                                return true;
                                                                            });
                                                                            return (
                                                                                <div className="mt-1 pt-1 border-t border-teal-300/50 space-y-0.5">
                                                                                    <span className="text-[8px] uppercase tracking-widest font-extrabold text-teal-700 opacity-80">Tutorial</span>
                                                                                    {uniqueTuts.map((tut, ti) => (
                                                                                        <div key={ti} className="text-[9.5px] font-semibold text-teal-900 leading-tight">
                                                                                            <span className="inline-flex items-center gap-0.5 bg-teal-100 border border-teal-300 rounded px-1 py-0.5 text-[8.5px] font-bold text-teal-800">TUT</span>
                                                                                            {" "}{tut.batch} {tut.subject} {tut.faculty}{tut.location ? ` · ${tut.location}` : ""}
                                                                                        </div>
                                                                                    ))}
                                                                                </div>
                                                                            );
                                                                        })()}
                                                                    </div>
                                                                ) : (
                                                                    <div className="text-[10.5px] font-bold leading-snug text-center">
                                                                        {highlightText(session.subject, activeHighlightQuery)}/{highlightText(session.faculty || "Prof", activeHighlightQuery)}/{highlightText(session.location || "CR3", activeHighlightQuery)}
                                                                    </div>
                                                                )
                                                            ) : (
                                                                <div className="h-full flex items-center justify-center text-[#D3E6E2] font-mono text-[10px]">
                                                                    -
                                                                </div>
                                                            )}
                                                        </td>
                                                    );
                                                })}
                                            </tr>

                                            {/* Full Row Merged Short Recess */}
                                            {slotIndex === 1 && (
                                                <tr className={`bg-amber-50 text-amber-900 font-bold border-y border-amber-200 transition-opacity duration-200 ${inspector ? "opacity-25" : ""}`}>
                                                    <td colSpan={7} className="py-1.5 px-4 text-center text-xs tracking-widest uppercase font-extrabold bg-amber-100/70">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Coffee className="w-3.5 h-3.5 text-amber-800" />
                                                            <span>SHORT RECESS (11.15 - 11.30 AM)</span>
                                                        </span>
                                                    </td>
                                                </tr>
                                            )}

                                            {/* Full Row Merged Long Recess */}
                                            {slotIndex === 3 && (
                                                <tr className={`bg-amber-50 text-amber-900 font-bold border-y border-amber-200 transition-opacity duration-200 ${inspector ? "opacity-25" : ""}`}>
                                                    <td colSpan={7} className="py-1.5 px-4 text-center text-xs tracking-widest uppercase font-extrabold bg-amber-100/70">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Utensils className="w-3.5 h-3.5 text-amber-800" />
                                                            <span>LONG RECESS (1.30 - 2.15 PM)</span>
                                                        </span>
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
