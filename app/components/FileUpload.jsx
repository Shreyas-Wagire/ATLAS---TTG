"use client";

import React, { useState, useRef, useMemo, useEffect } from "react";
import * as XLSX from "xlsx";
import { motion, AnimatePresence } from "framer-motion";
import {
    Upload, Download, Sliders, PlayCircle, Grid, BarChart3, ChevronRight, ChevronLeft,
    Sparkles, CheckCircle2, FileSpreadsheet, Layers, ShieldCheck, Zap,
    BookOpen, Users, MapPin, Globe, Link2, UserCheck, GraduationCap, Building2, Loader2,
    AlertTriangle, School, ArrowRight
} from "lucide-react";

import { parseGlobalConstraints } from "../utils/parseGlobalConstraints";
import { parseResourcesSheet, buildResourcesFromLocation } from "../utils/parseResourcesSheet";
import { parseLoadSheet } from "../utils/parseLoadSheet";
import { buildYearWiseData } from "../utils/buildYearWiseData";
import { parseSyncConstraints, autoDetectSyncConstraints } from "../utils/parseSyncConstraints";
import { generateFacultyTimetable } from "../utils/generateFacultyTimetable";
import { generateLocationTimetable } from "../utils/generateLocationTimetable";
import { parseLocationSheet } from "../utils/parseLocationSheet";
import { generateResourceResolutionPreview } from "../utils/courseLabResolver";
import { parseMultiDeptWorkbook, isMultiDeptWorkbook } from "../utils/parseMultiDeptWorkbook";
import { parseManualTimetableWorkbook } from "../utils/parseManualTimetable";
import { validateWorkbook, getBlockingWorkbookIssues } from "../utils/validateWorkbook.js";
import { generateConflictReport } from "../utils/generateConflictReport.js";
import { generateFacultyWorkloadReport } from "../utils/generateFacultyWorkloadReport.js";
import { generateResourceUtilizationReport } from "../utils/generateResourceUtilizationReport.js";
import { computeValidationScore } from "../utils/computeValidationScore.js";
import { createScheduleDigest } from "../utils/scheduleDiff.js";

import HomePage from "./HomePage";
import YearWiseCourses from "./YearWiseCourses";
import GlobalConstraints from "./GlobalConstraints";
import ExternalCourses from "./ExternalCourses";
import SyncRuleBuilder from "./SyncRuleBuilder";
import FacultyConstraints from "./FacultyConstraints";
import TimetableGrid from "./TimetableGrid";
import GenerationReport from "./GenerationReport";
import FacultyTimetableGrid from "./FacultyTimetableGrid";
import LocationTimetableGrid from "./LocationTimetableGrid";
import BatchTimetableGrid from "./BatchTimetableGrid";
import ProxyFinder from "./ProxyFinder";
import ExportStation from "./ExportStation";
import { useAppFeedback } from "./AppFeedbackProvider";
import { useProductTour } from "./ProductTourProvider";
import { autoFixSheetRows, downloadOfficialTemplateWorkbook } from "../utils/workbookTemplate";

import ShimmerButton from "./ui/ShimmerButton";
import AnimatedTabs from "./ui/AnimatedTabs";
import AppHeader from "./ui/AppHeader";
import AppFooter from "./ui/AppFooter";
import SemesterDashboard from "./SemesterDashboard";
import ScheduleWorkbench from "./ScheduleWorkbench.jsx";
import { getAllSemesters, saveSemester } from "../utils/semesterStore";

function AtlasLoadingScreen({ onComplete, isBusy }) {
    const [progress, setProgress] = useState(0);
    const [wavePhase, setWavePhase] = useState(0);
    const titleClass = "whitespace-nowrap text-[clamp(4rem,22vw,20rem)] font-black leading-[0.84] tracking-[-0.055em]";
    const onCompleteRef = React.useRef(onComplete);
    React.useEffect(() => {
        onCompleteRef.current = onComplete;
    }, [onComplete]);
    const wavePoints = Array.from({ length: 6 }, (_, index) => {
        const x = index * 20;
        const baseline = 100 - progress;
        const y = progress === 0 ? 100 : Math.max(0, Math.min(100, baseline + Math.sin(wavePhase + index * 1.25) * 3.5));
        return `${x}% ${y}%`;
    }).join(", ");
    const waterClip = `polygon(${wavePoints}, 100% 100%, 0% 100%)`;

    React.useEffect(() => {
        const timer = window.setInterval(() => {
            setWavePhase((phase) => phase + 0.3);
            setProgress((current) => {
                const next = isBusy ? Math.min(current + 1, 92) : Math.min(current + 5, 100);
                if (next === 100) {
                    window.clearInterval(timer);
                    window.setTimeout(() => onCompleteRef.current(), 260);
                }
                return next;
            });
        }, 50);

        return () => window.clearInterval(timer);
    }, [isBusy]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, backgroundColor: progress === 100 ? "#071b19" : "#edf7f3" }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 0.28 }, backgroundColor: { duration: 0.26 } }}
            className="fixed inset-0 z-[100] flex flex-col justify-center overflow-hidden px-6 sm:px-12"
            role="status"
            aria-live="polite"
            aria-label={`ATLAS is reading your semester workbook, ${progress}% complete`}
        >
            <div className="mx-auto w-fit max-w-full">
                <motion.div animate={{ scale: progress === 100 ? 1.035 : 1 }} transition={{ duration: 0.26, ease: "easeInOut" }} className="relative">
                    <div className={`${titleClass} text-[#c5d8d2]`}>ATLAS</div>
                    <div aria-hidden="true" className={`absolute inset-0 ${titleClass} overflow-hidden text-[#005B91]`} style={{ clipPath: waterClip }}>ATLAS</div>
                </motion.div>
                <motion.div animate={{ opacity: progress === 100 ? 0 : 1 }} transition={{ duration: 0.2 }} className="mt-4 text-right">
                    <p className="text-sm font-bold text-[#17212B]">Preparing timetable</p>
                    <p className="mt-1 text-sm font-extrabold tabular-nums text-[#005B91]">{progress}%</p>
                </motion.div>
            </div>
        </motion.div>
    );
}

export default function FileUpload() {
    const { notifySuccess, notifyError, notifyInfo } = useAppFeedback();
    const { registerNavigator, registerCapabilities } = useProductTour();
    const [undoStack, setUndoStack] = useState([]);
    const [redoStack, setRedoStack] = useState([]);
    const [focusedPlacement, setFocusedPlacement] = useState(null);
    const [activeView, setActiveView] = useState("home"); // 'semesters' | 'home' | 'studio'
    const [activeSemester, setActiveSemester] = useState(null); // current semester object
    const [latestSemester, setLatestSemester] = useState(null);
    const [createSemesterRequested, setCreateSemesterRequested] = useState(false);
    const [sheets, setSheets] = useState({});
    const [selectedSheet, setSelectedSheet] = useState("");
    const [detectedSheets, setDetectedSheets] = useState({
        loadSheet: false,
        constraintsSheet: false,
        resourcesSheet: false,
        syncSheet: false,
    });

    const [subjects, setSubjects] = useState([]);
    const [yearWiseData, setYearWiseData] = useState({});
    const [syncRules, setSyncRules] = useState([]);

    const [resources, setResources] = useState({
        classrooms: [],
        labs: [],
        tutorialRooms: [],
    });

    const [globalConstraints, setGlobalConstraints] = useState([]);
    const [timetable, setTimetable] = useState(null);
    const [generationReport, setGenerationReport] = useState(null);
    const [conflictReport, setConflictReport] = useState(null);
    const [facultyWorkloadReport, setFacultyWorkloadReport] = useState(null);
    const [resourceUtilizationReport, setResourceUtilizationReport] = useState(null);
    const [facultyTimetable, setFacultyTimetable] = useState(null);
    const [locationTimetable, setLocationTimetable] = useState(null);
    const [validationScore, setValidationScore] = useState(null);
    const [optimizationReport, setOptimizationReport] = useState(null);
    const [facultyConstraints, setFacultyConstraints] = useState([]);
    // v5.5: Resource resolution preview (course → lab mapping table)
    const [resourceResolutionPreview, setResourceResolutionPreview] = useState([]);
    const [locationData, setLocationData] = useState(null);

    // v6.5: Multi-department college-wide state
    const [collegeData, setCollegeData] = useState(null);
    const [isMultiDept, setIsMultiDept] = useState(false);
    const [departmentOrder, setDepartmentOrder] = useState([]);
    const [departmentResults, setDepartmentResults] = useState({});
    const [generationProgress, setGenerationProgress] = useState("");
    const [generationPercent, setGenerationPercent] = useState(0);
    const [generationError, setGenerationError] = useState("");
    const [uploadValidation, setUploadValidation] = useState([]);
    const [scheduleVersions, setScheduleVersions] = useState([]);
    const [auditTrail, setAuditTrail] = useState([]);
    const [configuredDepartments, setConfiguredDepartments] = useState([]);
    const [reviewedDepartments, setReviewedDepartments] = useState([]);
    const [collegeResources, setCollegeResources] = useState(null);
    const [selectedDeptFilter, setSelectedDeptFilter] = useState("ALL");
    const [facultyRegistryReport, setFacultyRegistryReport] = useState(null);

    // Multi-Step Stage State
    const [activeStep, setActiveStep] = useState(1);
    const [configTab, setConfigTab] = useState("courses");
    const [studioTab, setStudioTab] = useState("division");
    const [isGenerating, setIsGenerating] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [isDraggingFile, setIsDraggingFile] = useState(false);
    const [uploadedFileName, setUploadedFileName] = useState("");

    const fileInputRef = useRef(null);
    const manualTimetableInputRef = useRef(null);
    const generationWorkerRef = useRef(null);
    const generationRejectRef = useRef(null);
    const generationCancelledRef = useRef(false);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setLatestSemester(getAllSemesters()[0] || null);
        }, 0);
        return () => window.clearTimeout(timer);
    }, []);

    const requestGeneration = (kind, payload) => new Promise((resolve, reject) => {
        const worker = new Worker(new URL("../workers/timetableGeneration.worker.js", import.meta.url), { type: "module" });
        generationWorkerRef.current = worker;
        generationRejectRef.current = reject;
        worker.onmessage = (event) => {
            const message = event.data || {};
            if (message.type === "progress") {
                setGenerationProgress(message.message || "Generating timetable…");
                setGenerationPercent(message.percent || 0);
            } else if (message.type === "complete") {
                worker.terminate();
                generationWorkerRef.current = null;
                generationRejectRef.current = null;
                resolve(message.result);
            } else if (message.type === "error") {
                worker.terminate();
                generationWorkerRef.current = null;
                generationRejectRef.current = null;
                reject(new Error(message.message || "Generation failed."));
            }
        };
        worker.onerror = (error) => {
            worker.terminate();
            generationWorkerRef.current = null;
            generationRejectRef.current = null;
            reject(error);
        };
        worker.postMessage({ id: `${Date.now()}`, kind, payload });
    });

    const cancelGeneration = () => {
        generationWorkerRef.current?.terminate();
        generationWorkerRef.current = null;
        const cancelError = new Error("Generation cancelled.");
        cancelError.name = "GenerationCancelled";
        generationRejectRef.current?.(cancelError);
        generationRejectRef.current = null;
        setIsGenerating(false);
        setGenerationProgress("Generation cancelled. Your workspace is saved.");
        generationCancelledRef.current = true;
        setGenerationPercent(0);
    };

    const makeVersionSnapshot = (currentTimetable, currentReport, currentConflicts, currentScore) => ({
        id: `version_${Date.now()}`,
        createdAt: new Date().toISOString(),
        digest: createScheduleDigest(currentTimetable),
        validationScore: currentScore?.totalScore ?? currentScore?.overallScore ?? null,
        conflictCount: currentConflicts?.conflicts?.length || 0,
        unallocatedCount: currentReport?.unallocatedSessions || 0,
    });

    const recordAuditEvent = (event) => {
        const entry = { id: `audit_${Date.now()}`, createdAt: new Date().toISOString(), ...event };
        const next = [...auditTrail, entry].slice(-30);
        setAuditTrail(next);
        if (activeSemester?.id) saveSemester(activeSemester.id, { auditTrail: next });
        return next;
    };

    const handleReset = () => {
        generationWorkerRef.current?.terminate();
        generationWorkerRef.current = null;
        generationRejectRef.current?.(new Error("Generation cancelled."));
        generationRejectRef.current = null;
        setSheets({});
        setSelectedSheet("");
        setDetectedSheets({
            loadSheet: false,
            constraintsSheet: false,
            resourcesSheet: false,
            syncSheet: false,
        });
        setSubjects([]);
        setYearWiseData({});
        setSyncRules([]);
        setResources({ classrooms: [], labs: [], tutorialRooms: [] });
        setGlobalConstraints([]);
        setTimetable(null);
        setGenerationReport(null);
        setConflictReport(null);
        setFacultyWorkloadReport(null);
        setResourceUtilizationReport(null);
        setFacultyTimetable(null);
        setLocationTimetable(null);
        setValidationScore(null);
        setOptimizationReport(null);
        setFacultyConstraints([]);
        setResourceResolutionPreview([]);
        setLocationData(null);
        setUploadedFileName("");
        setIsDraggingFile(false);
        // v6.5: Reset multi-dept state
        setCollegeData(null);
        setIsMultiDept(false);
        setDepartmentOrder([]);
        setDepartmentResults({});
        setConfiguredDepartments([]);
        setReviewedDepartments([]);
        setGenerationProgress("");
        setGenerationPercent(0);
        setGenerationError("");
        setUploadValidation([]);
        setScheduleVersions([]);
        setAuditTrail([]);
        setCollegeResources(null);
        setSelectedDeptFilter("ALL");
        setFacultyRegistryReport(null);
        setActiveStep(1);
    };

    // -----------------------------------------------
    // SEMESTER MANAGEMENT HANDLERS
    // -----------------------------------------------
    const handleEnterSemester = (semester) => {
        setActiveSemester(semester);
        // If semester has existing timetable, restore it
        if (semester.timetable) {
            setTimetable(semester.timetable);
            setGenerationReport(semester.report || null);
            setConflictReport(semester.conflictReport || null);
            setFacultyWorkloadReport(semester.facultyWorkloadReport || null);
            setResourceUtilizationReport(semester.resourceUtilizationReport || null);
            setFacultyTimetable(
                semester.facultyTimetable || (semester.timetable ? generateFacultyTimetable(semester.timetable) : null)
            );
            setLocationTimetable(
                semester.locationTimetable || (semester.timetable ? generateLocationTimetable(semester.timetable) : null)
            );
            setValidationScore(semester.validationScore || null);
            setOptimizationReport(semester.optimizationReport || null);
            setYearWiseData(semester.yearWiseData || {});
            setSubjects(semester.subjects || Object.values(semester.yearWiseData || {}).flat());
            setCollegeData(semester.collegeData || null);
            setIsMultiDept(Boolean(semester.isMultiDept || semester.collegeData));
            setDepartmentOrder(semester.departmentOrder || semester.collegeData?.departmentOrder || []);
            setDepartmentResults(semester.departmentResults || {});
            setScheduleVersions(semester.scheduleVersions || []);
            setAuditTrail(semester.auditTrail || []);
            setConfiguredDepartments(semester.configuredDepartments || []);
            setReviewedDepartments(semester.reviewedDepartments || []);
            setUploadValidation(semester.uploadValidation || []);
            setGlobalConstraints(semester.globalConstraints || []);
            setSyncRules(semester.syncRules || []);
            setResources(semester.resources || { classrooms: [], labs: [], tutorialRooms: [] });
            setFacultyConstraints(semester.facultyConstraints || []);
            setActiveStep(semester.timetable ? 4 : 1);
        } else {
            handleReset();
            setActiveSemester(semester);
            setYearWiseData(semester.yearWiseData || {});
            setSubjects(semester.subjects || Object.values(semester.yearWiseData || {}).flat());
            setCollegeData(semester.collegeData || null);
            setIsMultiDept(Boolean(semester.isMultiDept || semester.collegeData));
            setDepartmentOrder(semester.departmentOrder || semester.collegeData?.departmentOrder || []);
            setDepartmentResults(semester.departmentResults || {});
            setScheduleVersions(semester.scheduleVersions || []);
            setAuditTrail(semester.auditTrail || []);
            setConfiguredDepartments(semester.configuredDepartments || []);
            setReviewedDepartments(semester.reviewedDepartments || []);
            setUploadValidation(semester.uploadValidation || []);
            setGlobalConstraints(semester.globalConstraints || []);
            setSyncRules(semester.syncRules || []);
            setResources(semester.resources || { classrooms: [], labs: [], tutorialRooms: [] });
            setFacultyConstraints(semester.facultyConstraints || []);
        }
        setActiveView("studio");
    };

    const handleExitToSemesters = () => {
        handleReset();
        setActiveSemester(null);
        setActiveView("semesters");
    };

    const runTimetableGeneration = async (
        targetGroupedData = yearWiseData,
        targetGlobalConstraints = globalConstraints,
        targetSyncRules = syncRules,
        targetResources = resources,
        targetSubjects = subjects,
        returnToDepartmentChooser = false
    ) => {
        if (!targetGroupedData || Object.keys(targetGroupedData).length === 0) return;

        setIsGenerating(true);
        setGenerationError("");
        generationCancelledRef.current = false;
        setGenerationPercent(1);
        setGenerationProgress("Starting timetable engine…");
        try {
            const result = await requestGeneration("single", {
                groupedData: targetGroupedData,
                globalConstraints: targetGlobalConstraints,
                syncRules: targetSyncRules,
                resources: targetResources,
                subjects: targetSubjects,
                facultyConstraints,
            });
            const nextVersions = timetable
                ? [...scheduleVersions, makeVersionSnapshot(timetable, generationReport, conflictReport, validationScore)].slice(-3)
                : scheduleVersions;
            setGenerationReport(result.report);
            setTimetable(result.timetable);
            setConflictReport(result.conflictReport || null);
            setFacultyWorkloadReport(result.facultyWorkloadReport || null);
            setResourceUtilizationReport(result.resourceUtilizationReport || null);
            setFacultyTimetable(result.facultyTimetable || null);
            setLocationTimetable(result.locationTimetable || null);
            setValidationScore(result.validationScore || null);
            setOptimizationReport(result.optimizationReport || null);
            // v5.5: Store resource resolution preview for display
            if (result.resourceResolutionPreview) {
                setResourceResolutionPreview(result.resourceResolutionPreview);
            }
            setScheduleVersions(nextVersions);
            recordAuditEvent({
                type: "generation",
                title: "Timetable generated and validated",
                detail: `${result.conflictReport?.conflicts?.length || 0} conflicts · ${result.report?.unallocatedSessions || 0} unallocated sessions · score ${result.validationScore?.totalScore ?? result.validationScore?.overallScore ?? "—"}.`,
            });

            // Auto-save to active semester workspace (compacted payload)
            if (activeSemester?.id) {
                saveSemester(activeSemester.id, {
                    timetable: result.timetable,
                    report: result.report,
                    conflictReport: result.conflictReport || null,
                    facultyWorkloadReport: result.facultyWorkloadReport || null,
                    resourceUtilizationReport: result.resourceUtilizationReport || null,
                    validationScore: result.validationScore || null,
                    optimizationReport: result.optimizationReport || null,
                    yearWiseData: targetGroupedData,
                    subjects: targetSubjects,
                    globalConstraints: targetGlobalConstraints,
                    syncRules: targetSyncRules,
                    resources: targetResources,
                    facultyConstraints,
                    scheduleVersions: nextVersions,
                    configuredDepartments,
                });
            }
            notifySuccess("Timetable generated successfully!", [
                `${result.report?.allocatedSessions || 0} sessions allocated · ${result.conflictReport?.conflicts?.length || 0} conflict(s)`,
            ], { sound: "generation" });
            setActiveStep(returnToDepartmentChooser ? 1 : 4);
            setActiveView("studio");
        } catch (error) {
            if (error?.name !== "GenerationCancelled") {
                const msg = error?.message || "Generation failed. Check the workbook and try again.";
                setGenerationError(msg);
                notifyError("Generation failed", [msg]);
            }
        } finally {
            setIsGenerating(false);
            generationWorkerRef.current = null;
            setGenerationProgress(generationCancelledRef.current ? "Generation cancelled. Your workspace is saved." : "");
            generationCancelledRef.current = false;
        }
    };

    // v6.5: College-wide multi-department generation
    const runCollegeTimetableGeneration = async (targetCollegeData = collegeData, returnToDepartmentChooser = false) => {
        if (!targetCollegeData || !targetCollegeData.departments) return;
        if (Object.keys(targetCollegeData.departments).length === 0) return;

        setIsGenerating(true);
        setGenerationError("");
        generationCancelledRef.current = false;
        setGenerationPercent(1);
        setGenerationProgress("Starting college-wide generation…");
        try {
                const result = await requestGeneration("college", { collegeData: targetCollegeData, facultyConstraints });
                const nextVersions = timetable
                    ? [...scheduleVersions, makeVersionSnapshot(timetable, generationReport, conflictReport, validationScore)].slice(-3)
                    : scheduleVersions;
                setGenerationReport(result.report);
                setTimetable(result.timetable);
                setConflictReport(result.conflictReport || null);
                setFacultyWorkloadReport(result.facultyWorkloadReport || null);
                setResourceUtilizationReport(result.resourceUtilizationReport || null);
                setFacultyTimetable(result.facultyTimetable || null);
                setLocationTimetable(result.locationTimetable || null);
                setValidationScore(result.validationScore || null);
                setOptimizationReport(result.optimizationReport || null);
                setDepartmentResults(result.departmentResults || {});
                setScheduleVersions(nextVersions);
                recordAuditEvent({
                    type: "generation",
                    title: "College timetable generated and validated",
                    detail: `${result.departmentOrder?.length || 0} departments · ${result.conflictReport?.conflicts?.length || 0} conflicts · ${result.report?.unallocatedSessions || 0} unallocated sessions · score ${result.validationScore?.totalScore ?? result.validationScore?.overallScore ?? "—"}.`,
                });
                setCollegeResources(result.collegeResources || null);
                setFacultyRegistryReport(result.facultyRegistryReport || null);
                if (result.departmentOrder) setDepartmentOrder(result.departmentOrder);

                // Auto-save to active semester
                if (activeSemester?.id) {
                    saveSemester(activeSemester.id, {
                        timetable: result.timetable,
                        report: result.report,
                        conflictReport: result.conflictReport || null,
                        facultyWorkloadReport: result.facultyWorkloadReport || null,
                        resourceUtilizationReport: result.resourceUtilizationReport || null,
                        validationScore: result.validationScore || null,
                        optimizationReport: result.optimizationReport || null,
                        facultyConstraints,
                        scheduleVersions: nextVersions,
                        collegeData: targetCollegeData,
                        isMultiDept: true,
                        departmentOrder: result.departmentOrder || departmentOrder,
                        departmentResults: result.departmentResults || {},
                        subjects,
                        yearWiseData,
                        globalConstraints,
                        configuredDepartments,
                    });
                }
                notifySuccess("College timetable generated successfully!", [
                    `${result.departmentOrder?.length || 0} department(s) · ${result.conflictReport?.conflicts?.length || 0} conflict(s)`,
                ], { sound: "generation" });
                setActiveStep(returnToDepartmentChooser ? 1 : 4);
                setActiveView("studio");
        } catch (error) {
            if (error?.name !== "GenerationCancelled") {
                const msg = error?.message || "College generation failed. Review the workbook diagnostics and try again.";
                setGenerationError(msg);
                notifyError("College generation failed", [msg]);
            }
        } finally {
            setIsGenerating(false);
            generationWorkerRef.current = null;
            setGenerationProgress(generationCancelledRef.current ? "Generation cancelled. Your workspace is saved." : "");
            generationCancelledRef.current = false;
        }
    };

    const handleFile = (e) => {
        const file = e.target.files?.[0] || e.dataTransfer?.files?.[0];
        if (!file) return;
        setIsImporting(true);
        setUploadValidation([]);
        setGenerationError("");
        setConfiguredDepartments([]);
        setDepartmentResults({});
        setTimetable(null);
        setGenerationReport(null);
        setConflictReport(null);
        setScheduleVersions([]);
        setYearWiseData({});
        setSubjects([]);
        setGlobalConstraints([]);
        setSyncRules([]);
        setResources({ classrooms: [], labs: [], tutorialRooms: [] });
        setFacultyConstraints([]);
        setFacultyWorkloadReport(null);
        setResourceUtilizationReport(null);
        setFacultyTimetable(null);
        setLocationTimetable(null);
        setCollegeData(null);
        setIsMultiDept(false);
        setDepartmentOrder([]);

        // Security Shield: Enforce 10MB maximum file size limit (DoS / Memory Exhaustion Protection)
        const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
        if (file.size > MAX_FILE_SIZE_BYTES) {
            setUploadedFileName(file.name);
            setUploadValidation([{ level: "error", title: "File exceeds the 10 MB limit", detail: "Choose a smaller workbook and upload it again." }]);
            setIsImporting(false);
            if (e.target?.value) e.target.value = "";
            return;
        }
        setUploadedFileName(file.name);

        const reader = new FileReader();

        reader.onload = (event) => {
          try {
            const workbook = XLSX.read(event.target.result, { type: "binary" });
            const allSheets = {};
            const normalizedSheetNames = workbook.SheetNames.map((name) => String(name).trim().toUpperCase());

            let totalAutoFixes = 0;
            workbook.SheetNames.forEach((originalName, index) => {
                const sheetName = normalizedSheetNames[index];
                if (Object.hasOwn(allSheets, sheetName)) {
                    throw new Error(`Multiple worksheet names normalize to "${sheetName}". Rename the duplicate sheets and upload again.`);
                }
                const worksheet = workbook.Sheets[originalName];
                const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" })
                    .map((row) => row.map((cell) => typeof cell === "string" ? cell.toUpperCase() : cell));
                const { fixedRows, fixCount } = autoFixSheetRows(rawRows);
                totalAutoFixes += fixCount;
                allSheets[sheetName] = fixedRows.filter((row) => row.some((cell) => cell !== ""));
            });
            if (totalAutoFixes > 0) {
                notifyInfo(`Auto-fixed ${totalAutoFixes} formatting cell(s) in workbook`, [
                    "Trimmed stray whitespace and normalized time range dashes.",
                ]);
            }

            setSheets(allSheets);
            setSelectedSheet(normalizedSheetNames[0]);

            // ── v6.5: Detect multi-department workbook ──────────────────────
            const multiDeptDetected = isMultiDeptWorkbook(normalizedSheetNames);
            setIsMultiDept(multiDeptDetected);

            if (multiDeptDetected) {
                // ── MULTI-DEPARTMENT PATH ────────────────────────────────────
                console.log("ATLAS v6.5: Multi-department workbook detected.", normalizedSheetNames);
                const parsedCollege = parseMultiDeptWorkbook(allSheets, normalizedSheetNames);
                setCollegeData(parsedCollege);
                setDepartmentOrder(parsedCollege.departmentOrder);
                setGlobalConstraints(parsedCollege.globalConstraints || []);
                const initialSyncRules = parsedCollege.departmentOrder.flatMap(
                    (d) => parsedCollege.departments[d]?.syncRules || []
                );
                setSyncRules(initialSyncRules);

                // Aggregate subjects and yearWiseData for display purposes
                setSubjects(parsedCollege.allSubjects);
                const aggregatedYWD = {};
                Object.values(parsedCollege.departments).forEach((dept) => {
                    Object.entries(dept.yearWiseData || {}).forEach(([year, courses]) => {
                        if (!aggregatedYWD[year]) aggregatedYWD[year] = [];
                        aggregatedYWD[year].push(...courses);
                    });
                });
                setYearWiseData(aggregatedYWD);

                // Sheet detection
                setDetectedSheets({
                    loadSheet: parsedCollege.departmentOrder.some(
                        (d) => (parsedCollege.departments[d]?.subjects?.length || 0) > 0
                    ),
                    constraintsSheet: (parsedCollege.globalConstraints || []).length > 0 ||
                        parsedCollege.departmentOrder.some(
                            (d) => (parsedCollege.departments[d]?.fixedConstraints?.length || 0) > 0
                        ),
                    resourcesSheet: parsedCollege.departmentOrder.some(
                        (d) => (parsedCollege.departments[d]?.resources?.labs?.length || 0) > 0
                    ),
                    syncSheet: initialSyncRules.length > 0,
                });
                const validation = validateWorkbook({
                    fileName: file.name,
                    fileSize: file.size,
                    sheetNames: normalizedSheetNames,
                    sheets: allSheets,
                    isMultiDepartment: true,
                    collegeData: parsedCollege,
                    subjects: parsedCollege.allSubjects,
                });
                setUploadValidation(validation);
                setDepartmentResults({});
                setScheduleVersions([]);
                if (activeSemester?.id) saveSemester(activeSemester.id, {
                    timetable: null,
                    report: null,
                    conflictReport: null,
                    facultyWorkloadReport: null,
                    resourceUtilizationReport: null,
                    validationScore: null,
                    optimizationReport: null,
                    collegeData: parsedCollege,
                    isMultiDept: true,
                    departmentOrder: parsedCollege.departmentOrder,
                    departmentResults: {},
                    subjects: parsedCollege.allSubjects,
                    yearWiseData: aggregatedYWD,
                    globalConstraints: parsedCollege.globalConstraints || [],
                    uploadValidation: validation,
                    uploadedFileName: file.name,
                });
                recordAuditEvent({ type: "import", title: "Workbook imported", detail: `${file.name} · ${parsedCollege.allSubjects.length} courses · ${parsedCollege.departmentOrder.length} departments · ${validation.filter((item) => item.level === "error").length} blocking issues.` });
                setActiveStep(1);
                setActiveView("studio");
            } else {
                // ── LEGACY SINGLE-DEPARTMENT PATH ────────────────────────────
                // Resolve sheets by standard name or position
                const loadSheetKey = normalizedSheetNames.find((n) => /^load|^sheet1/i.test(n)) || normalizedSheetNames[0];
                const fixSheetKey = normalizedSheetNames.find((n) => /^fix|^global/i.test(n)) || normalizedSheetNames[1];
                const locationSheetKey = normalizedSheetNames.find((n) => /^location|^resource|^sheet2/i.test(n)) || normalizedSheetNames[2];

                const loadSheet = allSheets[loadSheetKey] || allSheets[normalizedSheetNames[0]] || [];
                const globalConstraintSheet = allSheets[fixSheetKey] || allSheets[normalizedSheetNames[1]] || [];
                const locationSheet = allSheets[locationSheetKey] || allSheets[normalizedSheetNames[2]] || [];

                // Sheet Detection Checklist
                setDetectedSheets({
                    loadSheet: Boolean(loadSheet && loadSheet.length > 0),
                    constraintsSheet: Boolean(globalConstraintSheet && globalConstraintSheet.length > 0),
                    resourcesSheet: Boolean(locationSheet && locationSheet.length > 0),
                    syncSheet: Boolean(allSheets["SYNC_CONSTRAINTS"] || allSheets[normalizedSheetNames[3]]),
                });

                // v5.5: Parse Location sheet for course-aware lab mapping
                const parsedLocationData = parseLocationSheet(locationSheet);
                setLocationData(parsedLocationData);

                const legacyResources = parseResourcesSheet(locationSheet);
                const parsedResources = buildResourcesFromLocation(legacyResources, parsedLocationData);
                setResources(parsedResources);

                const parsedSubjects = parseLoadSheet(loadSheet);
                const groupedData = buildYearWiseData(parsedSubjects);

                setSubjects(parsedSubjects);
                setYearWiseData(groupedData);

                const parsedConstraints = parseGlobalConstraints(globalConstraintSheet);
                setGlobalConstraints(parsedConstraints);

                const syncSheet = allSheets["SYNC_CONSTRAINTS"] || allSheets[normalizedSheetNames[3]] || [];
                const parsedSyncConstraints = parseSyncConstraints(syncSheet);
                const autoDetectedSync = autoDetectSyncConstraints(parsedSubjects);
                const activeRules = [...parsedSyncConstraints, ...autoDetectedSync];
                setSyncRules(activeRules);

                const validation = validateWorkbook({
                    fileName: file.name,
                    fileSize: file.size,
                    sheetNames: normalizedSheetNames,
                    sheets: allSheets,
                    isMultiDepartment: false,
                    subjects: parsedSubjects,
                });
                setUploadValidation(validation);
                setDepartmentResults({});
                setScheduleVersions([]);
                if (activeSemester?.id) saveSemester(activeSemester.id, {
                    timetable: null,
                    report: null,
                    conflictReport: null,
                    facultyWorkloadReport: null,
                    resourceUtilizationReport: null,
                    validationScore: null,
                    optimizationReport: null,
                    collegeData: null,
                    isMultiDept: false,
                    departmentOrder: [],
                    departmentResults: {},
                    subjects: parsedSubjects,
                    yearWiseData: groupedData,
                    globalConstraints: parsedConstraints,
                    syncRules: activeRules,
                    resources: parsedResources,
                    uploadValidation: validation,
                    uploadedFileName: file.name,
                });
                recordAuditEvent({ type: "import", title: "Workbook imported", detail: `${file.name} · ${parsedSubjects.length} courses · ${validation.filter((item) => item.level === "error").length} blocking issues.` });
                setActiveStep(1);
                setActiveView("studio");
            }
          } catch (error) {
            console.error("Workbook import failed:", error);
            const issues = [{ level: "error", title: "Workbook could not be processed", detail: error?.message || "Check the file and upload it again." }];
            setUploadValidation(issues);
            recordAuditEvent({ type: "validation", title: "Workbook validation failed", detail: issues[0].detail });
          } finally {
            setIsImporting(false);
            if (e.target?.value) e.target.value = "";
          }
        };

        reader.onerror = () => {
            setUploadValidation([{ level: "error", title: "Workbook could not be read", detail: "The browser could not read this file. Try saving it as a new .xlsx workbook and upload again." }]);
            setIsImporting(false);
        };

        reader.readAsBinaryString(file);
    };

    const hasData = Object.keys(yearWiseData).length > 0;
    const hasTimetable = timetable !== null;
    const hasReport = generationReport !== null;

    const maxUnlockedStep = hasReport ? 6 : hasTimetable ? 5 : hasData ? 3 : 1;

    useEffect(() => {
        registerNavigator(({ view, step, configTab: nextConfigTab, studioTab: nextStudioTab }) => {
            if (view) setActiveView(view);
            if (typeof step === "number") setActiveStep(step);
            if (nextConfigTab) setConfigTab(nextConfigTab);
            if (nextStudioTab) setStudioTab(nextStudioTab);
        });
    }, [registerNavigator]);

    useEffect(() => {
        registerCapabilities({ hasData, hasTimetable, activeView });
    }, [registerCapabilities, hasData, hasTimetable, activeView]);

    // Metric Statistics
    const totalSessionsCount = subjects.reduce((sum, subject) => sum + (Number(subject.L ?? subject.lectures ?? subject.lectureCount) || 0) + (Number(subject.T ?? subject.tutorials ?? subject.tutorialCount) || 0) + (Number(subject.P ?? subject.practicals ?? subject.practicalCount) || 0), 0);
    const allocatedSessionsCount = hasReport ? (generationReport?.allocatedSessions || 0) : 0;
    const remainingBacklogCount = hasReport ? (generationReport?.unallocatedSessions || 0) : totalSessionsCount;
    const facultyCount = new Set(subjects.flatMap((subject) => [
        ...Object.values(subject.divisions || {}),
        ...Object.values(subject.batches || {}),
    ]).filter(Boolean)).size;
    const roomCount = isMultiDept
        ? new Set(Object.values(collegeData?.departments || {}).flatMap((department) => [
            ...(department.resources?.classrooms || []),
            ...(department.resources?.labs || []),
            ...(department.resources?.tutorialRooms || []),
        ]).map((resource) => String(resource?.name || resource || "").trim()).filter(Boolean)).size
        : (resources.classrooms?.length || 0) + (resources.labs?.length || 0) + (resources.tutorialRooms?.length || 0);

    const workspaceDepartments = isMultiDept
        ? departmentOrder
        : hasData
            ? [activeSemester?.department || "Department"]
            : [];
    const activeDepartment = workspaceDepartments.includes(selectedDeptFilter)
        ? selectedDeptFilter
        : workspaceDepartments[0] || "";
    const activeDepartmentData = isMultiDept && activeDepartment
        ? collegeData?.departments?.[activeDepartment]
        : null;
    const activeDepartmentYearWiseData = activeDepartmentData?.yearWiseData || yearWiseData;
    const activeDepartmentSubjects = activeDepartmentData?.subjects || subjects;
    const activeDepartmentFixedConstraints = activeDepartmentData?.fixedConstraints || [];
    const activeDepartmentSyncRules = isMultiDept && activeDepartmentData
        ? (activeDepartmentData.syncRules || [])
        : syncRules;
    const activeDepartmentExternalCount = Object.values(activeDepartmentYearWiseData || {})
        .flat()
        .filter((c) => c?.isExternal).length;
    const activeDepartmentFacultyList = useMemo(() => {
        const set = new Set();
        (activeDepartmentSubjects || []).forEach((s) => {
            Object.values(s.divisions || {}).forEach((f) => { if (f) set.add(String(f).trim()); });
            Object.values(s.batches || {}).forEach((f) => { if (f) set.add(String(f).trim()); });
        });
        return [...set].sort();
    }, [activeDepartmentSubjects]);

    const handleUpdateGlobalConstraints = (nextGlobal) => {
        setGlobalConstraints(nextGlobal);
        if (isMultiDept && collegeData) {
            setCollegeData((prev) => prev ? { ...prev, globalConstraints: nextGlobal } : prev);
        }
    };

    const handleUpdateDepartmentFixedConstraints = (nextFixed) => {
        if (!isMultiDept || !activeDepartment) return;
        setCollegeData((prev) => {
            if (!prev?.departments?.[activeDepartment]) return prev;
            return {
                ...prev,
                departments: {
                    ...prev.departments,
                    [activeDepartment]: {
                        ...prev.departments[activeDepartment],
                        fixedConstraints: nextFixed,
                    },
                },
            };
        });
    };

    const handleUpdateSyncRules = (nextRules) => {
        if (isMultiDept && activeDepartment && collegeData?.departments?.[activeDepartment]) {
            setCollegeData((prev) => {
                if (!prev?.departments?.[activeDepartment]) return prev;
                const nextDepartments = {
                    ...prev.departments,
                    [activeDepartment]: {
                        ...prev.departments[activeDepartment],
                        syncRules: nextRules,
                    },
                };
                setSyncRules(Object.values(nextDepartments).flatMap((d) => d.syncRules || []));
                return { ...prev, departments: nextDepartments };
            });
        } else {
            setSyncRules(nextRules);
        }
    };

    const handleUpdateExternalYearWiseData = (nextDeptYWD) => {
        const nextDeptSubjects = Object.values(nextDeptYWD || {}).flat();
        if (isMultiDept && activeDepartment && collegeData?.departments?.[activeDepartment]) {
            const nextDepartments = {
                ...collegeData.departments,
                [activeDepartment]: {
                    ...collegeData.departments[activeDepartment],
                    yearWiseData: nextDeptYWD,
                    subjects: nextDeptSubjects,
                },
            };
            const nextAllSubjects = Object.values(nextDepartments).flatMap((d) => d.subjects || []);
            const nextAggregatedYWD = {};
            Object.values(nextDepartments).forEach((dept) => {
                Object.entries(dept.yearWiseData || {}).forEach(([yr, courses]) => {
                    if (!nextAggregatedYWD[yr]) nextAggregatedYWD[yr] = [];
                    nextAggregatedYWD[yr].push(...courses);
                });
            });
            setCollegeData({ ...collegeData, departments: nextDepartments, allSubjects: nextAllSubjects });
            setSubjects(nextAllSubjects);
            setYearWiseData(nextAggregatedYWD);
        } else {
            setYearWiseData(nextDeptYWD);
            setSubjects(nextDeptSubjects);
        }
    };

    const stats = {
        totalCourses: activeDepartmentSubjects.length,
        facultyCount,
        roomCount,
        syncRuleCount: activeDepartmentSyncRules.length,
    };

    const configSubTabs = [
        { id: "courses", label: "Course Load", icon: <BookOpen className="w-3.5 h-3.5" />, badge: stats.totalCourses },
        { id: "constraints", label: "Global Constraints", icon: <Zap className="w-3.5 h-3.5" />, badge: globalConstraints.length + activeDepartmentFixedConstraints.length },
        { id: "external", label: "External Courses", icon: <Globe className="w-3.5 h-3.5" />, badge: activeDepartmentExternalCount || undefined },
        { id: "sync", label: "Sync Rules", icon: <Link2 className="w-3.5 h-3.5" />, badge: stats.syncRuleCount },
        { id: "faculty_avail", label: "Faculty Availability", icon: <UserCheck className="w-3.5 h-3.5" />, badge: facultyConstraints.length },
    ];
    const studioDepartment = isMultiDept
        ? (selectedDeptFilter === "ALL" ? activeDepartment : selectedDeptFilter)
        : "";
    const studioTimetable = useMemo(() => {
        if (!isMultiDept || !studioDepartment) return timetable;
        return Object.fromEntries(
            Object.entries(timetable || {}).filter(([key]) => key.startsWith(`${studioDepartment}:`))
        );
    }, [isMultiDept, studioDepartment, timetable]);
    const studioFacultyTimetable = useMemo(
        () => isMultiDept && studioDepartment ? generateFacultyTimetable(studioTimetable) : facultyTimetable,
        [facultyTimetable, isMultiDept, studioDepartment, studioTimetable]
    );
    const studioLocationTimetable = useMemo(
        () => isMultiDept && studioDepartment ? generateLocationTimetable(studioTimetable) : locationTimetable,
        [isMultiDept, locationTimetable, studioDepartment, studioTimetable]
    );

    const blockingUploadIssues = useMemo(() => getBlockingWorkbookIssues(uploadValidation), [uploadValidation]);
    const missingFacultyCourses = subjects.filter((subject) => !Object.values(subject.divisions || {}).some(Boolean)).length;
    const coordinationItems = useMemo(() => {
        if (!isMultiDept || !collegeData?.departments) return [];
        const facultyDepartments = new Map();
        Object.entries(collegeData.departments).forEach(([department, data]) => {
            (data?.subjects || []).forEach((subject) => {
                Object.values(subject.divisions || {}).filter(Boolean).forEach((faculty) => {
                    const normalized = String(faculty).trim().toUpperCase();
                    if (!normalized || normalized === "TBD") return;
                    if (!facultyDepartments.has(normalized)) facultyDepartments.set(normalized, new Set());
                    facultyDepartments.get(normalized).add(department);
                });
            });
        });
        return [...facultyDepartments.entries()]
            .filter(([, departments]) => departments.size > 1)
            .map(([faculty, departments]) => ({
                title: `Shared faculty ${faculty}`,
                detail: `Assigned in ${[...departments].join(" and ")}; review cross-department time clashes after generation.`,
            }));
    }, [collegeData, isMultiDept]);

    const mergeDepartmentSchedule = (departmentTimetable) => isMultiDept
        ? {
            ...Object.fromEntries(Object.entries(timetable || {}).filter(([key]) => !key.startsWith(`${studioDepartment}:`))),
            ...departmentTimetable,
        }
        : departmentTimetable;

    const validateScheduleEdit = (departmentTimetable) => {
        const proposedTimetable = mergeDepartmentSchedule(departmentTimetable);
        const proposedConflicts = generateConflictReport(proposedTimetable, [], globalConstraints).conflicts || [];
        const signature = (conflict) => `${conflict.type}|${conflict.divisionKey || (conflict.affectedClasses || []).map((item) => item.divisionKey).join(",")}|${conflict.day}|${conflict.slot}|${conflict.faculty || conflict.room || conflict.subject || ""}`;
        const currentSignatures = new Set((conflictReport?.conflicts || []).map(signature));
        const introduced = proposedConflicts.filter((conflict) => !currentSignatures.has(signature(conflict)));
        return introduced.length
            ? { allowed: false, message: `Move blocked: it would introduce ${introduced.length} new ${introduced.length === 1 ? "conflict" : "conflicts"}. Try another day or time.` }
            : { allowed: true };
    };

    const commitFullTimetableSnapshot = (nextTimetable, auditTitle = "Timetable updated and revalidated") => {
        const nextConflicts = generateConflictReport(nextTimetable, [], globalConstraints);
        const nextFacultyTimetable = generateFacultyTimetable(nextTimetable);
        const nextLocationTimetable = generateLocationTimetable(nextTimetable);
        const nextFacultyWorkload = generateFacultyWorkloadReport(nextTimetable, []);
        const nextResourceUtilization = generateResourceUtilizationReport(nextTimetable, isMultiDept ? (collegeResources || {}) : resources);
        const nextScore = computeValidationScore(generationReport, nextConflicts);
        setTimetable(nextTimetable);
        setConflictReport(nextConflicts);
        setFacultyTimetable(nextFacultyTimetable);
        setLocationTimetable(nextLocationTimetable);
        setFacultyWorkloadReport(nextFacultyWorkload);
        setResourceUtilizationReport(nextResourceUtilization);
        setValidationScore(nextScore);
        if (activeSemester?.id) saveSemester(activeSemester.id, {
            timetable: nextTimetable,
            conflictReport: nextConflicts,
            facultyTimetable: nextFacultyTimetable,
            locationTimetable: nextLocationTimetable,
            facultyWorkloadReport: nextFacultyWorkload,
            resourceUtilizationReport: nextResourceUtilization,
            validationScore: nextScore,
            scheduleVersions,
        });
        recordAuditEvent({
            type: "edit",
            title: auditTitle,
            detail: `${nextConflicts.conflicts?.length || 0} conflicts remain after the manual change.`,
        });
    };

    const handleApplyScheduleEdit = (departmentTimetable) => {
        if (timetable) {
            setUndoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(timetable))]);
            setRedoStack([]);
        }
        const nextTimetable = mergeDepartmentSchedule(departmentTimetable);
        commitFullTimetableSnapshot(nextTimetable, "Timetable session moved and revalidated");
    };

    const handleUndo = () => {
        if (undoStack.length === 0 || !timetable) return;
        const previous = undoStack[undoStack.length - 1];
        setUndoStack((prev) => prev.slice(0, -1));
        setRedoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(timetable))]);
        commitFullTimetableSnapshot(previous, "Undid last manual timetable edit");
        notifyInfo("Undid last timetable change");
    };

    const handleRedo = () => {
        if (redoStack.length === 0 || !timetable) return;
        const next = redoStack[redoStack.length - 1];
        setRedoStack((prev) => prev.slice(0, -1));
        setUndoStack((prev) => [...prev.slice(-14), JSON.parse(JSON.stringify(timetable))]);
        commitFullTimetableSnapshot(next, "Redid manual timetable edit");
        notifyInfo("Redid timetable change");
    };

    useEffect(() => {
        if (activeStep !== 4 && activeStep !== 5) return undefined;
        const onKey = (e) => {
            const mod = e.ctrlKey || e.metaKey;
            if (!mod) return;
            if (e.key.toLowerCase() === "z" && !e.shiftKey && undoStack.length > 0) {
                e.preventDefault();
                handleUndo();
            } else if ((e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) && redoStack.length > 0) {
                e.preventDefault();
                handleRedo();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    });

    const handleStartFocusedPlacement = (session) => {
        const divKey = session._deptDivKey || (isMultiDept && studioDepartment
            ? `${studioDepartment}:${session.divisionLabel}`
            : session.divisionLabel);
        setFocusedPlacement({ divKey, session });
        setActiveStep(4);
        setStudioTab("division");
        notifyInfo(`Select a green slot in ${divKey} to place ${session.subject || "session"}`);
    };

    const handleCompleteFocusedPlacement = (placed) => {
        setFocusedPlacement(null);
        if (!placed?.session || !generationReport) return;
        const target = placed.session;
        const filterMissing = (arr = []) => {
            let removed = false;
            return arr.filter((item) => {
                if (!removed && item.subject === target.subject && item._deptDivKey === target._deptDivKey && item.batch === target.batch) {
                    removed = true;
                    return false;
                }
                return true;
            });
        };
        setGenerationReport((prev) => prev ? {
            ...prev,
            missingLectures: filterMissing(prev.missingLectures),
            missingTutorials: filterMissing(prev.missingTutorials),
            missingPracticals: filterMissing(prev.missingPracticals),
            allocatedSessions: (prev.allocatedSessions || 0) + 1,
            unallocatedSessions: Math.max(0, (prev.unallocatedSessions || 0) - 1),
        } : prev);
    };

    const studioSubTabs = [
        { id: "division", label: "Division View", icon: <GraduationCap className="w-3.5 h-3.5" /> },
        { id: "faculty", label: "Faculty View", icon: <UserCheck className="w-3.5 h-3.5" /> },
        { id: "location", label: "Location / Labs", icon: <Building2 className="w-3.5 h-3.5" /> },
        { id: "batch", label: "Batch View", icon: <Users className="w-3.5 h-3.5" /> },
        { id: "proxy", label: "Proxy Finder", icon: <UserCheck className="w-3.5 h-3.5" /> },
    ];

    const handleImportManualTimetable = async (event) => {
        const file = event?.target?.files?.[0];
        if (!file) return;
        try {
            setIsImporting(true);
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: "array" });
            const allSheets = {};
            wb.SheetNames.forEach((name) => {
                const ws = wb.Sheets[name];
                allSheets[name] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
            });
            const parsed = parseManualTimetableWorkbook(allSheets, wb.SheetNames);
            if (!parsed || !Object.keys(parsed.timetable || {}).length) {
                notifyError("Could not detect timetable divisions or sessions in this workbook.");
                return;
            }
            const nextConflicts = generateConflictReport(parsed.timetable, [], globalConstraints);
            const nextFacultyTimetable = generateFacultyTimetable(parsed.timetable);
            const nextLocationTimetable = generateLocationTimetable(parsed.timetable);
            const nextFacultyWorkload = generateFacultyWorkloadReport(parsed.timetable, []);
            const nextResources = parsed.resources || { classrooms: [], labs: [], tutorialRooms: [] };
            const nextResourceUtilization = generateResourceUtilizationReport(parsed.timetable, nextResources);
            const manualReport = {
                totalSessions: parsed.sessionCount,
                allocatedSessions: parsed.sessionCount,
                unallocatedSessions: 0,
                missingLectures: [],
                missingTutorials: [],
                missingPracticals: [],
            };
            const nextScore = computeValidationScore(manualReport, nextConflicts);

            setUploadedFileName(file.name);
            setIsMultiDept(parsed.isMultiDept);
            setDepartmentOrder(parsed.departmentOrder);
            if (parsed.departmentOrder.length > 0) {
                setSelectedDeptFilter(parsed.departmentOrder[0]);
            }
            if (parsed.isMultiDept) {
                setCollegeResources(nextResources);
            } else {
                setResources(nextResources);
            }
            setGenerationReport(manualReport);
            setTimetable(parsed.timetable);
            setConflictReport(nextConflicts);
            setFacultyTimetable(nextFacultyTimetable);
            setLocationTimetable(nextLocationTimetable);
            setFacultyWorkloadReport(nextFacultyWorkload);
            setResourceUtilizationReport(nextResourceUtilization);
            setValidationScore(nextScore);
            setUndoStack([]);
            setRedoStack([]);
            setActiveStep(4);
            setStudioTab("division");

            if (activeSemester?.id) {
                saveSemester(activeSemester.id, {
                    fileName: file.name,
                    isMultiDept: parsed.isMultiDept,
                    departmentOrder: parsed.departmentOrder,
                    resources: parsed.isMultiDept ? resources : nextResources,
                    collegeResources: parsed.isMultiDept ? nextResources : collegeResources,
                    generationReport: manualReport,
                    timetable: parsed.timetable,
                    conflictReport: nextConflicts,
                    facultyTimetable: nextFacultyTimetable,
                    locationTimetable: nextLocationTimetable,
                    facultyWorkloadReport: nextFacultyWorkload,
                    resourceUtilizationReport: nextResourceUtilization,
                    validationScore: nextScore,
                });
            }
            recordAuditEvent({
                type: "import",
                title: "Manual timetable imported",
                detail: `Imported ${Object.keys(parsed.timetable).length} division(s) and ${parsed.sessionCount} session(s) from ${file.name}. ${nextConflicts.conflicts?.length || 0} conflict(s) detected.`,
            });
            notifySuccess(`Imported ${Object.keys(parsed.timetable).length} division(s) from ${file.name}. Found ${nextConflicts.conflicts?.length || 0} conflict(s).`);
        } catch (error) {
            console.error("Manual timetable import failed:", error);
            notifyError("Failed to read manual timetable workbook. Please check the Excel format.");
        } finally {
            setIsImporting(false);
            if (event?.target) event.target.value = "";
        }
    };

    return (
        <div className="min-h-screen flex flex-col text-[#344945]" style={{ background: activeView === 'home' ? 'linear-gradient(180deg, #005B91 0%, #005B91 18%, #BFE7FF 36%, #EAF6FF 46%, #FDFDFE 58%, #FDFDFE 100%)' : '#FDFDFE' }}>
            {/* Unified Smart Header with Navigation Switcher & Integrated Stage Bar */}
            <AppHeader
                activeView={activeView}
                onViewChange={setActiveView}
                activeStep={activeStep}
                maxUnlockedStep={maxUnlockedStep}
                onStepClick={setActiveStep}
                hasData={hasData}
                canGenerate={activeStep === 3 && blockingUploadIssues.length === 0}
                hasTimetable={hasTimetable}
                stats={stats}
                onReset={handleReset}
                onGenerate={() => isMultiDept ? runCollegeTimetableGeneration() : runTimetableGeneration()}
                isGenerating={isGenerating}
                timetable={timetable}
                latestSemester={latestSemester}
                onCreateSemester={() => {
                    setActiveView("semesters");
                    setCreateSemesterRequested(true);
                }}
                onExitToSemesters={handleExitToSemesters}
                departments={activeStep > 1 ? workspaceDepartments : []}
                selectedDepartment={activeDepartment}
                onDepartmentChange={setSelectedDeptFilter}
            />

            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" onChange={handleFile} className="hidden" aria-label="Replace semester workbook" />
            <input ref={manualTimetableInputRef} type="file" accept=".xlsx,.xls" onChange={handleImportManualTimetable} className="hidden" aria-label="Import manual timetable workbook" />

            <AnimatePresence>
                {isImporting && (
                    <AtlasLoadingScreen onComplete={() => setIsImporting(false)} isBusy={isGenerating} />
                )}
            </AnimatePresence>

            {/* Main Content Area */}
            <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
                <AnimatePresence mode="wait">
                    {/* VIEW 1: HOME SHOWCASE PAGE */}
                    {activeView === "home" && (
                        <motion.div
                            key="homeView"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            <HomePage onLaunchStudio={() => setActiveView("semesters")} />
                        </motion.div>
                    )}

                    {/* VIEW 2: SEMESTER DASHBOARD (LOBBY) */}
                    {activeView === "semesters" && (
                        <motion.div
                            key="semestersView"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            <SemesterDashboard
                                onEnterSemester={handleEnterSemester}
                                createRequested={createSemesterRequested}
                                onCreateRequestHandled={() => setCreateSemesterRequested(false)}
                                onSemestersChanged={(latest) => setLatestSemester(latest)}
                            />
                        </motion.div>
                    )}

                    {/* VIEW 2: TIMETABLE STUDIO PAGE */}
                    {activeView === "studio" && (
                        <motion.div
                            key="studioView"
                            initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                            exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
                            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                            className="space-y-6"
                        >
                            {/* Screen-level Back to Semesters Action */}
                            {activeSemester && (
                            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#dce8ef]/75">
                                    <button
                                        onClick={handleExitToSemesters}
                                        className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#17212B] bg-white hover:bg-white border border-[#dce8ef] rounded-xl transition-all cursor-pointer"
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                        <span>Back to Semesters</span>
                                    </button>
                                </div>
                            )}

                            {/* STAGE 1: UPLOAD STATION */}
                            {activeStep === 1 && !hasData && (
                                <div className="mx-auto max-w-4xl space-y-8 py-3 sm:py-8">
                                    <div className="flex flex-col gap-5 border-b border-[#dce8ef]/45 pb-6 sm:flex-row sm:items-end sm:justify-between">
                                        <div className="max-w-2xl">
                                            <div className="mb-3 flex items-center gap-2">
                                                <span className="inline-flex h-7 items-center gap-2 rounded-full border border-[#dce8ef]/70 bg-white/75 px-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91] shadow-xs">
                                                    <span className="h-1.5 w-1.5 rounded-full bg-[#005B91]" /> Semester setup
                                                </span>
                                                <span className="text-[10px] font-bold tracking-[0.12em] text-[#94a3b8]">01 / 02</span>
                                            </div>
                                            <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.04em] text-[#17212B] sm:text-4xl">
                                                Start with your timetable file.
                                            </h2>
                                            <p className="mt-2 max-w-xl text-sm leading-6 text-[#17212B]">
                                                Add the semester workbook and ATLAS will map its course, constraint, and resource data for you.
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px] font-semibold text-[#17212B] sm:pb-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    downloadOfficialTemplateWorkbook();
                                                    notifySuccess("Downloaded ATLAS_Official_Template.xlsx");
                                                }}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#005B91]/30 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#005B91] hover:bg-[#EAF6FF] transition-colors cursor-pointer"
                                            >
                                                <Download className="h-3.5 w-3.5" />
                                                <span>Sample Template (.xlsx)</span>
                                            </button>
                                            <span className="rounded-lg border border-[#dce8ef]/60 bg-white/70 px-2.5 py-1.5">XLSX</span>
                                            <span className="rounded-lg border border-[#dce8ef]/60 bg-white/70 px-2.5 py-1.5">XLS</span>
                                            <span className="text-[#94a3b8]">Up to 10 MB</span>
                                        </div>
                                    </div>

                                    <div
                                        data-tour="stage1-dropzone"
                                        onDragOver={(event) => { event.preventDefault(); setIsDraggingFile(true); }}
                                        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setIsDraggingFile(false); }}
                                        onDrop={(event) => { event.preventDefault(); setIsDraggingFile(false); handleFile(event); }}
                                        className={`relative overflow-hidden rounded-[28px] border bg-white/90 p-1.5 shadow-[0_24px_70px_-42px_rgba(15,70,65,0.35)] transition-all duration-300 ${isDraggingFile ? "border-[#005B91] bg-white shadow-[0_24px_70px_-32px_rgba(13,148,136,0.32)]" : "border-[#dce8ef] hover:border-[#9cc7bd]"}`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="group grid w-full cursor-pointer grid-cols-1 items-center gap-6 rounded-[22px] border border-dashed border-[#dce8ef] px-6 py-8 text-left transition-colors hover:border-[#005B91]/60 sm:grid-cols-[1fr_auto] sm:px-10 sm:py-10"
                                        >
                                            <span className="flex items-start gap-5">
                                                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-[#005B91] ring-1 ring-inset ring-[#cce6de] transition-transform duration-300 group-hover:scale-105">
                                                    <FileSpreadsheet className="h-6 w-6" />
                                                </span>
                                                <span className="min-w-0 pt-0.5">
                                                    <span className="block text-base font-bold tracking-tight text-[#17212B]">
                                                        {uploadedFileName || "Drop your workbook here"}
                                                    </span>
                                                    <span className="mt-1.5 block text-sm leading-5 text-[#17212B]">
                                                        {uploadedFileName ? "Choose another file or drop it here to replace." : "Drag and drop your Excel file, or browse from your device."}
                                                    </span>
                                                </span>
                                            </span>
                                            <span className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#102f2d] px-5 text-sm font-bold text-[#062638] shadow-sm transition-all group-hover:bg-[#0d766e] group-hover:shadow-md sm:ml-auto">
                                                <Upload className="h-4 w-4" />
                                                Browse files
                                            </span>
                                        </button>
                                    </div>

                                    <div data-tour="stage1-manual-import" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce8ef] bg-white/85 px-5 py-3.5 shadow-sm">
                                        <div className="min-w-0">
                                            <p className="text-xs font-extrabold text-[#17212B]">Already have a manually created timetable (.xlsx)?</p>
                                            <p className="text-[11px] text-[#17212B]">
                                                Import your existing division or master Excel sheet directly to inspect conflicts, check faculty/room clashes, and edit slots interactively.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => manualTimetableInputRef.current?.click()}
                                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-sky-200 bg-[#EAF6FF] px-3.5 text-xs font-extrabold text-sky-700 transition-colors hover:bg-[#EAF6FF]"
                                        >
                                            <FileSpreadsheet className="h-3.5 w-3.5" />
                                            Import Manual Timetable (.xlsx)
                                        </button>
                                    </div>

                                    {uploadValidation.length > 0 && (
                                        <section aria-label="Workbook validation results" className="space-y-2">
                                            {uploadValidation.map((item, index) => {
                                                const style = item.level === "error"
                                                    ? "border-rose-200 bg-[#FEF2F2] text-rose-900"
                                                    : item.level === "warning"
                                                        ? "border-amber-200 bg-[#FEF3C7] text-amber-900"
                                                        : "border-sky-200 bg-[#EAF6FF] text-sky-900";
                                                return <article key={`${item.title}-${index}`} className={`rounded-xl border px-4 py-3 ${style}`}>
                                                    <div className="flex items-start gap-2.5"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div><p className="text-xs font-extrabold">{item.sheet ? `${item.sheet} · ` : ""}{item.title}</p><p className="mt-1 text-[11px] leading-5 opacity-80">{item.detail}</p></div></div>
                                                </article>;
                                            })}
                                        </section>
                                    )}

                                    <div className="flex flex-col justify-between gap-3 px-1 text-xs text-[#81938f] sm:flex-row sm:items-center">
                                        <span>Includes course load, constraints, and room resources.</span>
                                        <span className="inline-flex items-center gap-2 font-semibold text-[#17212B]"><ShieldCheck className="h-4 w-4 text-[#005B91]" /> Files are checked before processing</span>
                                    </div>

                                    {/* Sheet Detection Checklist */}
                                    {false && hasData && (
                                        <div className="p-4 rounded-2xl bg-white border border-[#dce8ef] shadow-xs space-y-3">
                                            <h4 className="text-xs font-extrabold uppercase text-[#005B91] tracking-wider">
                                                {isMultiDept ? "Multi-Department Detection" : "Sheet Detection Checklist"}
                                            </h4>

                                            {isMultiDept && (
                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#17212B] border border-[#fcd34d] text-xs font-extrabold">
                                                        <School className="w-3.5 h-3.5" /> College-Wide Mode
                                                    </span>
                                                    <span className="text-xs text-[#005B91] font-medium">
                                                        {departmentOrder.length} departments detected: {departmentOrder.join(", ")}
                                                    </span>
                                                </div>
                                            )}

                                            {isMultiDept ? (
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {departmentOrder.map((dept) => (
                                                        <span key={dept} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#005B91] border border-[#dce8ef] text-xs font-extrabold">
                                                            <CheckCircle2 className="w-3.5 h-3.5" /> {dept}
                                                        </span>
                                                    ))}
                                                    {(collegeData?.globalConstraints || []).length > 0 && (
                                                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#17212B] border border-[#fcd34d] text-xs font-extrabold">
                                                            <Globe className="w-3.5 h-3.5" /> Global ({(collegeData?.globalConstraints || []).length})
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#005B91] border border-[#dce8ef] text-xs font-extrabold">
                                                        <CheckCircle2 className="w-3.5 h-3.5" /> Sheet 1: Course Load ✓
                                                    </span>
                                                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#005B91] border border-[#dce8ef] text-xs font-extrabold">
                                                        <CheckCircle2 className="w-3.5 h-3.5" /> Sheet 2: Constraints ✓
                                                    </span>
                                                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#005B91] border border-[#dce8ef] text-xs font-extrabold">
                                                        <CheckCircle2 className="w-3.5 h-3.5" /> Sheet 3: Resources ✓
                                                    </span>
                                                    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white text-[#005B91] border border-[#dce8ef] text-xs font-extrabold">
                                                        <CheckCircle2 className="w-3.5 h-3.5" /> Sync Rules ✓
                                                    </span>
                                                </div>
                                            )}

                                            {/* v6.5: Show department diagnostics */}
                                            {isMultiDept && collegeData?.globalDiagnostics?.length > 0 && (
                                                <div className="mt-2 p-2 rounded-lg bg-white border border-[#dce8ef]">
                                                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#17212B] mb-1">
                                                        <AlertTriangle className="w-3.5 h-3.5" /> Diagnostics
                                                    </div>
                                                    {collegeData.globalDiagnostics.slice(0, 5).map((d, i) => (
                                                        <div key={i} className="text-[10px] text-[#17212B] font-medium">
                                                            [{d.level}] {d.message}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="flex justify-end pt-2">
                                                <ShimmerButton onClick={() => setActiveStep(2)} variant="primary" className="py-2 px-4 text-xs font-bold">
                                                    <span>Proceed to Configuration</span>
                                                    <ChevronRight className="w-4 h-4" />
                                                </ShimmerButton>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {hasData && !isImporting && activeStep === 1 && (
                                <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-4xl space-y-4 border-t border-[#dce8ef]/45 pt-7">
                                    <div className="flex items-end justify-between gap-3 px-1">
                                        <div>
                                            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#005B91]">Your workspaces</p>
                                            <h3 className="mt-1 text-xl font-bold tracking-tight text-[#17212B]">Choose a department</h3>
                                        </div>
                                        <div className="flex items-center gap-3 pb-1"><span className="text-xs font-medium text-[#81938f]">{isMultiDept ? `${departmentOrder.length} available` : "1 available"}</span><button type="button" onClick={() => fileInputRef.current?.click()} className="text-[11px] font-bold text-sky-700 transition-colors hover:text-sky-900">Replace workbook</button></div>
                                    </div>
                                    {uploadValidation.filter((item) => item.level === "error" || item.level === "warning").length > 0 && <div className="space-y-2">{uploadValidation.filter((item) => item.level === "error" || item.level === "warning").map((item, index) => <div key={`${item.title}-${index}`} className={`rounded-xl border px-3 py-2 text-[11px] ${item.level === "error" ? "border-rose-200 bg-[#FEF2F2] text-rose-900" : "border-amber-200 bg-[#FEF3C7] text-amber-900"}`}><span className="font-extrabold">{item.sheet ? `${item.sheet} · ` : ""}{item.title}:</span> {item.detail}</div>)}</div>}
                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {(isMultiDept ? departmentOrder : [activeSemester?.department || "Department"]).map((dept) => {
                                            const courseCount = isMultiDept ? (collegeData?.departments?.[dept]?.subjects?.length || 0) : subjects.length;
                                            const generated = Boolean(departmentResults[dept] || (!isMultiDept && hasTimetable));
                                            const configured = configuredDepartments.includes(dept);
                                            const reviewed = reviewedDepartments.includes(dept);
                                            const stageLabel = reviewed ? "Reviewed" : generated ? "Ready for review" : configured ? "Rules reviewed" : "Ready to configure";
                                            return (
                                            <button key={dept} onClick={() => { setSelectedDeptFilter(dept); setActiveStep(2); }} className="group relative flex min-h-[112px] items-center gap-4 overflow-hidden rounded-2xl border border-[#dce8ef] bg-white/85 p-4 text-left shadow-[0_8px_24px_-20px_rgba(15,70,65,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#83b8ab] hover:bg-white hover:shadow-[0_18px_38px_-24px_rgba(15,70,65,0.32)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]">
                                                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-[#005B91] ring-1 ring-inset ring-[#dcebe6] transition-colors group-hover:bg-white"><School className="h-5 w-5" /></span>
                                                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold tracking-tight text-[#17212B]">{dept}</span><span className="mt-1 block text-xs font-medium text-[#81938f]">{courseCount} courses · {stageLabel}</span><span className="mt-2 flex gap-1" aria-label={`${dept} workflow progress`}>{["Import", "Rules", "Generate", "Review"].map((stage, index) => { const done = index === 0 || (index === 1 && configured) || (index === 2 && generated) || (index === 3 && reviewed); return <span key={stage} title={stage} className={`h-1 flex-1 rounded-full ${done ? "bg-sky-500" : "bg-slate-200"}`} />; })}</span></span>
                                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#005B91] transition-all group-hover:bg-[#102f2d] group-hover:text-[#062638]"><ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></span>
                                            </button>
                                            );
                                        })}
                                    </div>
                                </motion.section>
                            )}

                            {/* STAGE 2: CONFIGURATION WORKSTATION */}
                            {activeStep === 2 && (
                                <div className="space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h2 className="text-lg font-extrabold text-[#005B91]">
                                                Configuration Workstation
                                            </h2>
                                            <p className="text-xs text-[#005B91] font-medium">
                                                Review course load, set global constraint badges, and configure sync rules.
                                            </p>
                                        </div>

                                        <div data-tour="stage2-tabs">
                                            <AnimatedTabs
                                                tabs={configSubTabs}
                                                activeTab={configTab}
                                                onChange={setConfigTab}
                                            />
                                        </div>
                                    </div>

                                    {/* Sub-Tab Views */}
                                    <div data-tour="stage2-content">
                                    {configTab === "courses" && <YearWiseCourses key={activeDepartment} yearWiseData={activeDepartmentYearWiseData} />}
                                    {configTab === "constraints" && (
                                        <GlobalConstraints
                                            globalConstraints={globalConstraints}
                                            setGlobalConstraints={handleUpdateGlobalConstraints}
                                            fixedConstraints={activeDepartmentFixedConstraints}
                                            setFixedConstraints={isMultiDept ? handleUpdateDepartmentFixedConstraints : undefined}
                                            activeDepartment={activeDepartment}
                                        />
                                    )}
                                    {configTab === "external" && (
                                        <ExternalCourses
                                            key={activeDepartment}
                                            yearWiseData={activeDepartmentYearWiseData}
                                            onUpdateYearWiseData={handleUpdateExternalYearWiseData}
                                            activeDepartment={activeDepartment}
                                        />
                                    )}
                                    {configTab === "sync" && (
                                        <SyncRuleBuilder
                                            key={activeDepartment}
                                            subjects={activeDepartmentSubjects}
                                            syncRules={activeDepartmentSyncRules}
                                            setSyncRules={handleUpdateSyncRules}
                                        />
                                    )}
                                    {configTab === "faculty_avail" && (
                                        <FacultyConstraints
                                            facultyConstraints={facultyConstraints}
                                            setFacultyConstraints={setFacultyConstraints}
                                            facultyOptions={activeDepartmentFacultyList}
                                        />
                                    )}
                                    </div>

                                    {/* Bottom Navigation Bar */}
                                    <div className="flex items-center justify-between border-t border-[#dce8ef] pt-3.5">
                                        <button
                                            onClick={() => setActiveStep(1)}
                                            className="flex items-center gap-1 text-xs font-extrabold text-[#005B91] hover:text-[#005B91]"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                            <span>Back to Import</span>
                                        </button>
                                        <ShimmerButton onClick={() => {
                                            const nextConfigured = [...new Set([...configuredDepartments, activeDepartment])];
                                            setConfiguredDepartments(nextConfigured);
                                            if (activeSemester?.id) saveSemester(activeSemester.id, { configuredDepartments: nextConfigured, yearWiseData, subjects, collegeData, globalConstraints, syncRules, resources, facultyConstraints });
                                            setActiveStep(3);
                                        }} variant="primary" className="py-2 px-4 text-xs font-bold">
                                            <span>Proceed to Engine Diagnostics</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </ShimmerButton>
                                    </div>
                                </div>
                            )}

                            {/* STAGE 3: ENGINE DIAGNOSTICS & GENERATION */}
                            {activeStep === 3 && (
                                <div className="max-w-2xl mx-auto py-4 space-y-5">
                                    <div className="text-center space-y-1.5">
                                        <span className="px-3 py-0.5 text-[10px] font-extrabold uppercase rounded-full bg-white text-[#005B91] border border-[#dce8ef] inline-block">
                                            Stage 3 • Pre-Flight Engine Diagnostics
                                        </span>
                                        <h2 className="text-xl font-extrabold text-[#005B91]">
                                            {isMultiDept ? "Ready for College-Wide Timetable Generation" : "Ready for Intelligent Timetable Generation"}
                                        </h2>
                                        <p className="text-xs text-[#005B91] font-medium max-w-md mx-auto">
                                            {isMultiDept
                                                ? `${departmentOrder.length} departments will be independently processed with shared constraint enforcement.`
                                                : "Review metric statistics before launching the constraint-solving engine."
                                            }
                                        </p>
                                    </div>

                                    <section data-tour="stage3-checklist" className="rounded-2xl border border-sky-100 bg-[#EAF6FF]/40 p-4" aria-label="Pre-generation checklist">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div><p className="text-xs font-extrabold text-[#17212B]">Pre-generation checklist</p><p className="mt-1 text-[11px] text-[#64748b]">Resolve workbook errors before starting; warnings can be reviewed after generation.</p></div>
                                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${blockingUploadIssues.length ? "bg-[#FEF2F2] text-rose-800" : "bg-[#EAF6FF] text-sky-800"}`}>{blockingUploadIssues.length ? `${blockingUploadIssues.length} blocking` : "Ready to run"}</span>
                                        </div>
                                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                            {[
                                                { label: "Course rows", detail: `${subjects.length} parsed`, complete: subjects.length > 0 },
                                                { label: "Department workspaces", detail: `${workspaceDepartments.length} found`, complete: workspaceDepartments.length > 0 },
                                                { label: "Faculty assignments", detail: missingFacultyCourses ? `${missingFacultyCourses} courses need faculty` : "Assignments present", complete: missingFacultyCourses === 0 },
                                                { label: "Fixed sessions", detail: `${globalConstraints.length} imported`, complete: globalConstraints.length > 0 },
                                                { label: "Rooms and labs", detail: `${roomCount} resources`, complete: roomCount > 0 },
                                                { label: "Shared faculty", detail: coordinationItems.length ? `${coordinationItems.length} cross-department assignments` : "No shared faculty detected", complete: true },
                                            ].map((item) => <div key={item.label} className="flex items-center gap-2 rounded-xl border border-white bg-white/80 px-3 py-2"><span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${item.complete ? "bg-[#EAF6FF] text-sky-700" : "bg-[#FEF3C7] text-amber-700"}`}>{item.complete ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}</span><span className="min-w-0 flex-1"><span className="block text-[10px] font-bold text-[#17212B]">{item.label}</span><span className="block text-[10px] text-[#64748b]">{item.detail}</span></span></div>)}
                                        </div>
                                        {blockingUploadIssues.length > 0 && <div className="mt-3 space-y-1">{blockingUploadIssues.map((item, index) => <p key={`${item.title}-${index}`} className="text-[11px] font-semibold text-rose-800">{item.sheet ? `${item.sheet}: ` : ""}{item.title} — {item.detail}</p>)}</div>}
                                        {coordinationItems.length > 0 && <div className="mt-3 border-t border-sky-100 pt-3">{coordinationItems.slice(0, 3).map((item) => <p key={item.title} className="text-[10px] leading-5 text-sky-900"><span className="font-extrabold">{item.title}:</span> {item.detail}</p>)}</div>}
                                    </section>

                                    {/* v6.5: Department overview cards for multi-dept */}
                                    {isMultiDept && (
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                            {departmentOrder.map((dept) => {
                                                const deptInfo = collegeData?.departments?.[dept];
                                                const deptResult = departmentResults[dept];
                                                return (
                                                    <div key={dept} className="p-3 rounded-xl bg-white border border-[#dce8ef] shadow-xs">
                                                        <div className="text-sm font-extrabold text-[#005B91]">{dept}</div>
                                                        <div className="text-[10px] text-[#005B91] font-medium mt-1">
                                                            {deptInfo?.subjects?.length || 0} courses •{" "}
                                                            {Object.keys(deptInfo?.yearWiseData || {}).length} years
                                                        </div>
                                                        {deptResult && (
                                                            <div className="text-[10px] mt-1">
                                                                <span className="text-[#17212B] font-bold">{deptResult.allocatedCount} allocated</span>
                                                                {deptResult.unallocatedCount > 0 && (
                                                                    <span className="text-[#f59e0b] font-bold ml-2">{deptResult.unallocatedCount} pending</span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Metric Statistics Cards */}
                                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                        <div className="p-3.5 rounded-xl bg-white border border-[#dce8ef] text-center shadow-xs">
                                            <div className="text-xl font-extrabold text-[#005B91]">{totalSessionsCount}</div>
                                            <div className="text-[9.5px] text-[#005B91] font-bold uppercase mt-0.5">Total Sessions</div>
                                        </div>
                                        <div className="p-3.5 rounded-xl bg-white border border-[#dce8ef] text-center shadow-xs">
                                            <div className="text-xl font-extrabold text-[#17212B]">{allocatedSessionsCount}</div>
                                            <div className="text-[9.5px] text-[#005B91] font-bold uppercase mt-0.5">Allocated</div>
                                        </div>
                                        <div className="p-3.5 rounded-xl bg-white border border-[#dce8ef] text-center shadow-xs">
                                            <div className="text-xl font-extrabold text-[#f59e0b]">{remainingBacklogCount}</div>
                                            <div className="text-[9.5px] text-[#005B91] font-bold uppercase mt-0.5">Remaining</div>
                                        </div>
                                        <div className="p-3.5 rounded-xl bg-white border border-[#dce8ef] text-center shadow-xs">
                                            <div className="text-xl font-extrabold text-[#005B91]">{facultyCount}</div>
                                            <div className="text-[9.5px] text-[#005B91] font-bold uppercase mt-0.5">Faculty Count</div>
                                        </div>
                                        <div className="p-3.5 rounded-xl bg-white border border-[#dce8ef] text-center shadow-xs">
                                            <div className="text-xl font-extrabold text-[#005B91]">{roomCount}</div>
                                            <div className="text-[9.5px] text-[#005B91] font-bold uppercase mt-0.5">Room Usage</div>
                                        </div>
                                    </div>

                                    {/* Launch Hero Button */}
                                    <div className="text-center pt-2">
                                        {generationError && <div role="alert" className="mx-auto mb-3 max-w-xl rounded-xl border border-rose-200 bg-[#FEF2F2] px-4 py-3 text-left text-xs font-semibold text-rose-900"><p className="font-extrabold">Generation stopped</p><p className="mt-1">{generationError}</p></div>}
                                        {generationProgress.includes("cancelled") && <p role="status" className="mx-auto mb-3 max-w-xl rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#64748b]">{generationProgress}</p>}
                                        {isGenerating ? (
                                            <div className="mx-auto max-w-xl rounded-2xl border border-sky-100 bg-white p-4 text-left shadow-sm">
                                                <div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-2 text-xs font-bold text-[#17212B]"><Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-700" /><span className="truncate">{generationProgress || "Running generation engine…"}</span></div><span className="text-xs font-extrabold tabular-nums text-sky-800">{generationPercent}%</span></div>
                                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-gradient-to-r from-sky-700 to-sky-400 transition-[width] duration-300" style={{ width: `${generationPercent}%` }} /></div>
                                                <button type="button" onClick={cancelGeneration} className="mt-3 rounded-lg px-3 py-1.5 text-xs font-bold text-[#64748b] transition-colors hover:bg-[#FEF2F2] hover:text-rose-700">Cancel generation</button>
                                            </div>
                                        ) : (
                                            <ShimmerButton
                                                onClick={() => isMultiDept ? runCollegeTimetableGeneration() : runTimetableGeneration()}
                                                disabled={blockingUploadIssues.length > 0 || !hasData}
                                                variant="primary"
                                                className="px-7 py-3 text-xs font-extrabold"
                                            >
                                                <Sparkles className="w-4 h-4" />
                                                <span>{isMultiDept ? "Generate College Timetable" : hasTimetable ? "Generate New Version" : "Launch Generation Engine"}</span>
                                            </ShimmerButton>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* STAGE 4: SCHEDULER STUDIO WORKSPACE */}
                            {activeStep === 4 && hasTimetable && (
                                <div className="space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <h2 className="text-lg font-extrabold text-[#005B91]">
                                                {isMultiDept ? `${studioDepartment} Scheduler Studio` : "Scheduler Studio Workspace"}
                                            </h2>
                                            <p className="text-xs text-[#005B91] font-medium">
                                                {isMultiDept
                                                    ? `Timetable views are scoped to ${studioDepartment}. Switch departments from the workspace bar above.`
                                                    : "Compact 2D matrix scheduler for Division, Faculty, Location, and Batch schedules."
                                                }
                                            </p>
                                        </div>

                                        <div data-tour="stage4-tabs">
                                            <AnimatedTabs
                                                tabs={studioSubTabs}
                                                activeTab={studioTab}
                                                onChange={setStudioTab}
                                            />
                                        </div>
                                    </div>

                                    {/* Each scheduler view is derived from the active department's divisions. */}
                                    <div data-tour="stage4-content">
                                    {studioTab === "division" && (
                                        <TimetableGrid
                                            timetableObj={studioTimetable}
                                            fullTimetable={timetable}
                                            resources={isMultiDept ? (activeDepartmentData?.resources || collegeResources) : resources}
                                            onApplyTimetable={handleApplyScheduleEdit}
                                            canUndo={undoStack.length > 0}
                                            canRedo={redoStack.length > 0}
                                            onUndo={handleUndo}
                                            onRedo={handleRedo}
                                            focusedPlacement={focusedPlacement}
                                            onCompleteFocusedPlacement={handleCompleteFocusedPlacement}
                                            onCancelFocusedPlacement={() => setFocusedPlacement(null)}
                                        />
                                    )}
                                    {studioTab === "faculty" && (
                                        <FacultyTimetableGrid facultyTimetable={studioFacultyTimetable} />
                                    )}
                                    {studioTab === "location" && (
                                        <LocationTimetableGrid locationTimetable={studioLocationTimetable} />
                                    )}
                                    {studioTab === "batch" && (
                                        <BatchTimetableGrid timetableObj={studioTimetable} />
                                    )}
                                    {studioTab === "proxy" && (
                                        <ProxyFinder
                                            fullTimetable={timetable}
                                            facultyTimetable={facultyTimetable}
                                            locationTimetable={locationTimetable}
                                            resources={isMultiDept ? (collegeResources || {}) : resources}
                                        />
                                    )}
                                    </div>

                                    {/* Bottom Navigation */}
                                    <div className="flex items-center justify-between border-t border-[#dce8ef] pt-3.5">
                                        <button
                                            onClick={() => setActiveStep(3)}
                                            className="flex items-center gap-1 text-xs font-extrabold text-[#005B91] hover:text-[#005B91]"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                            <span>Back to Engine Diagnostics</span>
                                        </button>
                                        <ShimmerButton onClick={() => {
                                            setActiveStep(5);
                                        }} variant="primary" className="py-2 px-4 text-xs font-bold">
                                            <span>Continue to Review & Refine</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </ShimmerButton>
                                    </div>
                                </div>
                            )}

                            {/* STAGE 5: REVIEW, REFINE & ANALYTICS */}
                            {activeStep === 5 && hasTimetable && (
                                <div className="space-y-5">
                                    <div className="flex flex-wrap items-end justify-between gap-3">
                                        <div>
                                            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#005B91]">Stage 5 · Schedule quality & analytics</p>
                                            <h2 className="mt-1 text-lg font-extrabold text-[#005B91]">Review, Refine & Analytics</h2>
                                            <p className="mt-1 text-xs font-medium text-[#005B91]">Resolve conflicts, inspect workload & room occupancy, compare versions, and review validation scores.</p>
                                        </div>
                                        {isMultiDept && <span className="rounded-full border border-[#dce8ef] bg-white px-3 py-1.5 text-[11px] font-bold text-[#17212B]">{studioDepartment} workspace</span>}
                                    </div>

                                    <ScheduleWorkbench
                                        timetable={studioTimetable}
                                        generationReport={generationReport}
                                        department={isMultiDept ? studioDepartment : ""}
                                        comparisonTimetable={timetable}
                                        conflictReport={conflictReport}
                                        onApplyTimetable={handleApplyScheduleEdit}
                                        onValidateTimetable={validateScheduleEdit}
                                        scheduleVersions={scheduleVersions}
                                        auditTrail={auditTrail}
                                        facultyWorkloadReport={isMultiDept ? generateFacultyWorkloadReport(studioTimetable, []) : facultyWorkloadReport}
                                        resourceUtilizationReport={resourceUtilizationReport}
                                        coordinationItems={coordinationItems}
                                        onFindFreeSlots={handleStartFocusedPlacement}
                                    />

                                    {hasReport && (
                                        <GenerationReport
                                            report={generationReport}
                                            conflictReport={conflictReport}
                                            facultyWorkloadReport={isMultiDept ? generateFacultyWorkloadReport(studioTimetable, []) : facultyWorkloadReport}
                                            resourceUtilizationReport={resourceUtilizationReport}
                                            validationScore={validationScore}
                                            optimizationReport={optimizationReport}
                                            timetable={studioTimetable}
                                            facultyConstraints={facultyConstraints}
                                        />
                                    )}

                                    <div className="flex items-center justify-between border-t border-[#dce8ef] pt-3.5">
                                        <button onClick={() => setActiveStep(4)} className="flex items-center gap-1 text-xs font-extrabold text-[#005B91] hover:text-[#005B91]">
                                            <ChevronLeft className="w-4 h-4" />
                                            <span>Back to Scheduler Studio</span>
                                        </button>
                                        <ShimmerButton onClick={() => {
                                            const nextReviewed = [...new Set([...reviewedDepartments, activeDepartment])];
                                            setReviewedDepartments(nextReviewed);
                                            if (activeSemester?.id) saveSemester(activeSemester.id, { reviewedDepartments: nextReviewed });
                                            recordAuditEvent({ type: "review", title: `${activeDepartment || "Department"} schedule reviewed`, detail: `${conflictReport?.conflicts?.length || 0} detected conflicts in the current workspace.` });
                                            setActiveStep(6);
                                        }} variant="primary" className="py-2 px-4 text-xs font-bold">
                                            <span>Proceed to Export Station</span>
                                            <ChevronRight className="w-4 h-4" />
                                        </ShimmerButton>
                                    </div>
                                </div>
                            )}

                            {/* STAGE 6: EXPORT STATION */}
                            {activeStep === 6 && hasTimetable && (
                                <div className="space-y-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <div>
                                            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#17212B]">Stage 6 · Export station</p>
                                            <h2 className="mt-1 text-lg font-extrabold text-[#005B91]">
                                                Timetable & Report Export Station
                                            </h2>
                                            <p className="mt-1 text-xs text-[#005B91] font-medium">
                                                Download Master, Class/Division, Batch, Faculty, Location, Department, or Analytics exports in XLSX or PDF.
                                            </p>
                                        </div>
                                    </div>

                                    <div data-tour="stage6-export-station">
                                    <ExportStation
                                        timetable={timetable}
                                        report={generationReport}
                                        conflictReport={conflictReport}
                                        facultyWorkloadReport={facultyWorkloadReport}
                                        resourceUtilizationReport={resourceUtilizationReport}
                                        facultyTimetable={facultyTimetable}
                                        locationTimetable={locationTimetable}
                                        validationScore={validationScore}
                                        isMultiDept={isMultiDept}
                                        departmentOrder={departmentOrder}
                                        departmentResults={departmentResults}
                                        facultyRegistryReport={facultyRegistryReport}
                                    />
                                    </div>

                                    <div className="flex items-center justify-between border-t border-[#dce8ef] pt-3.5">
                                        <button
                                            onClick={() => setActiveStep(5)}
                                            className="flex items-center gap-1 text-xs font-extrabold text-[#005B91] hover:text-[#005B91]"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                            <span>Back to Review & Analytics</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            {/* Enterprise App Footer */}
            <AppFooter />
        </div>
    );
}
