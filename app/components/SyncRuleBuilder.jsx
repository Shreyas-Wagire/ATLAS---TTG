"use client";

import React, { useState } from "react";
import { Link2, Plus, Trash2, Check, Zap, Sparkles } from "lucide-react";
import { autoDetectSyncConstraints } from "../utils/parseSyncConstraints";
import { useAppFeedback } from "./AppFeedbackProvider";

export default function SyncRuleBuilder({ subjects = [], syncRules = [], setSyncRules }) {
    const { notifySuccess, notifyInfo, confirmDelete } = useAppFeedback();
    const [groupName, setGroupName] = useState("");
    const [selectedCourses, setSelectedCourses] = useState([]);

    const uniqueCourseNames = Array.from(
        new Set(subjects.map((s) => s.subject || s.subjectName || s.name).filter(Boolean))
    );

    const toggleCourse = (cName) => {
        if (selectedCourses.includes(cName)) {
            setSelectedCourses(selectedCourses.filter((c) => c !== cName));
        } else {
            setSelectedCourses([...selectedCourses, cName]);
        }
    };

    const handleAddRule = (e) => {
        e.preventDefault();
        if (!groupName.trim() || selectedCourses.length < 2) return;

        const newRule = {
            groupName: groupName.trim(),
            courses: selectedCourses,
        };

        setSyncRules([...syncRules, newRule]);
        notifySuccess(`Created sync group "${newRule.groupName}"`, [`${selectedCourses.length} linked courses`]);
        setGroupName("");
        setSelectedCourses([]);
    };

    const handleAutoDetect = () => {
        const detected = autoDetectSyncConstraints(subjects) || [];
        const existingNames = new Set(syncRules.map((r) => String(r.groupName || "").toUpperCase()));
        const additions = detected.filter((r) => !existingNames.has(String(r.groupName || "").toUpperCase()));

        if (additions.length === 0) {
            notifyInfo(
                detected.length > 0
                    ? "All detected PE / parallel sync groups are already active."
                    : "No parallel or Professional Elective sync groups detected in current courses."
            );
            return;
        }

        setSyncRules([...syncRules, ...additions]);
        notifySuccess(`Added ${additions.length} auto-detected sync group(s).`);
    };

    const handleDeleteRule = (idx) => {
        const rule = syncRules[idx];
        confirmDelete({
            title: "Delete Sync Group",
            message: `Are you sure you want to delete sync group "${rule?.groupName || "this group"}"?`,
            confirmLabel: "Delete Sync Group",
            onConfirm: () => {
                setSyncRules(syncRules.filter((_, i) => i !== idx));
                notifySuccess(`Deleted sync group "${rule?.groupName || "Sync Group"}"`);
            },
        });
    };

    return (
        <div className="atlas-settings-card rounded-[22px] bg-white border border-[#dce8ef] shadow-[0_12px_40px_-32px_rgba(20,57,51,0.3)] overflow-hidden">
            <div className="px-5 sm:px-6 py-5 bg-white border-b border-[#dce8ef] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#dce8ef] flex items-center justify-center text-[#005B91]">
                        <Link2 className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold tracking-tight text-[#17212B]">
                            Same-Slot Elective & PE Synchronization Rules
                        </h3>
                        <p className="text-xs text-[#17212B] mt-0.5">
                            Force Professional Electives and parallel courses to lock into identical time slots across divisions
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleAutoDetect}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#EAF6FF] text-[#005B91] border border-[#dce8ef] text-xs font-extrabold transition-colors cursor-pointer"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Auto-Detect Sync Groups</span>
                    </button>
                    <span className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white text-[#17212B] border border-[#dce8ef]">
                        {syncRules.length} Sync Group{syncRules.length !== 1 ? "s" : ""}
                    </span>
                </div>
            </div>

            <div className="p-6 space-y-6">
                <form onSubmit={handleAddRule} className="p-5 rounded-2xl bg-white border border-[#dce8ef] space-y-4">
                    <h4 className="text-xs font-bold uppercase text-[#005B91] tracking-wider">
                        Configure Elective Parallel Group
                    </h4>

                    <div>
                        <label className="block text-[11px] font-bold text-[#005B91] mb-1">
                            Elective Group Identifier
                        </label>
                        <input
                            type="text"
                            placeholder="e.g. Open Elective III Group"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            className="w-full max-w-md px-3 py-2 rounded-lg bg-white border border-[#dce8ef] text-xs font-bold text-[#005B91] placeholder-[#94a3b8] focus:outline-none focus:border-[#005B91]"
                        />
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold text-[#005B91] mb-2">
                            Select Parallel Courses (Must Select 2 or More)
                        </label>
                        {uniqueCourseNames.length === 0 ? (
                            <p className="text-xs text-[#005B91] italic">No courses loaded for this department yet.</p>
                        ) : (
                            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2 rounded-lg bg-white border border-[#dce8ef]">
                                {uniqueCourseNames.map((cName) => {
                                    const isSelected = selectedCourses.includes(cName);
                                    return (
                                        <button
                                            type="button"
                                            key={cName}
                                            onClick={() => toggleCourse(cName)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                                isSelected
                                                    ? "bg-[#005B91] text-white shadow-2xs"
                                                    : "bg-white text-[#005B91] hover:bg-white border border-[#dce8ef]"
                                            }`}
                                        >
                                            {isSelected && <Check className="w-3 h-3" />}
                                            <span>{cName}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            disabled={!groupName.trim() || selectedCourses.length < 2}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#005B91] hover:bg-[#005B91] disabled:opacity-50 text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Create Parallel Sync Rule</span>
                        </button>
                    </div>
                </form>

                {/* Active Rules List */}
                <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase text-[#005B91] tracking-wider">
                        Active Synchronization Groups ({syncRules.length})
                    </h4>
                    {syncRules.length === 0 ? (
                        <div className="p-6 rounded-xl bg-white/50 border border-[#dce8ef] text-center text-[#005B91] text-xs font-medium">
                            No synchronization groups active. Click &ldquo;Auto-Detect Sync Groups&rdquo; or select 2+ courses above.
                        </div>
                    ) : (
                        syncRules.map((rule, idx) => (
                            <div
                                key={idx}
                                className="p-4 rounded-xl bg-white border border-[#dce8ef] flex items-center justify-between gap-4 shadow-2xs"
                            >
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                        <h5 className="text-xs font-extrabold text-[#005B91] flex items-center gap-1">
                                            <Zap className="w-3.5 h-3.5 text-[#005B91]" />
                                            <span>{rule.groupName}</span>
                                        </h5>
                                        {rule.isProfessionalElective && (
                                            <span className="px-2 py-0.5 rounded bg-[#E6F4F1] text-emerald-800 border border-emerald-200 text-[10px] font-extrabold uppercase">
                                                PE Sync
                                            </span>
                                        )}
                                        {rule.year && (
                                            <span className="px-2 py-0.5 rounded bg-white text-[#17212B] border border-[#dce8ef] text-[10px] font-extrabold">
                                                {rule.year}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(rule.courses || []).map((c, i) => (
                                            <span
                                                key={i}
                                                className="px-2 py-0.5 rounded bg-white text-[#005B91] border border-[#dce8ef] text-[11px] font-bold"
                                            >
                                                {c}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteRule(idx)}
                                    className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#005B91] hover:text-red-600 transition-colors cursor-pointer"
                                    title="Delete Sync Group"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
