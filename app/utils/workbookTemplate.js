/**
 * workbookTemplate.js
 * Generates an official ATLAS sample/template Excel workbook and auto-fixes
 * common formatting typos in uploaded Excel sheets.
 */
import * as XLSX from "xlsx";

/**
 * Clean up common spreadsheet typos (non-breaking spaces, extra whitespace,
 * inconsistent dash spacing in time ranges) across parsed AoA sheet rows.
 */
export function autoFixSheetRows(rows = []) {
    if (!Array.isArray(rows)) return { fixedRows: rows, fixCount: 0 };
    let fixCount = 0;

    const fixedRows = rows.map((row) => {
        if (!Array.isArray(row)) return row;
        return row.map((cell) => {
            if (typeof cell !== "string") return cell;
            let cleaned = cell
                .replace(/\u00A0/g, " ")
                .replace(/\s+/g, " ")
                .trim();
            // Normalize time dashes like "2.15-4.15" -> "2.15 - 4.15"
            if (/^\d{1,2}[.:]\d{2}\s*[-–—]\s*\d{1,2}[.:]\d{2}/.test(cleaned)) {
                cleaned = cleaned.replace(/\s*[-–—]\s*/g, " - ");
            }
            if (cleaned !== cell) fixCount++;
            return cleaned;
        });
    });

    return { fixedRows, fixCount };
}

/**
 * Build and trigger download of the official ATLAS multi-sheet template workbook.
 */
export function downloadOfficialTemplateWorkbook() {
    const wb = XLSX.utils.book_new();

    const loadRows = [
        ["SY", "L", "T", "P", "A", "B", "C", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
        ["Database Engineering", 3, 0, 2, "SGS", "PBM", "BAJ", "SGS", "SGS", "SGS", "YSL", "PBM", "PBM", "PBM", "YSL", "BAJ", "BAJ", "ANM", "SRK"],
        ["Theory of Computation", 2, 1, 0, "ABS", "SSS", "ANM", "ABS", "ABS", "ABS", "ABS", "SSS", "SSS", "SSS", "SSS", "ANM", "ANM", "ANM", "ANM"],
        ["PE = Distributed System", 3, 0, 0, "SSP", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
        ["PE = Responsible AI", 3, 0, 0, "YSL", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
        [],
        ["TY", "L", "T", "P", "A", "B", "C", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
        ["Machine Learning", 3, 0, 2, "SDK", "AJS", "ARP", "SDK", "SDK", "SDK", "AMP", "AJS", "AJS", "AJS", "AJS", "ARP", "ARP", "ARP", "ABS"],
    ];

    const locationRows = [
        ["Year", "Division", "Classroom", "Course", "Primary Lab", "Fallback Lab", "Tutorial Room"],
        ["SY", "A", "PGCR1", "Database Engineering", "DBL", "PL", ""],
        ["SY", "B", "PGCR2", "Database Engineering", "DBL", "OSL", ""],
        ["TY", "A", "CR4", "Machine Learning", "PL", "HPC", "TR1"],
    ];

    const fixedRows = [
        ["Year", "Course", "L", "T", "P", "A", "B", "C", "DAY", "TIME"],
        ["SY", "Aptitude and Reasoning - Part II", 2, 0, 0, "SMG", "YPN", "NSN", "WED", "11.30 - 1.30"],
    ];

    const globalRows = [
        ["SY", "L", "T", "P", "A", "B", "C", "DAY", "TIME", "PR-Batch", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
        ["Minor Course - I", 3, 0, 0, "RGK", "CSA", "SDK", "MON-TUE-FRI", "12.30 - 1.30", "", "", "", "", "", "", "", "", "", "", "", "", ""],
        ["Minor Course PR - I", 0, 0, 2, "", "", "", "THUS", "2.15 - 4.15", 8, "RGK", "MMR", "VAK", "SVM", "CSA", "AMP", "PBM", "KMA", "SDK", "YSL", "SRK", "BAJ"],
    ];

    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(loadRows), "CSE-Load");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(locationRows), "CSE-Location");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(fixedRows), "CSE-Fixed");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(globalRows), "Global");

    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    if (typeof window !== "undefined" && typeof document !== "undefined") {
        const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "ATLAS_Official_Template.xlsx";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    return wb;
}
