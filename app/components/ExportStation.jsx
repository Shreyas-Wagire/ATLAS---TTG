"use client";

import React, { useMemo, useState } from "react";
import {
    Download, FileSpreadsheet, Printer, Layers, Users, MapPin,
    Grid, Building2, BarChart3, Sparkles, CheckSquare, ChevronDown, Package
} from "lucide-react";
import { exportTimetable, exportBulkDistributionZip } from "../utils/exportTimetable";
import { generateFacultyTimetable } from "../utils/generateFacultyTimetable";
import { generateLocationTimetable } from "../utils/generateLocationTimetable";
import { generateFacultyWorkloadReport } from "../utils/generateFacultyWorkloadReport";
import ShimmerButton from "./ui/ShimmerButton";
import { useAppFeedback } from "./AppFeedbackProvider";

export default function ExportStation({
    timetable = {},
    report = null,
    conflictReport = null,
    facultyWorkloadReport = null,
    resourceUtilizationReport = null,
    facultyTimetable = null,
    locationTimetable = null,
    validationScore = null,
    isMultiDept = false,
    departmentOrder = [],
    departmentResults = {},
    facultyRegistryReport = null,
}) {
    const { notifySuccess, notifyError } = useAppFeedback();
    const [fileName, setFileName] = useState("");
    const [selectedDepartment, setSelectedDepartment] = useState("ALL");
    const [showCustomPicker, setShowCustomPicker] = useState(false);
    const [showBranding, setShowBranding] = useState(false);
    const [branding, setBranding] = useState({
        collegeName: "",
        departmentHeader: "",
        academicYear: "",
        hodSign: "",
        principalSign: "",
    });

    const inferredDepartments = useMemo(() => [...new Set(
        Object.keys(timetable || {}).filter((k) => k.includes(":")).map((k) => k.split(":", 1)[0])
    )], [timetable]);
    const departments = departmentOrder.length > 0 ? departmentOrder : inferredDepartments;

    const activeDeptFilter = selectedDepartment !== "ALL" && departments.includes(selectedDepartment)
        ? selectedDepartment
        : "";

    const scopedTimetable = useMemo(() => {
        if (!activeDeptFilter) return timetable;
        return Object.fromEntries(
            Object.entries(timetable || {}).filter(([k]) => k.startsWith(`${activeDeptFilter}:`))
        );
    }, [timetable, activeDeptFilter]);

    const scopedFacultyTimetable = useMemo(
        () => (activeDeptFilter ? generateFacultyTimetable(scopedTimetable) : facultyTimetable),
        [activeDeptFilter, scopedTimetable, facultyTimetable]
    );

    const scopedLocationTimetable = useMemo(
        () => (activeDeptFilter ? generateLocationTimetable(scopedTimetable) : locationTimetable),
        [activeDeptFilter, scopedTimetable, locationTimetable]
    );

    const scopedWorkloadReport = useMemo(
        () => (activeDeptFilter ? generateFacultyWorkloadReport(scopedTimetable, []) : facultyWorkloadReport),
        [activeDeptFilter, scopedTimetable, facultyWorkloadReport]
    );

    const exportOptions = useMemo(() => ({
        conflictReport,
        facultyWorkloadReport: scopedWorkloadReport,
        resourceUtilizationReport,
        facultyTimetable: scopedFacultyTimetable,
        locationTimetable: scopedLocationTimetable,
        validationScore,
        isMultiDept,
        departmentOrder: activeDeptFilter ? [activeDeptFilter] : departmentOrder,
        departmentResults,
        facultyRegistryReport,
        branding,
    }), [
        conflictReport,
        scopedWorkloadReport,
        resourceUtilizationReport,
        scopedFacultyTimetable,
        scopedLocationTimetable,
        validationScore,
        isMultiDept,
        activeDeptFilter,
        departmentOrder,
        departmentResults,
        facultyRegistryReport,
        branding,
    ]);

    const availableSheets = useMemo(() => {
        if (!scopedTimetable || Object.keys(scopedTimetable).length === 0) return [];
        const wb = exportTimetable(scopedTimetable, report, { ...exportOptions, exportType: "full", previewOnly: true });
        return wb?.SheetNames || [];
    }, [scopedTimetable, report, exportOptions]);

    const [selectedSheets, setSelectedSheets] = useState([]);
    const validSelected = selectedSheets.filter((s) => availableSheets.includes(s));
    const activeSelectedSheets = validSelected.length > 0 ? validSelected : availableSheets;

    const triggerExport = (exportType, label, exportDepartment = "", format = "xlsx") => {
        const targetDept = exportDepartment || activeDeptFilter;
        const targetTimetable = exportDepartment
            ? Object.fromEntries(Object.entries(timetable || {}).filter(([k]) => k.startsWith(`${exportDepartment}:`)))
            : scopedTimetable;

        const wb = exportTimetable(targetTimetable, report, {
            ...exportOptions,
            exportType,
            exportDepartment: targetDept,
            exportFormat: format,
            selectedSheets: exportType === "selected" ? activeSelectedSheets : null,
            fileName: fileName.trim()
                ? (targetDept ? `${targetDept}_${fileName.trim()}` : fileName.trim())
                : "",
        });

        if (wb) {
            const scopeLabel = targetDept ? `${targetDept} · ` : "";
            notifySuccess(`Exported ${scopeLabel}${label} (${format.toUpperCase()})`, [
                `${wb.SheetNames.length} sheet(s) downloaded.`,
            ]);
        } else {
            notifyError("Export failed", ["No matching sheets found for the selected department or filter."]);
        }
    };

    const triggerBulkZip = () => {
        const res = exportBulkDistributionZip(scopedTimetable, {
            ...exportOptions,
            exportDepartment: activeDeptFilter,
            fileName: fileName.trim()
                ? (activeDeptFilter ? `${activeDeptFilter}_${fileName.trim()}` : fileName.trim())
                : "",
        });
        if (res) {
            notifySuccess(`Downloaded ${res.fileName}`, [
                `${res.fileCount} individual Division & Faculty Excel files packed in ZIP.`,
            ]);
        } else {
            notifyError("ZIP Export failed", ["No timetable data available for the selected scope."]);
        }
    };

    const divisionCount = Object.keys(scopedTimetable || {}).length;
    const conflictCount = conflictReport?.conflicts?.length || 0;
    const scoreVal = validationScore?.totalScore || validationScore?.overallScore || 95;

    const exportCards = [
        {
            type: "master",
            title: "Master Timetable",
            desc: "All divisions combined on a single master timetable sheet.",
            icon: Sparkles,
            badge: `${divisionCount} divisions`,
            color: "bg-indigo-50 text-indigo-700 border-indigo-200",
        },
        {
            type: "division",
            title: "Class / Division-Wise",
            desc: "Individual formatted timetable sheet for each class & division.",
            icon: Grid,
            badge: `${divisionCount} sheets`,
            color: "bg-blue-50 text-blue-700 border-blue-200",
        },
        {
            type: "batch",
            title: "Batch-Wise Timetables",
            desc: "Per-batch schedules (S1–S4, T1–T4, etc.) including practicals & tutorials.",
            icon: Layers,
            badge: "All batches",
            color: "bg-teal-50 text-teal-700 border-teal-200",
        },
        {
            type: "faculty",
            title: "Faculty-Wise Timetables",
            desc: "Weekly teaching matrix for every faculty member.",
            icon: Users,
            badge: `${Object.keys(scopedFacultyTimetable || {}).length} faculty`,
            color: "bg-purple-50 text-purple-700 border-purple-200",
        },
        {
            type: "location",
            title: "Location / Room-Wise",
            desc: "Room and lab occupancy grid across all classrooms & labs.",
            icon: MapPin,
            badge: `${Object.keys(scopedLocationTimetable || {}).length} rooms`,
            color: "bg-amber-50 text-amber-700 border-amber-200",
        },
        {
            type: "analytics",
            title: "Analytics & Audit Reports",
            desc: "Faculty workload, room utilization, conflict report & validation score.",
            icon: BarChart3,
            badge: "Reports",
            color: "bg-emerald-50 text-emerald-700 border-emerald-200",
        },
    ];

    return (
        <div className="space-y-5">
            {/* Top Summary & Master Export Bar */}
            <div className="rounded-[22px] bg-white border border-[#e1e9e6] p-5 sm:p-6 shadow-[0_12px_40px_-32px_rgba(20,57,51,0.3)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="px-3 py-1 rounded-full bg-[#eef2ff] text-[#3730a3] border border-[#c7d2fe]">
                            {divisionCount} Divisions
                        </span>
                        {departments.length > 0 && (
                            <span className="px-3 py-1 rounded-full bg-[#ebf4f2] text-[#0f766e] border border-[#b8ccc8]">
                                {departments.length} Department{departments.length !== 1 ? "s" : ""}
                            </span>
                        )}
                        <span className={`px-3 py-1 rounded-full border ${conflictCount === 0 ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
                            {conflictCount === 0 ? "0 Conflicts" : `${conflictCount} Conflicts`}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                            Score: {scoreVal}%
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {departments.length > 0 && (
                            <div className="relative flex items-center">
                                <Building2 className="w-3.5 h-3.5 absolute left-3 text-[#4338ca] pointer-events-none" />
                                <select
                                    aria-label="Select department to export"
                                    value={selectedDepartment}
                                    onChange={(e) => setSelectedDepartment(e.target.value)}
                                    className="h-9 pl-8 pr-8 rounded-xl border border-[#b8ccc8] bg-[#eef2ff] text-xs font-extrabold text-[#3730a3] appearance-none cursor-pointer focus:outline-none focus:border-[#4338ca]"
                                >
                                    <option value="ALL">All Departments ({departments.length})</option>
                                    {departments.map((dept) => (
                                        <option key={dept} value={dept}>
                                            {dept} Only
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 text-[#3730a3] pointer-events-none" />
                            </div>
                        )}
                        <input
                            type="text"
                            value={fileName}
                            onChange={(e) => setFileName(e.target.value)}
                            placeholder="Custom file name (optional)"
                            className="h-9 px-3 rounded-xl border border-[#b8ccc8] bg-[#f7f9f8] text-xs font-semibold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca] min-w-[200px]"
                        />
                        <ShimmerButton
                            onClick={() => triggerExport("full", "Complete Master Workbook", "", "xlsx")}
                            variant="success"
                            className="py-2 px-4 text-xs font-extrabold"
                        >
                            <Download className="w-4 h-4" />
                            <span>Export Complete Workbook (XLSX)</span>
                        </ShimmerButton>
                        <button
                            type="button"
                            onClick={() => triggerExport("full", "Complete Master Workbook", "", "pdf")}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#b8ccc8] bg-white hover:bg-[#ebf4f2] text-xs font-extrabold text-[#0f172a] transition-colors cursor-pointer"
                        >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Full PDF</span>
                        </button>
                        <button
                            type="button"
                            onClick={triggerBulkZip}
                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#4338ca] hover:bg-[#3730a3] text-white text-xs font-extrabold transition-colors shadow-xs cursor-pointer"
                            title="Download individual Excel files for every Division and Faculty in one ZIP"
                        >
                            <Package className="w-3.5 h-3.5" />
                            <span>Distribution ZIP</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* All Export Types Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {exportCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <div
                            key={card.type}
                            className="rounded-2xl bg-white border border-[#e1e9e6] p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#4338ca]/40 transition-colors"
                        >
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.color}`}>
                                        <Icon className="w-4 h-4" />
                                    </div>
                                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-extrabold">
                                        {card.badge}
                                    </span>
                                </div>
                                <div>
                                    <h3 className="text-sm font-extrabold text-[#0f172a]">{card.title}</h3>
                                    <p className="text-xs text-[#64748b] mt-1 leading-relaxed">{card.desc}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#edf1ef]">
                                <button
                                    type="button"
                                    onClick={() => triggerExport(card.type, card.title, "", "xlsx")}
                                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#4338ca] hover:bg-[#3730a3] text-white text-xs font-extrabold transition-colors cursor-pointer"
                                >
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                    <span>XLSX</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => triggerExport(card.type, card.title, "", "pdf")}
                                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#b8ccc8] bg-white hover:bg-[#ebf4f2] text-[#0f172a] text-xs font-extrabold transition-colors cursor-pointer"
                                >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>PDF</span>
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Department-Wise Export Section */}
            {departments.length > 0 && (
                <div className="rounded-2xl bg-white border border-[#e1e9e6] p-5 shadow-xs space-y-3">
                    <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#4338ca]" />
                        <h3 className="text-sm font-extrabold text-[#0f172a]">Department-Wise Exports</h3>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {departments.map((dept) => {
                            const deptDivCount = Object.keys(timetable || {}).filter((k) => k.startsWith(`${dept}:`)).length;
                            return (
                                <div
                                    key={dept}
                                    className="p-3.5 rounded-xl bg-[#f7f9f8] border border-[#e1e9e6] flex items-center justify-between gap-3"
                                >
                                    <div>
                                        <div className="text-xs font-extrabold text-[#0f172a]">{dept} Department</div>
                                        <div className="text-[11px] text-[#64748b] font-semibold">{deptDivCount} division(s)</div>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => triggerExport("department", `${dept} Department`, dept, "xlsx")}
                                            className="px-2.5 py-1.5 rounded-lg bg-[#0d9488] hover:bg-[#0f766e] text-white text-[11px] font-extrabold cursor-pointer"
                                        >
                                            XLSX
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => triggerExport("department", `${dept} Department`, dept, "pdf")}
                                            className="px-2.5 py-1.5 rounded-lg border border-[#b8ccc8] bg-white hover:bg-[#ebf4f2] text-[#0f172a] text-[11px] font-extrabold cursor-pointer"
                                        >
                                            PDF
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Institution Branding & Official Header/Signatures */}
            <div className="rounded-2xl bg-white border border-[#e1e9e6] p-5 shadow-xs space-y-3">
                <button
                    type="button"
                    onClick={() => setShowBranding((v) => !v)}
                    className="flex items-center justify-between w-full text-xs font-extrabold text-[#0f172a] cursor-pointer"
                >
                    <span className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#4338ca]" />
                        <span>Institution Branding &amp; Official Signatures (Optional)</span>
                    </span>
                    <span className="text-[#3730a3]">{showBranding ? "Hide" : "Configure"}</span>
                </button>
                {showBranding && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#edf1ef]">
                        {[
                            ["collegeName", "College / Institute Name", "e.g. MIT Academy of Engg"],
                            ["departmentHeader", "Department Header", "e.g. Dept. of CSE"],
                            ["academicYear", "Academic Year", "e.g. 2026-27"],
                            ["hodSign", "HOD / Coordinator", "e.g. Dr. A. B. Patil"],
                            ["principalSign", "Principal / Dean", "e.g. Dr. R. K. Verma"],
                        ].map(([field, label, placeholder]) => (
                            <label key={field} className="block space-y-1 text-[11px] font-bold text-[#64748b]">
                                <span>{label}</span>
                                <input
                                    type="text"
                                    value={branding[field]}
                                    onChange={(e) => setBranding((prev) => ({ ...prev, [field]: e.target.value }))}
                                    placeholder={placeholder}
                                    className="w-full h-9 px-2.5 rounded-lg border border-[#b8ccc8] bg-[#f7f9f8] text-xs font-semibold text-[#0f172a]"
                                />
                            </label>
                        ))}
                    </div>
                )}
            </div>

            {/* Custom Sheet Selection */}
            <div className="rounded-2xl bg-white border border-[#e1e9e6] p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => setShowCustomPicker((v) => !v)}
                        className="flex items-center gap-2 text-xs font-extrabold text-[#3730a3] hover:underline cursor-pointer"
                    >
                        <CheckSquare className="w-4 h-4" />
                        <span>{showCustomPicker ? "Hide Custom Sheet Picker" : `Custom Sheet Picker (${availableSheets.length} sheets available)`}</span>
                    </button>
                    {showCustomPicker && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedSheets(availableSheets)}
                                className="text-[11px] font-bold text-[#0d9488] hover:underline cursor-pointer"
                            >
                                Select All
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedSheets([])}
                                className="text-[11px] font-bold text-[#64748b] hover:underline cursor-pointer"
                            >
                                Clear
                            </button>
                        </div>
                    )}
                </div>

                {showCustomPicker && (
                    <div className="space-y-3 pt-2 border-t border-[#edf1ef]">
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-52 overflow-y-auto p-1">
                            {availableSheets.map((sheet) => {
                                const checked = activeSelectedSheets.includes(sheet);
                                return (
                                    <label
                                        key={sheet}
                                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#e1e9e6] bg-[#f7f9f8] text-xs font-semibold text-[#0f172a] cursor-pointer hover:border-[#4338ca]"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={(e) => {
                                                const base = activeSelectedSheets;
                                                setSelectedSheets(
                                                    e.target.checked
                                                        ? [...new Set([...base, sheet])]
                                                        : base.filter((s) => s !== sheet)
                                                );
                                            }}
                                            className="accent-[#4338ca]"
                                        />
                                        <span className="truncate">{sheet}</span>
                                    </label>
                                );
                            })}
                        </div>
                        <div className="flex items-center justify-end gap-2">
                            <button
                                type="button"
                                disabled={activeSelectedSheets.length === 0}
                                onClick={() => triggerExport("selected", "Selected Sheets", "", "xlsx")}
                                className="px-4 py-2 rounded-xl bg-[#4338ca] hover:bg-[#3730a3] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                            >
                                Export Selected ({activeSelectedSheets.length}) XLSX
                            </button>
                            <button
                                type="button"
                                disabled={activeSelectedSheets.length === 0}
                                onClick={() => triggerExport("selected", "Selected Sheets", "", "pdf")}
                                className="px-4 py-2 rounded-xl border border-[#b8ccc8] bg-white hover:bg-[#ebf4f2] disabled:opacity-50 text-[#0f172a] text-xs font-extrabold cursor-pointer"
                            >
                                Export Selected PDF
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
