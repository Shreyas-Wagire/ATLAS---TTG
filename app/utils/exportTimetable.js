import XLSXModule from "xlsx-js-style";
const XLSX = XLSXModule?.utils ? XLSXModule : XLSXModule?.default || XLSXModule;
import { generateBatchTimetable } from "./generateBatchTimetable.js";
import { generateFacultyTimetable } from "./generateFacultyTimetable.js";
import { generateLocationTimetable } from "./generateLocationTimetable.js";
import { buildZipBlob } from "./zipBuilder.js";

const SLOT_TIMES = [
    "9.15 - 10.15 AM",
    "10.15 - 11.15 AM",
    "11.30 - 12.30 PM",
    "12.30 - 1.30 PM",
    "2.15 - 3.15 PM",
    "3.15 - 4.15 PM",
];

const BASE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const CELL_BORDER = {
    top: { style: "thin", color: { rgb: "475569" } },
    bottom: { style: "thin", color: { rgb: "475569" } },
    left: { style: "thin", color: { rgb: "475569" } },
    right: { style: "thin", color: { rgb: "475569" } },
};

/**
 * Apply wrapText, center alignment, borders, fills, dynamic row heights,
 * column widths, and print page margins to a timetable worksheet.
 */
function applyTimetableSheetFormatting(ws, rows, merges = [], options = {}) {
    const {
        colWidths = [20, 16, 28, 28, 28, 28, 28],
        titleRowIndices = [],
        headerRowIndices = [0],
        instHeaderRows = [],
        bannerRows = [],
        legendHeaderRows = [],
        plainRowIndices = [],
        signatureRowIndices = [],
        divisionColIdx = -1,
    } = options;

    const colCount = colWidths.length;
    const rowCount = rows.length;
    const titleSet = new Set(titleRowIndices);
    const headerSet = new Set(headerRowIndices);
    const instSet = new Set(instHeaderRows);
    const bannerSet = new Set(bannerRows);
    const legendHeaderSet = new Set(legendHeaderRows);
    const plainSet = new Set(plainRowIndices);
    const signSet = new Set(signatureRowIndices);

    // Sanitize & deduplicate merges: Excel rejects workbooks if ANY two merges overlap
    // or if a merge extends out of bounds.
    const claimedCells = new Set();
    const validMerges = [];
    (merges || []).forEach((m) => {
        if (!m?.s || !m?.e) return;
        const r1 = Math.max(0, m.s.r);
        const c1 = Math.max(0, m.s.c);
        const r2 = Math.min(rowCount - 1, m.e.r);
        const c2 = Math.min(colCount - 1, m.e.c);
        if (r2 < r1 || c2 < c1 || (r1 === r2 && c1 === c2)) return;

        let overlaps = false;
        for (let r = r1; r <= r2 && !overlaps; r++) {
            for (let c = c1; c <= c2; c++) {
                if (claimedCells.has(`${r},${c}`)) {
                    overlaps = true;
                    break;
                }
            }
        }
        if (overlaps) return;

        for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
                claimedCells.add(`${r},${c}`);
            }
        }
        validMerges.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
    });

    // Track 2-row merged practical cells so they get subtle teal fill
    const practicalMergeCoords = new Set();
    validMerges.forEach((m) => {
        if (m.e.r === m.s.r + 1 && m.s.c > divisionColIdx && !signSet.has(m.s.r) && !instSet.has(m.s.r)) {
            for (let c = m.s.c; c <= m.e.c; c++) {
                practicalMergeCoords.add(`${m.s.r},${c}`);
                practicalMergeCoords.add(`${m.e.r},${c}`);
            }
        }
    });

    const rowHeights = rows.map((row, rIdx) => {
        const firstVal = String(row?.[0] || "").toUpperCase();
        const secondVal = String(row?.[1] || "").toUpperCase();
        const thirdVal = String(row?.[2] || "").toUpperCase();
        const isBlank = !row || row.every((c) => c === "" || c === null || c === undefined);
        const isRecess = firstVal.includes("SHORT RECESS") || firstVal.includes("LONG RECESS") || secondVal.includes("SHORT RECESS") || secondVal.includes("LONG RECESS") || thirdVal.includes("SHORT RECESS") || thirdVal.includes("LONG RECESS");
        const isTitle = titleSet.has(rIdx);
        const isHeader = headerSet.has(rIdx);
        const isInst = instSet.has(rIdx);
        const isBanner = bannerSet.has(rIdx);
        const isLegendHdr = legendHeaderSet.has(rIdx);
        const isPlain = plainSet.has(rIdx);
        const isSign = signSet.has(rIdx);

        if (!isBlank) {
            for (let cIdx = 0; cIdx < colCount; cIdx++) {
                const ref = XLSX.utils.encode_cell({ r: rIdx, c: cIdx });
                if (!ws[ref]) {
                    ws[ref] = { t: "s", v: "" };
                }

                const baseAlign = { wrapText: true, horizontal: "center", vertical: "center" };

                if (isInst) {
                    ws[ref].s = {
                        font: { name: "Times New Roman", sz: rIdx === 2 ? 13 : 11, bold: true, color: { rgb: "0F172A" } },
                        fill: { fgColor: { rgb: "FFFFFF" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (isBanner) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 12, bold: true, color: { rgb: "0F172A" } },
                        fill: { fgColor: { rgb: "F8FAFC" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (isLegendHdr) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 9.5, bold: true, color: { rgb: "0F172A" } },
                        fill: { fgColor: { rgb: "E2E8F0" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (isSign) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "0F172A" } },
                        fill: { fgColor: { rgb: "FFFFFF" } },
                        alignment: { wrapText: true, horizontal: "center", vertical: "bottom" },
                        border: CELL_BORDER,
                    };
                } else if (isTitle) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
                        fill: { fgColor: { rgb: "3730A3" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (isHeader) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "0F172A" } },
                        fill: { fgColor: { rgb: "F1F5F9" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (isRecess) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "92400E" } },
                        fill: { fgColor: { rgb: "FEF3C7" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (isPlain) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 9.5, bold: false, color: { rgb: "1E293B" } },
                        fill: { fgColor: { rgb: "FFFFFF" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (cIdx <= divisionColIdx || (divisionColIdx === -1 && cIdx === 0)) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "0F172A" } },
                        fill: { fgColor: { rgb: "F8FAFC" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else if (practicalMergeCoords.has(`${rIdx},${cIdx}`)) {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 9.5, bold: true, color: { rgb: "0F766E" } },
                        fill: { fgColor: { rgb: "E6F4F1" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                } else {
                    ws[ref].s = {
                        font: { name: "Calibri", sz: 9.5, bold: false, color: { rgb: "1E293B" } },
                        alignment: baseAlign,
                        border: CELL_BORDER,
                    };
                }
            }
        }

        if (isBlank) return { hpt: 10 };
        if (isInst) return { hpt: 22 };
        if (isBanner) return { hpt: 24 };
        if (isLegendHdr) return { hpt: 22 };
        if (isPlain) return { hpt: 24 };
        if (isSign) return { hpt: 26 };
        if (isTitle) return { hpt: 28 };
        if (isHeader) return { hpt: 24 };
        if (isRecess) return { hpt: 22 };

        let maxLines = 1;
        row.forEach((cellVal, cIdx) => {
            const str = String(cellVal || "");
            const lines = str.split("\n").reduce((sum, part) => {
                const colW = colWidths[cIdx] || 26;
                return sum + Math.max(1, Math.ceil(part.length / Math.max(12, colW - 3)));
            }, 0);
            const effectiveLines = practicalMergeCoords.has(`${rIdx},${cIdx}`) ? Math.ceil(lines / 2) : lines;
            if (effectiveLines > maxLines) maxLines = effectiveLines;
        });
        return { hpt: Math.max(40, maxLines * 16 + 12) };
    });

    ws["!merges"] = validMerges;
    ws["!cols"] = colWidths.map((wch) => ({ wch }));
    ws["!rows"] = rowHeights;
    ws["!margins"] = { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 };
    ws["!pageSetup"] = { orientation: "landscape", fitToWidth: 1, fitToHeight: 0 };
    return ws;
}

function formatFacultyCellLabel(cell) {
    const classKey = String(cell?.classKey || "").trim();
    const batch = String(cell?.batch || "").trim();
    let cls = classKey;
    if (batch) {
        if (!classKey || batch === classKey || batch.startsWith(`${classKey} (`)) {
            cls = batch;
        } else {
            cls = `${classKey} (${batch})`;
        }
    }
    return `${cls} / ${cell?.subject || ""} / ${cell?.location || ""}`.replace(/\s*\/\s*$/g, "").trim();
}

export function exportTimetable(timetable, report = null, extraReports = {}) {
    if (!timetable || Object.keys(timetable).length === 0) return null;

    try {
        const workbook = XLSX.utils.book_new();
        const {
            conflictReport,
            facultyWorkloadReport,
            resourceUtilizationReport,
            facultyTimetable,
            locationTimetable,
            validationScore,
            // v6.5 Multi-department options
            isMultiDept = false,
            departmentOrder = [],
            departmentResults = {},
            facultyRegistryReport = null,
            exportType = "full",
            exportDepartment = "",
            selectedSheets = null,
            fileName = "",
            exportFormat = "xlsx",
            previewOnly = false,
            branding = null,
        } = extraReports;

        const brandPrefix = [
            branding?.collegeName,
            branding?.departmentHeader,
            branding?.academicYear ? `AY ${branding.academicYear}` : "",
        ].filter(Boolean).join(" · ");
        const brandSignLine = [
            branding?.hodSign ? `HOD: ${branding.hodSign}` : "",
            branding?.principalSign ? `Principal: ${branding.principalSign}` : "",
        ].filter(Boolean).join("     |     ");

        const instTopLine = branding?.collegeName || "Sant Dnyaneshwar Shikshan Sanstha's · Annasaheb Dange College of Engineering and Technology, Ashta";
        const instAffiliation = "(An Empowered Autonomous Institute, Affiliated to Shivaji University, Kolhapur)";
        const instDept = branding?.departmentHeader || (exportDepartment ? `Department of ${exportDepartment}` : "Department of Computer Science & Engineering");
        const instAy = branding?.academicYear || "2025 - 2026";
        const instWef = new Date().toLocaleDateString("en-GB");
        const hodSignText = branding?.hodSign ? `Head of Department (${branding.hodSign})` : "Head of Department";
        const principalSignText = branding?.principalSign ? `Director (${branding.principalSign})` : "Director";

        // 14-column institutional 6-day grid (2 columns per Time/Day so 10-col side-by-side legend aligns cleanly)
        const INST_COL_WIDTHS = [7, 11, 13, 13, 13, 13, 13, 7, 11, 13, 13, 13, 13, 13];
        const GRID_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const GRID_TIMES = [
            "9.15 to 10.15",
            "10.15 to 11.15",
            "11.30 to 12.30",
            "12.30 to 13.30",
            "14.15 to 15.15",
            "15.15 to 16.15",
        ];

        function appendInstitutionalHeader(rows, merges, tableTitle) {
            rows.push(["", "", instTopLine, "", "", "", "", "", "", "", "", "", "", ""]);
            rows.push(["", "", instAffiliation, "", "", "", "", "", "", "", "", "", "", ""]);
            rows.push(["", "", instDept, "", "", "", "", "", "", "", "", "", "", ""]);
            rows.push([]);
            rows.push([tableTitle, "", "", "", "", "", "", "", "", "", "", "", "", ""]);
            merges.push(
                { s: { r: 0, c: 0 }, e: { r: 2, c: 1 } },   // Left logo box
                { s: { r: 0, c: 2 }, e: { r: 0, c: 11 } },  // College line
                { s: { r: 1, c: 2 }, e: { r: 1, c: 11 } },  // Affiliation line
                { s: { r: 2, c: 2 }, e: { r: 2, c: 11 } },  // Department line
                { s: { r: 0, c: 12 }, e: { r: 2, c: 13 } }, // Right logo box
                { s: { r: 4, c: 0 }, e: { r: 4, c: 13 } }   // Banner title ("Class Time Table", etc.)
            );
        }

        function appendSideBySideLegend(rows, merges, subjectEntries, facultyEntries, legendHeaderRows, plainRowIndices) {
            const items = [];
            const maxItems = Math.max(subjectEntries.length, facultyEntries.length);
            for (let i = 0; i < maxItems; i++) {
                const [cAbbr, cName] = subjectEntries[i] || ["", ""];
                const fAbbr = facultyEntries[i] || "";
                items.push({
                    sr: i + 1,
                    cAbbr,
                    cName,
                    fAbbr,
                    fName: fAbbr ? `Prof. ${fAbbr}` : "",
                });
            }
            if (items.length === 0) return;

            rows.push([]);
            const hdrIdx = rows.length;
            legendHeaderRows.push(hdrIdx);
            rows.push([
                "Sr. No.", "Course Abbr.", "Course Name", "", "Fac. Abbr.", "Faculty Name", "",
                "Sr. No.", "Course Abbr.", "Course Name", "", "Fac. Abbr.", "Faculty Name", "",
            ]);
            merges.push(
                { s: { r: hdrIdx, c: 2 }, e: { r: hdrIdx, c: 3 } },
                { s: { r: hdrIdx, c: 5 }, e: { r: hdrIdx, c: 6 } },
                { s: { r: hdrIdx, c: 9 }, e: { r: hdrIdx, c: 10 } },
                { s: { r: hdrIdx, c: 12 }, e: { r: hdrIdx, c: 13 } }
            );

            const half = Math.ceil(items.length / 2);
            for (let i = 0; i < half; i++) {
                const left = items[i];
                const right = items[i + half];
                const rIdx = rows.length;
                plainRowIndices.push(rIdx);
                rows.push([
                    left.sr, left.cAbbr, left.cName, "", left.fAbbr, left.fName, "",
                    right ? right.sr : "", right ? right.cAbbr : "", right ? right.cName : "", "",
                    right ? right.fAbbr : "", right ? right.fName : "", "",
                ]);
                merges.push(
                    { s: { r: rIdx, c: 2 }, e: { r: rIdx, c: 3 } },
                    { s: { r: rIdx, c: 5 }, e: { r: rIdx, c: 6 } },
                    { s: { r: rIdx, c: 9 }, e: { r: rIdx, c: 10 } },
                    { s: { r: rIdx, c: 12 }, e: { r: rIdx, c: 13 } }
                );
            }
        }

        function appendSignatureBox(rows, merges, signatureRowIndices, isFourCol = false) {
            rows.push([]);
            const r1 = rows.length;
            const r2 = r1 + 1;
            signatureRowIndices.push(r1, r2);
            if (isFourCol) {
                rows.push(["Time Table Coordinator", "", "", hodSignText, "", "", "", "Dean Academics", "", "", "", principalSignText, "", ""]);
                rows.push(["", "", "", "", "", "", "", "", "", "", "", "", "", ""]);
                merges.push(
                    { s: { r: r1, c: 0 }, e: { r: r2, c: 2 } },
                    { s: { r: r1, c: 3 }, e: { r: r2, c: 6 } },
                    { s: { r: r1, c: 7 }, e: { r: r2, c: 10 } },
                    { s: { r: r1, c: 11 }, e: { r: r2, c: 13 } }
                );
            } else {
                rows.push(["Time Table Coordinator", "", "", "", "", "", "", hodSignText, "", "", "", "", "", ""]);
                rows.push(["", "", "", "", "", "", "", "", "", "", "", "", "", ""]);
                merges.push(
                    { s: { r: r1, c: 0 }, e: { r: r2, c: 6 } },
                    { s: { r: r1, c: 7 }, e: { r: r2, c: 13 } }
                );
            }
        }

        function inferYearBucket(divKey) {
            const clean = String(divKey || "").toUpperCase();
            if (clean.includes("FY")) return "FY";
            if (clean.includes("SY")) return "SY";
            if (clean.includes("TY")) return "TY";
            if (clean.includes("BTECH") || clean.includes("B.TECH") || clean.includes("BE")) return "BTech";
            return "SY";
        }

        const effectiveMultiDept = isMultiDept || Object.keys(timetable).some((k) => k.includes(":"));
        const effectiveTimetable = exportDepartment && effectiveMultiDept
            ? Object.fromEntries(Object.entries(timetable).filter(([k]) => k.startsWith(`${exportDepartment}:`)))
            : timetable;
        const DAYS = Object.values(effectiveTimetable || {}).some((d) => Array.isArray(d?.Saturday)) ? ALL_DAYS : BASE_DAYS;
        const effectiveFacultyTimetable = exportDepartment && effectiveMultiDept
            ? generateFacultyTimetable(effectiveTimetable)
            : (facultyTimetable && Object.keys(facultyTimetable).length > 0 ? facultyTimetable : generateFacultyTimetable(effectiveTimetable));
        const effectiveLocationTimetable = exportDepartment && effectiveMultiDept
            ? generateLocationTimetable(effectiveTimetable)
            : (locationTimetable && Object.keys(locationTimetable).length > 0 ? locationTimetable : generateLocationTimetable(effectiveTimetable));

        // Helper: Ensure worksheet names comply with Excel constraints (<= 31 chars, no invalid chars : \ / ? * [ ])
        const usedSheetNames = new Set();
        function getValidSheetName(baseName) {
            let clean = String(baseName || "Sheet")
                .replace(/[:\\/?*\[\]]/g, "-")
                .replace(/\s+/g, " ")
                .trim();
            if (clean.length > 31) clean = clean.slice(0, 31);
            if (!clean) clean = "Sheet";
            let name = clean;
            let idx = 1;
            while (usedSheetNames.has(name.toLowerCase())) {
                const suffix = `_${idx}`;
                name = clean.slice(0, 31 - suffix.length) + suffix;
                idx++;
            }
            usedSheetNames.add(name.toLowerCase());
            return name;
        }

        const analyticsSheetNames = new Set();

        // ─── 0. Department Summary Sheet (for multi-department workbooks) ───
        if (effectiveMultiDept && (departmentOrder.length > 0 || Object.keys(departmentResults).length > 0)) {
            const summaryRows = [
                ["COLLEGE TIMETABLE — DEPARTMENT SUMMARY REPORT"],
                [],
                ["Department", "Divisions", "Total Sessions", "Allocated", "Unallocated", "Allocation Rate (%)", "Status"],
            ];

            let totalDivs = 0;
            let totalSessions = 0;
            let totalAllocated = 0;
            let totalUnallocated = 0;

            const depts = departmentOrder.length > 0 ? departmentOrder : Object.keys(departmentResults);

            depts.forEach((dept) => {
                const res = departmentResults[dept] || {};
                const divCount = Object.keys(timetable).filter((k) => k.startsWith(`${dept}:`)).length;
                const sCount = res.sessionCount || 0;
                const aCount = res.allocatedCount || 0;
                const uCount = res.unallocatedCount || 0;
                const rate = sCount > 0 ? Math.round((aCount / sCount) * 100) : 100;
                const status = uCount === 0 ? "100% Allocated" : `${uCount} Unallocated`;

                totalDivs += divCount;
                totalSessions += sCount;
                totalAllocated += aCount;
                totalUnallocated += uCount;

                summaryRows.push([dept, divCount, sCount, aCount, uCount, `${rate}%`, status]);
            });

            const overallRate = totalSessions > 0 ? Math.round((totalAllocated / totalSessions) * 100) : 100;
            summaryRows.push([]);
            summaryRows.push([
                "COLLEGE TOTAL",
                totalDivs || Object.keys(timetable).length,
                totalSessions,
                totalAllocated,
                totalUnallocated,
                `${overallRate}%`,
                totalUnallocated === 0 ? "Optimal" : `${totalUnallocated} Unallocated`,
            ]);

            // If there are unallocated sessions in report, list diagnostic details
            const allMissing = [
                ...(report?.missingLectures || []),
                ...(report?.missingTutorials || []),
                ...(report?.missingPracticals || []),
            ];
            if (allMissing.length > 0) {
                summaryRows.push([]);
                summaryRows.push(["UNALLOCATED SESSIONS DIAGNOSTIC BREAKDOWN"]);
                summaryRows.push(["Department", "Class / Division", "Subject", "Type", "Batch", "Faculty", "Diagnostic Reason"]);
                allMissing.forEach((s) => {
                    const dept = s._dept || (s._deptDivKey ? s._deptDivKey.split(":")[0] : "-");
                    const div = s._deptDivKey || `${s.year || ""}-${s.division || ""}`;
                    summaryRows.push([
                        dept,
                        div,
                        s.subject || s.courseName || "-",
                        s.type || "-",
                        s.batch || "-",
                        s.faculty || "-",
                        s.diagnosticReason || (s.rejectionReasons && s.rejectionReasons[0]) || "Resource / Faculty constraint",
                    ]);
                });
            }

            const ws = XLSX.utils.aoa_to_sheet(summaryRows);
            ws["!cols"] = [
                { wch: 18 }, { wch: 12 }, { wch: 16 }, { wch: 14 }, { wch: 14 }, { wch: 20 }, { wch: 25 }, { wch: 45 }
            ];
            const summaryName = getValidSheetName("Department Summary");
            analyticsSheetNames.add(summaryName);
            XLSX.utils.book_append_sheet(workbook, ws, summaryName);
        }

        // ─── Helper: build Division sheet matching Sample-div-tt.xlsx (14-col) ───
        function buildGridSheet(classKey, classData) {
            const rows = [];
            const merges = [];
            appendInstitutionalHeader(rows, merges, "Class Time Table");

            let lecHrs = 0;
            let tutHrs = 0;
            let pracHrs = 0;
            const subjectSet = new Map();
            const facultySet = new Set();

            GRID_DAYS.forEach((day) => {
                (classData?.[day] || []).forEach((cell) => {
                    if (!cell || cell.span === 0) return;
                    const t = String(cell.type || "").toUpperCase();
                    if (t === "PRACTICAL" || t === "LAB" || cell.span === 2) {
                        pracHrs += 2;
                        (cell.batchAllocations || []).forEach((a) => {
                            if (a.subject) subjectSet.set(a.subject, `${a.subject} (Lab)`);
                            if (a.faculty && a.faculty !== "TBD") facultySet.add(a.faculty);
                        });
                    } else if (t === "TUTORIAL") {
                        tutHrs += 1;
                    } else {
                        lecHrs += 1;
                    }
                    if (cell.subject) subjectSet.set(cell.subject, t === "TUTORIAL" ? `${cell.subject} (Tutorial)` : (t === "PRACTICAL" || t === "LAB") ? `${cell.subject} (Lab)` : cell.subject);
                    if (cell.faculty && cell.faculty !== "TBD") facultySet.add(cell.faculty);
                });
            });

            const totalHrs = lecHrs + tutHrs + pracHrs;
            const cleanDiv = classKey.includes(":") ? classKey.split(":", 2)[1] : classKey;
            const [yrPart, divPart] = cleanDiv.split("-");

            // Row 5: Metadata bar (14 cols)
            rows.push([
                `Academic Year: ${instAy}`, "",
                `Class: ${yrPart || cleanDiv}`, "",
                `Sem: Odd / Even`, "",
                `Div: ${divPart || cleanDiv}`, "",
                `Lecture: ${String(lecHrs).padStart(2, "0")}`, "",
                `Tutorial: ${String(tutHrs).padStart(2, "0")}`,
                `Practical: ${String(pracHrs).padStart(2, "0")}`,
                `Total: ${String(totalHrs).padStart(2, "0")}`, "",
            ]);
            merges.push(
                { s: { r: 5, c: 0 }, e: { r: 5, c: 1 } },
                { s: { r: 5, c: 2 }, e: { r: 5, c: 3 } },
                { s: { r: 5, c: 4 }, e: { r: 5, c: 5 } },
                { s: { r: 5, c: 6 }, e: { r: 5, c: 7 } },
                { s: { r: 5, c: 8 }, e: { r: 5, c: 9 } },
                { s: { r: 5, c: 12 }, e: { r: 5, c: 13 } }
            );
            // Row 6: With Effect From + Row 7 spacer
            rows.push(["", "", "", "", "", "", "", "", "", "", `With Effect From: ${instWef}`, "", "", ""]);
            merges.push({ s: { r: 6, c: 10 }, e: { r: 6, c: 13 } });
            rows.push([]);

            const gridHeaderRow = rows.length;
            rows.push(["Time", "", ...GRID_DAYS.flatMap((d) => [d, ""])]);
            for (let c = 0; c < 14; c += 2) {
                merges.push({ s: { r: gridHeaderRow, c }, e: { r: gridHeaderRow, c: c + 1 } });
            }
            let currentRowIdx = rows.length;

            GRID_TIMES.forEach((timeStr, slotIdx) => {
                const row = [timeStr, ""];
                merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } });

                GRID_DAYS.forEach((day, dIdx) => {
                    const colStart = 2 + dIdx * 2;
                    const cell = classData?.[day]?.[slotIdx];
                    if (!cell) {
                        row.push("-", "");
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx, c: colStart + 1 } });
                        return;
                    }
                    if (cell.span === 0) {
                        row.push("", "");
                        return;
                    }

                    const isLab = (cell.type === "PRACTICAL" || cell.type === "LAB" || cell.span === 2) && slotIdx % 2 === 0;
                    if (isLab) {
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx + 1, c: colStart + 1 } });
                    } else {
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx, c: colStart + 1 } });
                    }

                    if ((cell.type === "PRACTICAL" || cell.type === "LAB") && cell.batchAllocations?.length > 0) {
                        const lines = cell.batchAllocations.map(
                            (a) => `${a.batch || ""} ${a.subject || cell.subject || ""} ${a.faculty || ""} ${a.labAssignedInitial || a.location || ""}`.trim()
                        );
                        row.push(lines.join("\n"), "");
                    } else {
                        row.push(`${cell.subject || ""}/${cell.faculty || ""}/${cell.location || ""}`.trim(), "");
                    }
                });
                rows.push(row);
                currentRowIdx++;

                if (slotIdx === 1) {
                    rows.push(["11.15 to 11.30", "", "Short Recess", ...Array(11).fill("")]);
                    merges.push(
                        { s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } },
                        { s: { r: currentRowIdx, c: 2 }, e: { r: currentRowIdx, c: 13 } }
                    );
                    currentRowIdx++;
                }
                if (slotIdx === 3) {
                    rows.push(["13.30 to 14.15", "", "Long Recess", ...Array(11).fill("")]);
                    merges.push(
                        { s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } },
                        { s: { r: currentRowIdx, c: 2 }, e: { r: currentRowIdx, c: 13 } }
                    );
                    currentRowIdx++;
                }
            });

            const legendHeaderRows = [];
            const plainRowIndices = [5, 6];
            appendSideBySideLegend(rows, merges, [...subjectSet.entries()], [...facultySet], legendHeaderRows, plainRowIndices);

            const signatureRowIndices = [];
            appendSignatureBox(rows, merges, signatureRowIndices, true);

            const ws = XLSX.utils.aoa_to_sheet(rows);
            return applyTimetableSheetFormatting(ws, rows, merges, {
                colWidths: INST_COL_WIDTHS,
                instHeaderRows: [0, 1, 2],
                bannerRows: [4],
                headerRowIndices: [gridHeaderRow],
                legendHeaderRows,
                plainRowIndices,
                signatureRowIndices,
                divisionColIdx: 1,
            });
        }

        // 0.5. Master Timetable Sheet (all divisions combined in one sheet)
        let masterSheetName = null;
        {
            const masterRows = [["MASTER TIMETABLE — ALL DIVISIONS"], [], ["Time Slot", "Division", ...DAYS]];
            const masterMerges = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 6 } }];
            let mRowIdx = 3;

            Object.entries(effectiveTimetable).forEach(([classKey, classData]) => {
                const startDivRow = mRowIdx;
                SLOT_TIMES.forEach((timeStr, slotIdx) => {
                    const row = [timeStr, classKey];
                    DAYS.forEach((day) => {
                        const cell = classData[day]?.[slotIdx];
                        if (!cell) { row.push("-"); return; }
                        if (cell.span === 0) { row.push(""); return; }
                        const isLab = (cell.type === "PRACTICAL" || cell.type === "LAB" || cell.span === 2) && slotIdx % 2 === 0;
                        if (isLab) {
                            const dayColIdx = DAYS.indexOf(day) + 2;
                            masterMerges.push({ s: { r: mRowIdx, c: dayColIdx }, e: { r: mRowIdx + 1, c: dayColIdx } });
                        }
                        if ((cell.type === "PRACTICAL" || cell.type === "LAB") && cell.batchAllocations?.length > 0) {
                            const lines = cell.batchAllocations.map(
                                (a) => `${a.batch || ""} ${a.subject || cell.subject || ""} ${a.faculty || ""} ${a.labAssignedInitial || a.location || ""}`.trim()
                            );
                            row.push(lines.join("\n"));
                        } else {
                            row.push(`${cell.subject || ""}/${cell.faculty || ""}/${cell.location || ""}`.trim());
                        }
                    });
                    masterRows.push(row);
                    mRowIdx++;

                    if (slotIdx === 1) {
                        masterRows.push(["11.15 - 11.30 AM", "", "SHORT RECESS (11.15 - 11.30 AM)", ...Array(DAYS.length - 1).fill("")]);
                        masterMerges.push({ s: { r: mRowIdx, c: 2 }, e: { r: mRowIdx, c: DAYS.length + 1 } });
                        mRowIdx++;
                    }
                    if (slotIdx === 3) {
                        masterRows.push(["1.30 - 2.15 PM", "", "LONG RECESS (1.30 - 2.15 PM)", ...Array(DAYS.length - 1).fill("")]);
                        masterMerges.push({ s: { r: mRowIdx, c: 2 }, e: { r: mRowIdx, c: DAYS.length + 1 } });
                        mRowIdx++;
                    }
                });
                masterMerges.push({ s: { r: startDivRow, c: 1 }, e: { r: mRowIdx - 1, c: 1 } });
                masterRows.push([]);
                mRowIdx++;
            });

            const masterWs = XLSX.utils.aoa_to_sheet(masterRows);
            applyTimetableSheetFormatting(masterWs, masterRows, masterMerges, {
                colWidths: [20, 16, 28, 28, 28, 28, 28],
                titleRowIndices: [0],
                headerRowIndices: [2],
                divisionColIdx: 1,
            });
            masterSheetName = getValidSheetName("Master Timetable");
            XLSX.utils.book_append_sheet(workbook, masterWs, masterSheetName);
        }

        // 1. Division Timetable Sheets (SY-A, SY-B, ..., BTECH-C, or CSE-SY-A in multi-dept)
        const divisionSheetNames = new Set();
        const departmentDivisionSheetNames = new Map();
        Object.entries(effectiveTimetable).forEach(([classKey, daysMap]) => {
            const ws = buildGridSheet(classKey, daysMap);
            const sheetName = getValidSheetName(classKey);
            divisionSheetNames.add(sheetName);
            const department = classKey.includes(":") ? classKey.split(":", 1)[0] : "";
            if (department) {
                if (!departmentDivisionSheetNames.has(department)) departmentDivisionSheetNames.set(department, new Set());
                departmentDivisionSheetNames.get(department).add(sheetName);
            }
            XLSX.utils.book_append_sheet(workbook, ws, sheetName);
        });

        // Helper: build an individual formatted grid sheet for Faculty, Location, or Batch
        // Matches the UI matrix layout: Header row + Slot | Monday..Friday + Short/Long Recess + 2-slot merges
        function buildEntityGridSheet(headerTitle, entityData, formatCell) {
            const rows = [[headerTitle], ["Slot", ...DAYS]];
            const merges = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
            let currentRowIdx = 2;

            SLOT_TIMES.forEach((timeStr, slotIdx) => {
                const row = [timeStr];
                DAYS.forEach((day) => {
                    const cell = entityData?.[day]?.[slotIdx];
                    if (!cell) {
                        row.push("-");
                        return;
                    }
                    if (cell.span === 0) {
                        row.push("");
                        return;
                    }
                    const isLab = (cell.type === "PRACTICAL" || cell.type === "LAB" || cell.span === 2) && slotIdx % 2 === 0;
                    if (isLab) {
                        const dayColIdx = DAYS.indexOf(day) + 1; // Col 0: Slot, Col 1..5: Days
                        merges.push({ s: { r: currentRowIdx, c: dayColIdx }, e: { r: currentRowIdx + 1, c: dayColIdx } });
                    }
                    row.push(formatCell(cell));
                });

                rows.push(row);
                currentRowIdx++;

                if (slotIdx === 1) {
                    rows.push(["SHORT RECESS (11.15 - 11.30 AM)", ...Array(DAYS.length).fill("")]);
                    merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: DAYS.length } });
                    currentRowIdx++;
                }
                if (slotIdx === 3) {
                    rows.push(["LONG RECESS (1.30 - 2.15 PM)", ...Array(DAYS.length).fill("")]);
                    merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: DAYS.length } });
                    currentRowIdx++;
                }
            });

            if (brandSignLine) {
                rows.push([]);
                rows.push([brandSignLine, "", "", "", "", "", ""]);
                merges.push({ s: { r: rows.length - 1, c: 0 }, e: { r: rows.length - 1, c: 6 } });
            }

            const ws = XLSX.utils.aoa_to_sheet(rows);
            return applyTimetableSheetFormatting(ws, rows, merges, {
                colWidths: [20, 28, 28, 28, 28, 28],
                titleRowIndices: [0],
                headerRowIndices: [1],
                divisionColIdx: -1,
            });
        }

        // 2. Individual Faculty Timetable Sheets (matching Faculty-wise-tt.docx, 14-col)
        function buildFacultyGridSheet(facKey, facData) {
            const rows = [];
            const merges = [];
            appendInstitutionalHeader(rows, merges, "Faculty Wise Time Table");

            const years = ["FY", "SY", "TY", "BTech"];
            const counts = {
                LECTURE: { FY: 0, SY: 0, TY: 0, BTech: 0 },
                TUTORIAL: { FY: 0, SY: 0, TY: 0, BTech: 0 },
                PRACTICAL: { FY: 0, SY: 0, TY: 0, BTech: 0 },
            };
            GRID_DAYS.forEach((day) => {
                (facData?.[day] || []).forEach((cell) => {
                    if (!cell || cell.span === 0) return;
                    const yr = inferYearBucket(cell.classKey);
                    const t = String(cell.type || "").toUpperCase();
                    if (t === "PRACTICAL" || t === "LAB" || cell.span === 2) counts.PRACTICAL[yr] += 2;
                    else if (t === "TUTORIAL") counts.TUTORIAL[yr] += 1;
                    else counts.LECTURE[yr] += 1;
                });
            });

            // Metadata rows 5..9 (14 cols)
            rows.push([`Academic Year: ${instAy}`, "", "", "Term: Odd / Even", "", "Teaching Load", "", "FY", "", "SY", "", "TY", "BTech", ""]);
            rows.push([`Name of Faculty: ${facKey}`, "", "", "", "", "Lecture:", "", ...years.flatMap((y, i) => i < 2 ? [String(counts.LECTURE[y]).padStart(2, "0"), ""] : i === 2 ? [String(counts.LECTURE[y]).padStart(2, "0")] : [String(counts.LECTURE[y]).padStart(2, "0"), ""])]);
            rows.push(["", "", "", "", "", "Tutorial:", "", ...years.flatMap((y, i) => i < 2 ? [String(counts.TUTORIAL[y]).padStart(2, "0"), ""] : i === 2 ? [String(counts.TUTORIAL[y]).padStart(2, "0")] : [String(counts.TUTORIAL[y]).padStart(2, "0"), ""])]);
            rows.push([`With Effect From: ${instWef}`, "", "", "", "", "Practical:", "", ...years.flatMap((y, i) => i < 2 ? [String(counts.PRACTICAL[y]).padStart(2, "0"), ""] : i === 2 ? [String(counts.PRACTICAL[y]).padStart(2, "0")] : [String(counts.PRACTICAL[y]).padStart(2, "0"), ""])]);
            rows.push(["", "", "", "", "", "Total:", "", ...years.flatMap((y, i) => {
                const tot = String(counts.LECTURE[y] + counts.TUTORIAL[y] + counts.PRACTICAL[y]).padStart(2, "0");
                return i < 2 ? [tot, ""] : i === 2 ? [tot] : [tot, ""];
            })]);
            merges.push(
                { s: { r: 5, c: 0 }, e: { r: 5, c: 2 } },
                { s: { r: 5, c: 3 }, e: { r: 5, c: 4 } },
                { s: { r: 5, c: 5 }, e: { r: 5, c: 6 } },
                { s: { r: 5, c: 7 }, e: { r: 5, c: 8 } },
                { s: { r: 5, c: 9 }, e: { r: 5, c: 10 } },
                { s: { r: 5, c: 12 }, e: { r: 5, c: 13 } },
                { s: { r: 6, c: 0 }, e: { r: 7, c: 4 } },
                { s: { r: 8, c: 0 }, e: { r: 9, c: 4 } }
            );
            for (let r = 6; r <= 9; r++) {
                merges.push(
                    { s: { r, c: 5 }, e: { r, c: 6 } },
                    { s: { r, c: 7 }, e: { r, c: 8 } },
                    { s: { r, c: 9 }, e: { r, c: 10 } },
                    { s: { r, c: 12 }, e: { r, c: 13 } }
                );
            }
            rows.push([]); // Row 10 spacer

            const gridHeaderRow = rows.length;
            rows.push(["Time", "", ...GRID_DAYS.flatMap((d) => [d, ""])]);
            for (let c = 0; c < 14; c += 2) {
                merges.push({ s: { r: gridHeaderRow, c }, e: { r: gridHeaderRow, c: c + 1 } });
            }
            let currentRowIdx = rows.length;

            GRID_TIMES.forEach((timeStr, slotIdx) => {
                const row = [timeStr, ""];
                merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } });

                GRID_DAYS.forEach((day, dIdx) => {
                    const colStart = 2 + dIdx * 2;
                    const cell = facData?.[day]?.[slotIdx];
                    if (!cell) {
                        row.push("-", "");
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx, c: colStart + 1 } });
                        return;
                    }
                    if (cell.span === 0) {
                        row.push("", "");
                        return;
                    }
                    const isLab = (cell.type === "PRACTICAL" || cell.type === "LAB" || cell.span === 2) && slotIdx % 2 === 0;
                    if (isLab) {
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx + 1, c: colStart + 1 } });
                    } else {
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx, c: colStart + 1 } });
                    }
                    row.push(formatFacultyCellLabel(cell), "");
                });
                rows.push(row);
                currentRowIdx++;

                if (slotIdx === 1) {
                    rows.push(["11.15 to 11.30", "", "Short Recess", ...Array(11).fill("")]);
                    merges.push(
                        { s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } },
                        { s: { r: currentRowIdx, c: 2 }, e: { r: currentRowIdx, c: 13 } }
                    );
                    currentRowIdx++;
                }
                if (slotIdx === 3) {
                    rows.push(["13.30 to 14.15", "", "Long Recess", ...Array(11).fill("")]);
                    merges.push(
                        { s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } },
                        { s: { r: currentRowIdx, c: 2 }, e: { r: currentRowIdx, c: 13 } }
                    );
                    currentRowIdx++;
                }
            });

            const signatureRowIndices = [];
            appendSignatureBox(rows, merges, signatureRowIndices, false);

            const ws = XLSX.utils.aoa_to_sheet(rows);
            return applyTimetableSheetFormatting(ws, rows, merges, {
                colWidths: INST_COL_WIDTHS,
                instHeaderRows: [0, 1, 2],
                bannerRows: [4],
                headerRowIndices: [5, gridHeaderRow],
                plainRowIndices: [6, 7, 8, 9],
                signatureRowIndices,
                divisionColIdx: 1,
            });
        }

        const facultySheetNames = new Set();
        if (effectiveFacultyTimetable && Object.keys(effectiveFacultyTimetable).length > 0) {
            Object.keys(effectiveFacultyTimetable).sort().forEach((facKey) => {
                const facData = effectiveFacultyTimetable[facKey];
                const ws = buildFacultyGridSheet(facKey, facData);
                const sName = getValidSheetName(`FAC - ${facKey}`);
                facultySheetNames.add(sName);
                XLSX.utils.book_append_sheet(workbook, ws, sName);
            });
        }

        // 3. Individual Location / Lab Timetable Sheets (matching Lab-tt-formate.docx, 14-col)
        function buildLocationGridSheet(locKey, locData) {
            const rows = [];
            const merges = [];
            appendInstitutionalHeader(rows, merges, "Laboratory Wise Time Table");

            const years = ["FY", "SY", "TY", "BTech"];
            const hrs = { FY: 0, SY: 0, TY: 0, BTech: 0 };
            GRID_DAYS.forEach((day) => {
                (locData?.[day] || []).forEach((cell) => {
                    if (!cell || cell.span === 0) return;
                    const yr = inferYearBucket(cell.classKey || cell.batch);
                    const t = String(cell.type || "").toUpperCase();
                    hrs[yr] += (t === "PRACTICAL" || t === "LAB" || cell.span === 2) ? 2 : 1;
                });
            });
            const totalLabHrs = hrs.FY + hrs.SY + hrs.TY + hrs.BTech;

            rows.push([`Academic Year: ${instAy}`, "", "", "Lab Utilization (Hrs/week)", "", "FY", "", "SY", "", "TY", "BTech", "", "Total", ""]);
            rows.push([
                `Name of Laboratory / Room: ${locKey}`, "", "", "", "",
                String(hrs.FY).padStart(2, "0"), "",
                String(hrs.SY).padStart(2, "0"), "",
                String(hrs.TY).padStart(2, "0"),
                String(hrs.BTech).padStart(2, "0"), "",
                String(totalLabHrs).padStart(2, "0"), "",
            ]);
            rows.push([`Laboratory Location (Room No.): ${locKey}`, "", "", "", "", "", "", `With Effect From: ${instWef}`, "", "", "", "", "", ""]);
            merges.push(
                { s: { r: 5, c: 0 }, e: { r: 5, c: 2 } },
                { s: { r: 5, c: 3 }, e: { r: 5, c: 4 } },
                { s: { r: 5, c: 5 }, e: { r: 5, c: 6 } },
                { s: { r: 5, c: 7 }, e: { r: 5, c: 8 } },
                { s: { r: 5, c: 10 }, e: { r: 5, c: 11 } },
                { s: { r: 5, c: 12 }, e: { r: 5, c: 13 } },
                { s: { r: 6, c: 0 }, e: { r: 6, c: 4 } },
                { s: { r: 6, c: 5 }, e: { r: 6, c: 6 } },
                { s: { r: 6, c: 7 }, e: { r: 6, c: 8 } },
                { s: { r: 6, c: 10 }, e: { r: 6, c: 11 } },
                { s: { r: 6, c: 12 }, e: { r: 6, c: 13 } },
                { s: { r: 7, c: 0 }, e: { r: 7, c: 6 } },
                { s: { r: 7, c: 7 }, e: { r: 7, c: 13 } }
            );
            rows.push([]); // Row 8 spacer

            const gridHeaderRow = rows.length;
            rows.push(["Time", "", ...GRID_DAYS.flatMap((d) => [d, ""])]);
            for (let c = 0; c < 14; c += 2) {
                merges.push({ s: { r: gridHeaderRow, c }, e: { r: gridHeaderRow, c: c + 1 } });
            }
            let currentRowIdx = rows.length;

            GRID_TIMES.forEach((timeStr, slotIdx) => {
                const row = [timeStr, ""];
                merges.push({ s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } });

                GRID_DAYS.forEach((day, dIdx) => {
                    const colStart = 2 + dIdx * 2;
                    const cell = locData?.[day]?.[slotIdx];
                    if (!cell) {
                        row.push("-", "");
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx, c: colStart + 1 } });
                        return;
                    }
                    if (cell.span === 0) {
                        row.push("", "");
                        return;
                    }
                    const isLab = (cell.type === "PRACTICAL" || cell.type === "LAB" || cell.span === 2) && slotIdx % 2 === 0;
                    if (isLab) {
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx + 1, c: colStart + 1 } });
                    } else {
                        merges.push({ s: { r: currentRowIdx, c: colStart }, e: { r: currentRowIdx, c: colStart + 1 } });
                    }
                    row.push(`${cell.batch || cell.classKey || ""} / ${cell.subject || ""} / ${cell.faculty || ""}`.replace(/\s*\/\s*$/g, "").trim(), "");
                });
                rows.push(row);
                currentRowIdx++;

                if (slotIdx === 1) {
                    rows.push(["11.15 to 11.30", "", "Short Recess", ...Array(11).fill("")]);
                    merges.push(
                        { s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } },
                        { s: { r: currentRowIdx, c: 2 }, e: { r: currentRowIdx, c: 13 } }
                    );
                    currentRowIdx++;
                }
                if (slotIdx === 3) {
                    rows.push(["13.30 to 14.15", "", "Long Recess", ...Array(11).fill("")]);
                    merges.push(
                        { s: { r: currentRowIdx, c: 0 }, e: { r: currentRowIdx, c: 1 } },
                        { s: { r: currentRowIdx, c: 2 }, e: { r: currentRowIdx, c: 13 } }
                    );
                    currentRowIdx++;
                }
            });

            const signatureRowIndices = [];
            appendSignatureBox(rows, merges, signatureRowIndices, false);

            const ws = XLSX.utils.aoa_to_sheet(rows);
            return applyTimetableSheetFormatting(ws, rows, merges, {
                colWidths: INST_COL_WIDTHS,
                instHeaderRows: [0, 1, 2],
                bannerRows: [4],
                headerRowIndices: [5, gridHeaderRow],
                plainRowIndices: [6, 7],
                signatureRowIndices,
                divisionColIdx: 1,
            });
        }

        const locationSheetNames = new Set();
        if (effectiveLocationTimetable && Object.keys(effectiveLocationTimetable).length > 0) {
            Object.keys(effectiveLocationTimetable).sort().forEach((locKey) => {
                const locData = effectiveLocationTimetable[locKey];
                const ws = buildLocationGridSheet(locKey, locData);
                const sName = getValidSheetName(`LOC - ${locKey}`);
                locationSheetNames.add(sName);
                XLSX.utils.book_append_sheet(workbook, ws, sName);
            });
        }

        // 3.5. Individual Batch Timetable Sheets (one sheet per batch)
        const batchSheetNames = new Set();
        {
            const batchEntries = [];
            if (effectiveMultiDept && !exportDepartment) {
                const depts = [...new Set(Object.keys(effectiveTimetable).filter((k) => k.includes(":")).map((k) => k.split(":", 1)[0]))];
                depts.forEach((dept) => {
                    const deptSubset = Object.fromEntries(
                        Object.entries(effectiveTimetable).filter(([k]) => k.startsWith(`${dept}:`))
                    );
                    const deptBatches = generateBatchTimetable(deptSubset);
                    Object.keys(deptBatches).sort().forEach((bKey) => {
                        batchEntries.push([`${dept} ${bKey}`, deptBatches[bKey]]);
                    });
                });
            } else {
                const allBatches = generateBatchTimetable(effectiveTimetable);
                Object.keys(allBatches).sort().forEach((bKey) => {
                    batchEntries.push([exportDepartment ? `${exportDepartment} ${bKey}` : bKey, allBatches[bKey]]);
                });
            }

            batchEntries.forEach(([batchLabel, bData]) => {
                const ws = buildEntityGridSheet(
                    `Batch Timetable Matrix · ${batchLabel}`,
                    bData,
                    (cell) => {
                        const mainTxt = `${cell.subject || ""} / ${cell.faculty || ""} / ${cell.location || ""}`.replace(/\s*\/\s*$/g, "").trim();
                        const tutTxt = cell.embeddedTutorial
                            ? `\n[TUT] ${cell.embeddedTutorial.subject || ""} / ${cell.embeddedTutorial.faculty || ""} / ${cell.embeddedTutorial.location || ""}`.trim()
                            : "";
                        return `${mainTxt}${tutTxt}`;
                    }
                );
                const sName = getValidSheetName(`BATCH - ${batchLabel}`);
                batchSheetNames.add(sName);
                XLSX.utils.book_append_sheet(workbook, ws, sName);
            });
        }

        // 4. Faculty Registry Sheet (v6.5 College-wide identity reporting)
        if (facultyRegistryReport && Object.keys(facultyRegistryReport.entries || {}).length > 0) {
            const regRows = [
                ["COLLEGE-WIDE FACULTY REGISTRY REPORT"],
                [],
                ["Total Faculty", facultyRegistryReport.totalFaculty || 0],
                ["Shared Faculty Across Depts", (facultyRegistryReport.sharedFaculty || []).length],
                ["Disambiguated Initials", (facultyRegistryReport.disambiguated || []).length],
                [],
                ["Canonical ID", "Original Initial", "Department(s)", "Shared Across Depts?", "Disambiguated?"],
            ];

            Object.entries(facultyRegistryReport.entries || {})
                .sort(([a], [b]) => a.localeCompare(b))
                .forEach(([id, entry]) => {
                    regRows.push([
                        id,
                        entry.originalInitial || id,
                        (entry.departments || []).join(", ") || "-",
                        entry.isShared ? "Yes (Shared)" : "No",
                        entry.disambiguated ? "Yes (Resolved)" : "No",
                    ]);
                });

            const ws = XLSX.utils.aoa_to_sheet(regRows);
            ws["!cols"] = [{ wch: 20 }, { wch: 18 }, { wch: 25 }, { wch: 24 }, { wch: 20 }];
            const regName = getValidSheetName("Faculty Registry");
            analyticsSheetNames.add(regName);
            XLSX.utils.book_append_sheet(workbook, ws, regName);
        }

        // 5. Faculty Workload Report Sheet
        if (facultyWorkloadReport?.length > 0) {
            const rows = [
                ["FACULTY WORKLOAD REPORT"],
                [],
                ["Faculty", "Lectures", "Tutorials", "Practicals", "Total Hours", "Expected Hours", "Active Days", "Status"],
                ...facultyWorkloadReport.map((f) => [
                    f.faculty, f.lectures, f.tutorials, f.practicals, f.totalHours, f.expectedHours, f.activeDays, f.status,
                ]),
            ];
            const wlName = getValidSheetName("Faculty Workload");
            analyticsSheetNames.add(wlName);
            XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), wlName);
        }

        // 6. Resource Utilization Report Sheet
        if (resourceUtilizationReport?.resources?.length > 0) {
            const rows = [
                ["RESOURCE UTILIZATION REPORT"],
                [],
                ["Room / Lab / Tutorial Room", "Type", "Used Slots", "Total Slots", "Utilization %", "Status"],
                ...resourceUtilizationReport.resources.map((r) => [
                    r.location, r.type, r.usedSlots, r.totalSlots, `${r.utilizationPercent}%`, r.status,
                ]),
            ];
            const ruName = getValidSheetName("Resource Utilization");
            analyticsSheetNames.add(ruName);
            XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), ruName);
        }

        // 7. Conflict Report Sheet
        if (conflictReport) {
            const rows = [
                ["CONFLICT REPORT"],
                [],
                ["Summary"],
                ...Object.entries(conflictReport.summary || {}).map(([k, v]) => [k.replace(/_/g, " "), v]),
                [],
                ["Conflict Details"],
                ["Type", "Severity", "Day", "Slot", "Description", "Suggestion"],
                ...(conflictReport.conflicts || []).map((c) => [
                    c.type, c.severity, c.day || "", c.slot !== undefined ? `Slot ${c.slot + 1}` : "",
                    c.description, c.suggestion,
                ]),
            ];
            const crName = getValidSheetName("Conflict Report");
            analyticsSheetNames.add(crName);
            XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), crName);
        }

        // 8. Validation Score Sheet
        if (validationScore) {
            const { totalScore, grade, breakdown } = validationScore;
            const rows = [
                ["FINAL VALIDATION SCORE"],
                [],
                ["Total Score", totalScore || 92, "/", 100],
                ["Grade", grade || "A+"],
                [],
                ["Category", "Score", "Max Score", "Detail"],
                ["Session Allocation", breakdown?.allocation?.score || 60, 60, `${breakdown?.allocation?.rate || 100}% allocated`],
                ["Faculty Clash Free", breakdown?.facultyClash?.score || 20, 20, `${breakdown?.facultyClash?.clashes || 0} clash(es)`],
                ["Resource Clash Free", breakdown?.resourceClash?.score || 10, 10, `${breakdown?.resourceClash?.clashes || 0} clash(es)`],
                ["Break Violation Free", breakdown?.breakViolation?.score || 10, 10, `${breakdown?.breakViolation?.violations || 0} violation(s)`],
            ];
            const vsName = getValidSheetName("Validation Score");
            analyticsSheetNames.add(vsName);
            XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), vsName);
        }

        // Keep the requested workbook section when a focused export was selected.
        if (exportType === "selected" && Array.isArray(selectedSheets)) {
            const allowedNames = new Set(selectedSheets);
            workbook.SheetNames = workbook.SheetNames.filter((name) => allowedNames.has(name));
            Object.keys(workbook.Sheets).forEach((name) => {
                if (!allowedNames.has(name)) delete workbook.Sheets[name];
            });
            if (workbook.SheetNames.length === 0) return null;
        } else if (exportType !== "full") {
            const allowedNames = exportType === "master"
                ? new Set([masterSheetName].filter(Boolean))
                : exportType === "division"
                    ? divisionSheetNames
                    : exportType === "batch"
                        ? batchSheetNames
                        : exportType === "department"
                            ? departmentDivisionSheetNames.get(exportDepartment) || divisionSheetNames
                            : exportType === "analytics"
                                ? analyticsSheetNames
                                : exportType === "faculty"
                                    ? facultySheetNames
                                    : locationSheetNames;
            workbook.SheetNames = workbook.SheetNames.filter((name) => allowedNames.has(name));
            Object.keys(workbook.Sheets).forEach((name) => {
                if (!allowedNames.has(name)) delete workbook.Sheets[name];
            });
            if (workbook.SheetNames.length === 0) return null;
        }

        if (previewOnly) return workbook;

        const safeDepartment = String(exportDepartment).replace(/[<>:"/\\|?*]/g, "_").trim();
        const typeBaseName = exportType === "master" ? "Master_Timetable"
            : exportType === "division" ? "Class_Division_Timetables"
                : exportType === "batch" ? "Batch_Timetables"
                    : exportType === "faculty" ? "Faculty_Timetables"
                        : exportType === "location" ? "Location_Timetables"
                            : exportType === "analytics" ? "Timetable_Analytics_Report"
                                : exportType === "department" ? "Timetables"
                                    : effectiveMultiDept ? "College_Timetable_Master_Report" : "Timetable_Master_Report";
        const defaultBaseName = safeDepartment ? `${safeDepartment}_${typeBaseName}` : typeBaseName;
        const baseName = String(fileName || defaultBaseName)
            .replace(/\.(xlsx|pdf)$/i, "")
            .replace(/[<>:"/\\|?*]/g, "_")
            .trim() || defaultBaseName;

        if (exportFormat === "pdf") {
            if (typeof window === "undefined" || typeof document === "undefined") return workbook;
            const escapeHtml = (value) => String(value ?? "")
                .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
                .replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
            const origin = window.location.origin || "";
            const leftLogoUrl = `${origin}/sample-files/adcet-logo.png`;
            const rightLogoUrl = `${origin}/sample-files/adcet-text-logo.jpg`;

            const sections = workbook.SheetNames.map((name) => {
                const ws = workbook.Sheets[name];
                const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
                const merges = ws["!merges"] || [];
                const mergeOrigins = new Map();
                const covered = new Set();
                merges.forEach((m) => {
                    mergeOrigins.set(`${m.s.r},${m.s.c}`, {
                        rowspan: m.e.r - m.s.r + 1,
                        colspan: m.e.c - m.s.c + 1,
                    });
                    for (let r = m.s.r; r <= m.e.r; r++) {
                        for (let c = m.s.c; c <= m.e.c; c++) {
                            if (r !== m.s.r || c !== m.s.c) covered.add(`${r},${c}`);
                        }
                    }
                });

                const hasInstHeader = String(rows?.[0]?.[2] || "").trim().length > 0 && merges.some((m) => m.s.r === 0 && m.s.c === 0 && m.e.r === 2);
                const maxCols = Math.max(...rows.map((r) => r.length), 1);

                const tableRows = rows.map((row, rIdx) => {
                    const cellsHtml = [];
                    for (let cIdx = 0; cIdx < maxCols; cIdx++) {
                        const key = `${rIdx},${cIdx}`;
                        if (covered.has(key)) continue;
                        const span = mergeOrigins.get(key);
                        const attrs = [
                            span && span.rowspan > 1 ? `rowspan="${span.rowspan}"` : "",
                            span && span.colspan > 1 ? `colspan="${span.colspan}"` : "",
                        ].filter(Boolean).join(" ");

                        if (hasInstHeader && rIdx === 0 && cIdx === 0) {
                            cellsHtml.push(`<td ${attrs} class="logo-cell"><img src="${leftLogoUrl}" alt="ADCET Logo" /></td>`);
                        } else if (hasInstHeader && rIdx === 0 && cIdx === 12) {
                            cellsHtml.push(`<td ${attrs} class="logo-cell"><img src="${rightLogoUrl}" alt="ADCET" /></td>`);
                        } else {
                            cellsHtml.push(`<td ${attrs}>${escapeHtml(row[cIdx] ?? "")}</td>`);
                        }
                    }
                    return `<tr>${cellsHtml.join("")}</tr>`;
                }).join("");
                return `<section><table>${tableRows}</table></section>`;
            }).join("");
            const printWindow = window.open("", "_blank");
            if (!printWindow) return null;
            printWindow.document.open();
            printWindow.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(baseName)}.pdf</title><style>
                @page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{font:10px Arial,sans-serif;color:#111827}section{page-break-after:always}section:last-child{page-break-after:auto}table{border-collapse:collapse;width:100%;table-layout:fixed}td{border:1px solid #94a3b8;padding:4px 6px;vertical-align:middle;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}td.logo-cell img{max-height:46px;max-width:90px;object-fit:contain;display:block;margin:0 auto}tr:nth-child(-n+4) td{font-weight:bold;background:#f8fafc}
                </style></head><body>${sections}</body></html>`);
            printWindow.document.close();
            printWindow.focus();
            printWindow.setTimeout(() => printWindow.print(), 450);
            return workbook;
        }

        // Universal Browser Blob Download Triggers
        const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
        if (typeof window !== "undefined" && typeof document !== "undefined") {
            const blob = new Blob([excelBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${baseName}.xlsx`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        return workbook;
    } catch (err) {
        console.error("Export Timetable Error:", err);
        return null;
    }
}

/**
 * Feature 4: Bulk Distribution Pack (ZIP)
 * Generates individual .xlsx workbooks for every Division and every Faculty member
 * (scoped to `exportDepartment` if provided) and downloads a single .zip archive.
 */
export function exportBulkDistributionZip(timetable, extraReports = {}) {
    if (!timetable || Object.keys(timetable).length === 0) return null;

    try {
        const {
            isMultiDept = false,
            exportDepartment = "",
            facultyTimetable,
            fileName = "",
        } = extraReports;

        const effectiveMultiDept = isMultiDept || Object.keys(timetable).some((k) => k.includes(":"));
        const scopedTimetable = exportDepartment && effectiveMultiDept
            ? Object.fromEntries(Object.entries(timetable).filter(([k]) => k.startsWith(`${exportDepartment}:`)))
            : timetable;
        const DAYS = Object.values(scopedTimetable || {}).some((d) => Array.isArray(d?.Saturday)) ? ALL_DAYS : BASE_DAYS;

        const scopedFaculty = exportDepartment && effectiveMultiDept
            ? generateFacultyTimetable(scopedTimetable)
            : (facultyTimetable && Object.keys(facultyTimetable).length > 0
                ? facultyTimetable
                : generateFacultyTimetable(scopedTimetable));

        const zipEntries = [];

        const makeSingleSheetBytes = (sheetName, rows, merges = []) => {
            const wb = XLSX.utils.book_new();
            if (brandSignLine) {
                rows.push([]);
                rows.push([brandSignLine, "", "", "", "", "", ""]);
                merges.push({ s: { r: rows.length - 1, c: 0 }, e: { r: rows.length - 1, c: 6 } });
            }

            const ws = XLSX.utils.aoa_to_sheet(rows);
            applyTimetableSheetFormatting(ws, rows, merges, {
                colWidths: [20, 28, 28, 28, 28, 28],
                titleRowIndices: [0],
                headerRowIndices: [1],
                divisionColIdx: -1,
            });
            XLSX.utils.book_append_sheet(wb, ws, String(sheetName).replace(/[:\\/?*\[\]]/g, "-").slice(0, 31));
            return new Uint8Array(XLSX.write(wb, { bookType: "xlsx", type: "array" }));
        };

        // 1. Per-Division XLSX files
        Object.entries(scopedTimetable).forEach(([divKey, divData]) => {
            const rows = [[`Class Timetable · ${divKey}`], ["Slot", ...DAYS]];
            const merges = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
            let rIdx = 2;
            SLOT_TIMES.forEach((timeStr, slotIdx) => {
                const row = [timeStr];
                DAYS.forEach((day) => {
                    const cell = divData?.[day]?.[slotIdx];
                    if (!cell) { row.push("-"); return; }
                    if (cell.span === 0) { row.push(""); return; }
                    if (cell.type === "PRACTICAL" || cell.type === "LAB" || cell.span === 2) {
                        merges.push({ s: { r: rIdx, c: DAYS.indexOf(day) + 1 }, e: { r: rIdx + 1, c: DAYS.indexOf(day) + 1 } });
                    }
                    if ((cell.type === "PRACTICAL" || cell.type === "LAB") && cell.batchAllocations?.length > 0) {
                        row.push(cell.batchAllocations.map((a) => `${a.batch || ""} ${a.subject || cell.subject || ""} ${a.faculty || ""} ${a.location || a.labAssignedInitial || ""}`.trim()).join("\n"));
                    } else {
                        row.push(`${cell.subject || ""}/${cell.faculty || ""}/${cell.location || ""}`.trim());
                    }
                });
                rows.push(row);
                rIdx++;
                if (slotIdx === 1) {
                    rows.push(["SHORT RECESS (11.15 - 11.30 AM)", ...Array(DAYS.length).fill("")]);
                    merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: DAYS.length } });
                    rIdx++;
                }
                if (slotIdx === 3) {
                    rows.push(["LONG RECESS (1.30 - 2.15 PM)", ...Array(DAYS.length).fill("")]);
                    merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: DAYS.length } });
                    rIdx++;
                }
            });
            const safeDiv = divKey.replace(/[<>:"/\\|?*]/g, "-");
            zipEntries.push({
                name: `Divisions/${safeDiv}.xlsx`,
                data: makeSingleSheetBytes(safeDiv, rows, merges),
            });
        });

        // 2. Per-Faculty XLSX files
        Object.keys(scopedFaculty || {}).sort().forEach((facKey) => {
            const facData = scopedFaculty[facKey];
            const rows = [[`Faculty Timetable · ${facKey}`], ["Slot", ...DAYS]];
            const merges = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];
            let rIdx = 2;
            SLOT_TIMES.forEach((timeStr, slotIdx) => {
                const row = [timeStr];
                DAYS.forEach((day) => {
                    const cell = facData?.[day]?.[slotIdx];
                    if (!cell) { row.push("-"); return; }
                    if (cell.span === 0) { row.push(""); return; }
                    if (cell.type === "PRACTICAL" || cell.type === "LAB" || cell.span === 2) {
                        merges.push({ s: { r: rIdx, c: DAYS.indexOf(day) + 1 }, e: { r: rIdx + 1, c: DAYS.indexOf(day) + 1 } });
                    }
                    row.push(formatFacultyCellLabel(cell));
                });
                rows.push(row);
                rIdx++;
                if (slotIdx === 1) {
                    rows.push(["SHORT RECESS (11.15 - 11.30 AM)", ...Array(DAYS.length).fill("")]);
                    merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: DAYS.length } });
                    rIdx++;
                }
                if (slotIdx === 3) {
                    rows.push(["LONG RECESS (1.30 - 2.15 PM)", ...Array(DAYS.length).fill("")]);
                    merges.push({ s: { r: rIdx, c: 0 }, e: { r: rIdx, c: DAYS.length } });
                    rIdx++;
                }
            });
            const safeFac = facKey.replace(/[<>:"/\\|?*]/g, "-");
            zipEntries.push({
                name: `Faculty/${safeFac}.xlsx`,
                data: makeSingleSheetBytes(safeFac, rows, merges),
            });
        });

        if (zipEntries.length === 0) return null;

        const blob = buildZipBlob(zipEntries);
        const safeDept = String(exportDepartment || "").replace(/[<>:"/\\|?*]/g, "_").trim();
        const zipBase = String(fileName || (safeDept ? `${safeDept}_Distribution_Pack` : "ATLAS_Distribution_Pack"))
            .replace(/\.(zip|xlsx|pdf)$/i, "")
            .replace(/[<>:"/\\|?*]/g, "_")
            .trim() || "ATLAS_Distribution_Pack";

        if (typeof window !== "undefined" && typeof document !== "undefined") {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${zipBase}.zip`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        return { fileCount: zipEntries.length, fileName: `${zipBase}.zip` };
    } catch (err) {
        console.error("Bulk ZIP Export Error:", err);
        return null;
    }
}

