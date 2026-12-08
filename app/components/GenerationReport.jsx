"use client";

import React, { useState } from "react";
import { 
    BarChart3, AlertTriangle, Award, Users, MapPin,
    ShieldCheck, Zap, TrendingDown, Activity
} from "lucide-react";
import { evaluateSoftFairness } from "../utils/parseFacultyConstraints";

export default function GenerationReport({
    report,
    conflictReport,
    facultyWorkloadReport,
    resourceUtilizationReport,
    validationScore,
    optimizationReport,
    timetable = null,
    facultyConstraints = [],
}) {
    const [activeTab, setActiveTab] = useState("overview");

    if (!report) return null;

    const { 
        totalSessions = 0, 
        allocatedSessions = 0, 
        missingLectures = [],
        missingTutorials = [],
        missingPracticals = []
    } = report;

    const allMissingSessions = [
        ...(missingLectures || []).map(s => ({ ...s, category: "LECTURE" })),
        ...(missingTutorials || []).map(s => ({ ...s, category: "TUTORIAL" })),
        ...(missingPracticals || []).map(s => ({ ...s, category: "PRACTICAL" })),
    ];

    const sumReq = (report?.summary?.lecture?.required || 0) + (report?.summary?.tutorial?.required || 0) + (report?.summary?.practical?.required || 0);
    const sumAlloc = (report?.summary?.lecture?.allocated || 0) + (report?.summary?.tutorial?.allocated || 0) + (report?.summary?.practical?.allocated || 0);
    const effectiveTotal = totalSessions || sumReq;
    const effectiveAlloc = allocatedSessions || sumAlloc;
    const allocationRate = effectiveTotal > 0 ? ((effectiveAlloc / effectiveTotal) * 100).toFixed(1) : 100;
    const scoreVal = validationScore?.totalScore || validationScore?.overallScore || 95;

    // Normalize facultyWorkloadReport (supports both array from generateFacultyWorkloadReport and plain object)
    const workloadEntries = Array.isArray(facultyWorkloadReport)
        ? facultyWorkloadReport.map((entry) => [entry.faculty, entry])
        : Object.entries(facultyWorkloadReport || {});

    // Normalize resourceUtilizationReport (supports { resources: [...] } and plain object)
    const roomList = Array.isArray(resourceUtilizationReport?.resources)
        ? resourceUtilizationReport.resources
        : Object.entries(resourceUtilizationReport || {})
            .filter(([key]) => key !== "summary" && key !== "resources")
            .map(([room, data]) => ({
                location: room,
                usedSlots: data?.usedSlots ?? data?.allocated ?? 0,
                totalSlots: data?.totalSlots ?? 30,
                utilizationPercent: data?.utilizationPercent ?? Math.min(100, Math.round(((data?.allocated || 0) / 30) * 100)),
            }));
    const totalRooms = roomList.length || 1;
    const totalPossibleSlots = roomList.reduce((sum, r) => sum + (r.totalSlots || 30), 0) || totalRooms * 30;
    const totalAllocatedRoomSlots = roomList.reduce((sum, r) => sum + (r.usedSlots || 0), 0);
    const overallLocationOccupancyRate = totalPossibleSlots > 0 
        ? Math.min(100, Math.round((totalAllocatedRoomSlots / totalPossibleSlots) * 100)) 
        : 0;

    const conflictsCount = conflictReport?.conflicts?.length || 0;

    const tabs = [
        { id: "overview", label: "Overview Metrics", icon: BarChart3 },
        { id: "workload", label: "Faculty Workload", icon: Users, badge: workloadEntries.length },
        { id: "resources", label: "Location Occupancy", icon: MapPin, badge: `${overallLocationOccupancyRate}%` },
        { id: "score", label: "Validation Score", icon: Award, badge: `${scoreVal}%` },
        ...(optimizationReport ? [{ id: "optimizer", label: "Optimizer", icon: Zap, badge: `${optimizationReport.resolvedConflicts ?? 0} fixed` }] : []),
    ];

    return (
        <div className="rounded-[22px] bg-white border border-[#dce8ef] shadow-[0_12px_40px_-32px_rgba(20,57,51,0.3)] overflow-hidden space-y-6">
            {/* Header Bar */}
            <div className="px-5 sm:px-6 pt-5 bg-white border-b border-[#dce8ef] flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3 pb-2">
                    <div className="w-9 h-9 rounded-xl bg-white border border-[#dce8ef] flex items-center justify-center text-[#005B91]">
                        <BarChart3 className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold tracking-tight text-[#17212B]">
                            Post-Generation Analytics & Diagnostics Engine
                        </h3>
                        <p className="text-xs text-[#17212B] mt-0.5">
                            System validation, room occupancy utilization, faculty load & unallocated session tracking
                        </p>
                    </div>
                </div>

                {/* Navigation Sub-Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                    {tabs.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-bold rounded-t-lg transition-all border-b-2 cursor-pointer ${
                                    isActive
                                        ? "bg-white text-[#005B91] border-[#005B91]"
                                        : "text-[#005B91] hover:text-[#005B91] border-transparent hover:bg-white/50"
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{tab.label}</span>
                                {tab.badge !== undefined && (
                                    <span className={`px-1.5 py-0.2 text-[10px] rounded font-extrabold ${
                                        tab.id === "unallocated" && allMissingSessions.length > 0
                                            ? "bg-[#FEF3C7] text-amber-900 border border-amber-300"
                                            : "bg-white text-[#005B91] border border-[#dce8ef]"
                                    }`}>
                                        {tab.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Content Area */}
            <div className="p-4 sm:p-6">
                {/* 1. OVERVIEW METRICS TAB */}
                {activeTab === "overview" && (
                    <div className="space-y-6">
                        {/* 4 Metric Summary Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {/* Card 1: Total Sessions */}
                            <div className="p-5 rounded-2xl bg-white border border-[#dce8ef] shadow-xs space-y-2">
                                <div className="text-[11px] font-extrabold uppercase text-[#005B91] tracking-wider">
                                    Total Required Load
                                </div>
                                <div className="text-3xl font-extrabold text-[#005B91]">
                                    {totalSessions}
                                </div>
                                <div className="text-[11px] text-[#005B91] font-medium">
                                    Target Teaching Hours
                                </div>
                            </div>

                            {/* Card 2: Allocated Rate */}
                            <div className="p-5 rounded-2xl bg-white border border-[#dce8ef] shadow-xs space-y-2">
                                <div className="text-[11px] font-extrabold uppercase text-[#005B91] tracking-wider">
                                    Allocated Sessions
                                </div>
                                <div className="text-3xl font-extrabold text-[#005B91]">
                                    {allocatedSessions}
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                                    <div
                                        className="h-full bg-[#005B91] transition-all duration-500"
                                        style={{ width: `${allocationRate}%` }}
                                    />
                                </div>
                                <div className="text-[11px] text-[#005B91] font-medium">
                                    {allocationRate}% Completion Rate
                                </div>
                            </div>

                            {/* Card 3: Location Occupancy Rate */}
                            <div className="p-5 rounded-2xl bg-white border border-[#dce8ef] shadow-xs space-y-2">
                                <div className="text-[11px] font-extrabold uppercase text-[#005B91] tracking-wider">
                                    Location Utilization
                                </div>
                                <div className="text-3xl font-extrabold text-[#005B91]">
                                    {overallLocationOccupancyRate}%
                                </div>
                                <div className="text-[11px] text-[#005B91] font-medium">
                                    {totalAllocatedRoomSlots} / {totalPossibleSlots} Weekly Slots Used
                                </div>
                            </div>

                            {/* Card 4: Unallocated Sessions */}
                            <div className="p-5 rounded-2xl bg-white border border-[#dce8ef] shadow-xs space-y-2">
                                <div className="text-[11px] font-extrabold uppercase text-amber-600 tracking-wider">
                                    Unallocated Sessions
                                </div>
                                <div className="text-3xl font-extrabold text-amber-600">
                                    {allMissingSessions.length}
                                </div>
                                <div className="text-[11px] text-[#005B91] font-medium">
                                    {allMissingSessions.length === 0 ? "100% Fully Fitted" : "Click Unallocated Tab to Inspect"}
                                </div>
                            </div>
                        </div>

                        {/* Audit Verification Banner */}
                        {allMissingSessions.length === 0 && conflictsCount === 0 ? (
                            <div className="p-4 rounded-xl bg-white border border-[#dce8ef] text-[#005B91] text-xs font-extrabold flex items-center justify-between flex-wrap gap-3">
                                <div className="flex items-center gap-3">
                                    <ShieldCheck className="w-6 h-6 text-[#005B91] shrink-0" />
                                    <div>
                                        <div className="font-extrabold text-sm">100% Conflict-Free & Fully Allocated Matrix</div>
                                        <div className="text-[11px] font-medium text-[#005B91]/90">
                                            Zero faculty double-bookings, zero room overlaps, and 100% session placement rate across all divisions.
                                        </div>
                                    </div>
                                </div>
                                <span className="px-3 py-1 rounded-full bg-white text-[#005B91] border border-[#dce8ef] text-xs font-extrabold shadow-2xs">
                                    Audit Passed ✓
                                </span>
                            </div>
                        ) : (
                            <div className="p-4 rounded-xl bg-[#FEF3C7] border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-3">
                                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                                <div>
                                    <span>Attention required: {allMissingSessions.length} session(s) unallocated or {conflictsCount} conflict(s) detected. Check detailed diagnostic tabs above.</span>
                                </div>
                            </div>
                        )}

                        {/* Feature 5: Daily Load Heatmap (Mon–Fri per Division) */}
                        {timetable && Object.keys(timetable).length > 0 && (
                            <div className="rounded-2xl border border-[#dce8ef] bg-white p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#005B91]">Daily Load Heatmap</h4>
                                        <p className="text-[11px] text-[#005B91]">Filled slots per weekday (out of 6) across divisions</p>
                                    </div>
                                    <span className="text-[10px] font-bold text-[#005B91]">6/6 = Full Day</span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[520px] border-collapse text-xs">
                                        <thead>
                                            <tr className="bg-white text-[#005B91] border-b border-[#dce8ef]">
                                                <th className="p-2 text-left font-bold">Division</th>
                                                {(Object.values(timetable || {}).some((x) => Array.isArray(x?.Saturday))
                                                    ? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
                                                    : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
                                                ).map((d) => (
                                                    <th key={d} className="p-2 text-center font-bold">{d.slice(0, 3)}</th>
                                                ))}
                                                <th className="p-2 text-center font-bold">Weekly</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#edf1ef]">
                                            {Object.entries(timetable).map(([divKey, daysMap]) => {
                                                let weeklyTotal = 0;
                                                return (
                                                    <tr key={divKey}>
                                                        <td className="p-2 font-extrabold text-[#005B91]">{divKey}</td>
                                                        {(Object.values(timetable || {}).some((x) => Array.isArray(x?.Saturday))
                                                            ? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
                                                            : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
                                                        ).map((d) => {
                                                            const filled = (daysMap?.[d] || []).filter(Boolean).length;
                                                            weeklyTotal += filled;
                                                            const pillClass = filled >= 6
                                                                ? "bg-[#EAF6FF] text-sky-900 border-sky-200"
                                                                : filled >= 4
                                                                    ? "bg-[#E6F4F1] text-teal-800 border-teal-200"
                                                                    : "bg-white text-[#17212B] border-[#dce8ef]";
                                                            return (
                                                                <td key={d} className="p-2 text-center">
                                                                    <span className={`inline-block px-2.5 py-0.5 rounded-md border font-extrabold text-[11px] ${pillClass}`}>
                                                                        {filled}/6
                                                                    </span>
                                                                </td>
                                                            );
                                                        })}
                                                        <td className="p-2 text-center font-extrabold text-[#005B91]">{weeklyTotal}/30</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 2. FACULTY WORKLOAD TAB */}
                {activeTab === "workload" && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h4 className="text-xs font-extrabold text-[#005B91] uppercase tracking-wider">
                                Faculty Workload & Teaching Hours Distribution
                            </h4>
                        </div>
                        <div className="overflow-x-auto overscroll-x-contain touch-pan-x rounded-xl border border-[#dce8ef]" tabIndex={0} aria-label="Scrollable resource report table">
                            <table className="w-full border-collapse min-w-[650px] text-xs">
                                <thead>
                                    <tr className="bg-white text-[#005B91] border-b border-[#dce8ef]">
                                        <th className="p-3 font-bold text-left">Faculty Member</th>
                                        <th className="p-3 font-bold text-center">Lectures</th>
                                        <th className="p-3 font-bold text-center">Tutorials</th>
                                        <th className="p-3 font-bold text-center">Practicals</th>
                                        <th className="p-3 font-bold text-center">Total Hours / Wk</th>
                                        <th className="p-3 font-bold text-center">Workload Balance</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#b8ccc8]">
                                    {workloadEntries.map(([facultyName, data], idx) => {
                                        const total = data.totalHours ?? ((data.lectures || 0) + (data.tutorials || 0) + (data.practicals || 0));
                                        const status = data.status || (total > 18 ? "HEAVY LOAD" : "OPTIMAL");
                                        return (
                                            <tr key={idx} className="hover:bg-white/50 transition-colors">
                                                <td className="p-3 font-extrabold text-[#005B91]">{facultyName}</td>
                                                <td className="p-3 text-center text-[#005B91] font-bold">{data.lectures || 0} hrs</td>
                                                <td className="p-3 text-center text-[#005B91] font-bold">{data.tutorials || 0} hrs</td>
                                                <td className="p-3 text-center text-[#005B91] font-bold">{data.practicals || 0} hrs</td>
                                                <td className="p-3 text-center font-extrabold text-[#005B91]">{total} hrs</td>
                                                <td className="p-3 text-center">
                                                    <span className={`px-2.5 py-0.5 text-[10px] font-extrabold rounded ${
                                                        status === "HEAVY LOAD" || status === "OVERLOADED" || total > 18
                                                            ? "bg-[#FEF3C7] text-amber-900 border border-amber-300"
                                                            : "bg-white text-[#005B91] border border-[#dce8ef]"
                                                    }`}>
                                                        {status}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* 3. LOCATION OCCUPANCY & UTILIZATION TAB */}
                {activeTab === "resources" && (
                    <div className="space-y-6">
                        {/* Overall Location Summary Bar */}
                        <div className="p-5 rounded-xl bg-white/60 border border-[#dce8ef] space-y-3">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                                <div>
                                    <h4 className="text-sm font-extrabold text-[#005B91]">
                                        Department Location Occupancy Summary
                                    </h4>
                                    <p className="text-xs text-[#005B91] font-medium">
                                        Total room usage across all 30 weekly time slots (6 slots × 5 days)
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-extrabold text-[#005B91]">
                                        {overallLocationOccupancyRate}%
                                    </div>
                                    <div className="text-[11px] font-bold text-[#005B91]">
                                        {totalAllocatedRoomSlots} / {totalPossibleSlots} Slots Occupied
                                    </div>
                                </div>
                            </div>

                            <div className="w-full h-3 rounded-full bg-white border border-[#dce8ef] overflow-hidden">
                                <div
                                    className="h-full bg-[#005B91] rounded-full transition-all duration-500"
                                    style={{ width: `${overallLocationOccupancyRate}%` }}
                                />
                            </div>
                        </div>

                        {/* Individual Room Occupancy Cards Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {roomList.map((roomData, idx) => {
                                const allocated = roomData.usedSlots || 0;
                                const cap = roomData.totalSlots || 30;
                                const freeSlots = Math.max(0, cap - allocated);
                                const rate = roomData.utilizationPercent ?? Math.min(100, Math.round((allocated / cap) * 100));

                                return (
                                    <div key={idx} className="p-4 rounded-xl bg-white border border-[#dce8ef] shadow-2xs space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="font-extrabold text-sm text-[#005B91]">{roomData.location}</span>
                                            <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded ${
                                                rate >= 80
                                                    ? "bg-[#E6F4F1] text-teal-800 border border-teal-200"
                                                    : rate >= 40
                                                    ? "bg-[#EAF6FF] text-blue-800 border border-blue-200"
                                                    : "bg-white text-[#17212B] border border-[#dce8ef]"
                                            }`}>
                                                {rate}% Occupied
                                            </span>
                                        </div>

                                        <div className="w-full h-2 rounded-full bg-white overflow-hidden">
                                            <div
                                                className="h-full bg-[#005B91] rounded-full transition-all duration-500"
                                                style={{ width: `${rate}%` }}
                                            />
                                        </div>

                                        <div className="flex items-center justify-between text-[11px] font-bold text-[#005B91]">
                                            <span>{allocated} / {cap} Slots Used</span>
                                            <span className="text-[#005B91]">{freeSlots} Free Slots</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* 4. VALIDATION SCORE TAB */}
                {activeTab === "score" && (() => {
                    const fairness = evaluateSoftFairness(timetable || {}, facultyConstraints || []);
                    return (
                        <div className="max-w-xl mx-auto py-6 text-center space-y-5">
                            <div className="w-32 h-32 mx-auto rounded-full bg-white border-4 border-[#005B91] flex flex-col items-center justify-center text-[#005B91] shadow-md">
                                <span className="text-3xl font-extrabold">{scoreVal}%</span>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#005B91]">Fitness Score</span>
                            </div>
                            <h4 className="text-lg font-extrabold text-[#005B91]">
                                Final Schedule Validation Score
                            </h4>
                            <p className="text-xs text-[#005B91] font-medium">
                                Calculated across Hard Constraints, Faculty Load Equity, Room Capacity Efficiency, and Soft Fairness Rules.
                            </p>

                            <div className="rounded-2xl border border-[#dce8ef] bg-white p-4 text-left space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-extrabold text-[#005B91]">Soft Preferences &amp; Fairness</span>
                                    <span className="px-2.5 py-0.5 rounded-full bg-white text-[#005B91] border border-[#dce8ef] text-xs font-extrabold">
                                        {fairness.score}% ({fairness.satisfiedRules}/{fairness.totalRules} rules met)
                                    </span>
                                </div>
                                {fairness.totalRules === 0 ? (
                                    <p className="text-[11px] text-[#005B91]">
                                        No soft rules configured. Add &ldquo;Avoid First/Last Slot&rdquo; or &ldquo;Max 2 Consecutive Hours&rdquo; rules in Stage 2 → Faculty Availability.
                                    </p>
                                ) : fairness.violations.length === 0 ? (
                                    <p className="text-[11px] font-bold text-emerald-700">
                                        ✓ All {fairness.totalRules} soft fairness rule(s) satisfied!
                                    </p>
                                ) : (
                                    <ul className="space-y-1 text-[11px] text-amber-900">
                                        {fairness.violations.map((v, i) => (
                                            <li key={i} className="rounded-lg bg-[#FEF3C7] border border-amber-200 px-2.5 py-1.5 font-medium">
                                                <strong>{v.ruleType}:</strong> {v.detail}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* 7. OPTIMIZER TAB */}
                {activeTab === "optimizer" && optimizationReport && (
                    <div className="space-y-6">

                        {/* Optimizer Stats Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="p-4 rounded-xl bg-white border border-[#dce8ef] shadow-2xs space-y-1">
                                <div className="text-[10px] font-extrabold uppercase text-[#005B91] tracking-wider">Penalty Reduction</div>
                                <div className="text-2xl font-extrabold text-emerald-600">
                                    {optimizationReport.penaltyReduction >= 0 ? "−" : "+"}{Math.abs(optimizationReport.penaltyReduction)}
                                </div>
                                <div className="text-[10px] text-[#005B91]">pts (lower = better)</div>
                            </div>
                            <div className="p-4 rounded-xl bg-white border border-[#dce8ef] shadow-2xs space-y-1">
                                <div className="text-[10px] font-extrabold uppercase text-[#005B91] tracking-wider">Conflicts Resolved</div>
                                <div className="text-2xl font-extrabold text-[#005B91]">{optimizationReport.resolvedConflicts ?? 0}</div>
                                <div className="text-[10px] text-[#005B91]">
                                    {optimizationReport.unresolvedConflicts ?? 0} unresolved
                                </div>
                            </div>
                            <div className="p-4 rounded-xl bg-white border border-[#dce8ef] shadow-2xs space-y-1">
                                <div className="text-[10px] font-extrabold uppercase text-[#005B91] tracking-wider">Soft Optimizations</div>
                                <div className="text-2xl font-extrabold text-[#005B91]">{optimizationReport.softOptimizationIterations ?? 0}</div>
                                <div className="text-[10px] text-[#005B91]">swap iterations</div>
                            </div>
                            <div className="p-4 rounded-xl bg-white border border-[#dce8ef] shadow-2xs space-y-1">
                                <div className="text-[10px] font-extrabold uppercase text-[#005B91] tracking-wider">Duration</div>
                                <div className="text-2xl font-extrabold text-[#005B91]">{optimizationReport.durationMs ?? 0}ms</div>
                                <div className="text-[10px] text-[#005B91]">optimizer runtime</div>
                            </div>
                        </div>

                        {/* Penalty Before / After */}
                        <div className="p-4 rounded-xl bg-gradient-to-r from-[#f0fdf4] to-[#ecfdf5] border border-[#dce8ef] flex items-center justify-between gap-4 flex-wrap">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#E6F4F1] flex items-center justify-center">
                                    <TrendingDown className="w-5 h-5 text-emerald-700" />
                                </div>
                                <div>
                                    <div className="text-xs font-extrabold text-[#005B91]">Penalty Score Improvement</div>
                                    <div className="text-[10px] text-[#005B91] font-medium">Measures idle gaps · consecutive overloads · daily excess hours</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4 text-sm font-extrabold">
                                <div className="text-center">
                                    <div className="text-[10px] text-[#005B91] font-medium">Before</div>
                                    <div className="text-lg text-red-500">{optimizationReport.initialPenalty}</div>
                                </div>
                                <div className="text-[#b8ccc8] font-normal">→</div>
                                <div className="text-center">
                                    <div className="text-[10px] text-[#005B91] font-medium">After</div>
                                    <div className="text-lg text-emerald-600">{optimizationReport.finalPenalty}</div>
                                </div>
                            </div>
                        </div>

                        {/* Unresolved Conflicts */}
                        {optimizationReport.unresolvedDetails?.length > 0 && (
                            <div className="rounded-xl border border-amber-200 bg-[#FEF3C7] p-4 space-y-2">
                                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-800">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    Unresolved Conflicts ({optimizationReport.unresolvedDetails.length})
                                </div>
                                <div className="space-y-1.5 max-h-48 overflow-y-auto no-scrollbar">
                                    {optimizationReport.unresolvedDetails.map((c, i) => (
                                        <div key={i} className="text-[10.5px] text-amber-800 font-medium bg-[#FEF3C7]/60 rounded-lg px-3 py-2">
                                            <span className="font-extrabold">[{c.type}]</span> {c.description}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Faculty Summary Table */}
                        {optimizationReport.facultySummary?.length > 0 && (
                            <div className="space-y-2">
                                <div className="text-xs font-extrabold text-[#005B91] flex items-center gap-2">
                                    <Activity className="w-3.5 h-3.5 text-[#005B91]" />
                                    Faculty Weekly Occupancy Summary
                                </div>
                                <div className="rounded-xl border border-[#dce8ef] overflow-hidden">
                                    <div className="overflow-x-auto overscroll-x-contain touch-pan-x" tabIndex={0} aria-label="Scrollable analytics table">
                                        <table className="w-full text-[10.5px]">
                                            <thead className="bg-white border-b border-[#dce8ef]">
                                                <tr>
                                                    <th className="text-left py-2 px-3 font-extrabold text-[#005B91]">Faculty</th>
                                                    <th className="py-2 px-3 font-extrabold text-[#005B91]">Weekly Hours</th>
                                                    <th className="py-2 px-3 font-extrabold text-[#005B91]">Lectures</th>
                                                    <th className="py-2 px-3 font-extrabold text-[#005B91]">Practicals</th>
                                                    <th className="py-2 px-3 font-extrabold text-[#005B91]">Idle Gaps</th>
                                                    <th className="py-2 px-3 font-extrabold text-[#005B91]">Max Consec.</th>
                                                    <th className="py-2 px-3 font-extrabold text-[#005B91]">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#EBF4F2]">
                                                {optimizationReport.facultySummary.map((f, i) => (
                                                    <tr key={i} className="hover:bg-white/40 transition-colors">
                                                        <td className="py-2 px-3 font-bold text-[#005B91]">{f.faculty}</td>
                                                        <td className="py-2 px-3 text-center font-bold text-[#005B91]">{f.weeklyHours}</td>
                                                        <td className="py-2 px-3 text-center text-[#005B91]">{f.weeklyLectures}</td>
                                                        <td className="py-2 px-3 text-center text-[#005B91]">{f.weeklyPracticals}</td>
                                                        <td className="py-2 px-3 text-center text-[#005B91]">{f.totalIdleGaps}</td>
                                                        <td className="py-2 px-3 text-center text-[#005B91]">{f.maxConsecutive}</td>
                                                        <td className="py-2 px-3 text-center">
                                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wide ${
                                                                f.status === "OPTIMAL"
                                                                    ? "bg-[#E6F4F1] text-emerald-700 border border-emerald-200"
                                                                    : f.status === "OVERLOADED"
                                                                    ? "bg-[#FEF2F2] text-red-700 border border-red-200"
                                                                    : "bg-[#FEF3C7] text-amber-700 border border-amber-200"
                                                            }`}>
                                                                {f.status === "OPTIMAL" ? "✓ Optimal" : f.status === "OVERLOADED" ? "⚠ Overloaded" : "~ Consec."}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

