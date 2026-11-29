import { normalizeYearHeader } from "./parseLoadSheet.js";

export function parseGlobalConstraints(rows) {
    const constraints = [];

    // Auto-detect baseCol (0 or 1+) from the first year header row
    let baseCol = 0;
    for (const row of rows || []) {
        for (let c = 0; c <= 2; c++) {
            const cellVal = String(row[c] || "").trim();
            if (cellVal && normalizeYearHeader(cellVal)) {
                baseCol = c;
                break;
            }
        }
        if (baseCol > 0) break;
    }

    let currentYear = "";
    // Default column offsets relative to baseCol
    let colMap = {
        L: baseCol + 1,
        T: baseCol + 2,
        P: baseCol + 3,
        A: baseCol + 4,
        B: baseCol + 5,
        C: baseCol + 6,
        DAY: baseCol + 7,
        TIME: baseCol + 8,
        PR_BATCH: baseCol + 9,
    };

    const detectHeaderCols = (row) => {
        const nextMap = { ...colMap, BATCH_START: null };
        row.forEach((cell, idx) => {
            const h = String(cell || "").trim().toUpperCase().replace(/\s+/g, " ");
            if (h === "L") nextMap.L = idx;
            else if (h === "T") nextMap.T = idx;
            else if (h === "P") nextMap.P = idx;
            else if (h === "A") nextMap.A = idx;
            else if (h === "B") nextMap.B = idx;
            else if (h === "C") nextMap.C = idx;
            else if (h === "DAY" || h === "DAYS") nextMap.DAY = idx;
            else if (h === "TIME" || h === "TIMING" || h === "SLOT") nextMap.TIME = idx;
            else if (h.includes("PR") && h.includes("BATCH")) nextMap.PR_BATCH = idx;
            else if (h === "1" && idx > nextMap.C && nextMap.BATCH_START === null) {
                nextMap.BATCH_START = idx;
            }
        });
        colMap = nextMap;
    };

    (rows || []).forEach((row) => {
        const col0 = String(row[baseCol] || "").trim();

        // Detect Year Header (e.g. SY, TY, BTECH) and optional column headers on that row
        const normalizedYear = normalizeYearHeader(col0);
        if (normalizedYear) {
            currentYear = normalizedYear;
            detectHeaderCols(row);
            return;
        }

        // Detect standalone header row (e.g. ["Course", "L", "T", "P", ...])
        const lHeaderCheck = String(row[colMap.L] || "").trim().toUpperCase();
        if (lHeaderCheck === "L") {
            detectHeaderCols(row);
            return;
        }

        // Skip Empty Rows
        if (
            row.every(
                (cell) =>
                    String(cell || "").trim() === ""
            )
        ) {
            return;
        }

        const rawL = row[colMap.L];
        const rawT = row[colMap.T];
        const rawP = row[colMap.P];
        const cleanNum = (v) => {
            const s = String(v ?? "").trim();
            if (s === "" || s === "-") return 0;
            const n = Number(s);
            return isNaN(n) ? NaN : n;
        };

        const L = cleanNum(rawL);
        const T = cleanNum(rawT);
        const P = cleanNum(rawP);

        const dayVal = String(row[colMap.DAY] || "").trim();
        const timeVal = String(row[colMap.TIME] || "").trim();

        // Detect Constraint Row: course name present and LTP are valid numbers (or day+time present)
        if (
            col0 &&
            ((!isNaN(L) && !isNaN(T) && !isNaN(P)) || (dayVal && timeVal))
        ) {
            const finalL = isNaN(L) ? 0 : L;
            const finalT = isNaN(T) ? 0 : T;
            const finalP = isNaN(P) ? 0 : P;

            // ── PR-Batch column detection ──
            const rawPRBatch = colMap.PR_BATCH < row.length && row[colMap.PR_BATCH] !== undefined && row[colMap.PR_BATCH] !== null
                ? String(row[colMap.PR_BATCH]).trim()
                : "";
            const prBatch = rawPRBatch && !isNaN(Number(rawPRBatch)) && Number(rawPRBatch) > 0
                ? Number(rawPRBatch)
                : 0;

            // ── Batch faculty columns (1..12) if present ──
            const batches = {};
            if (colMap.BATCH_START !== null && colMap.BATCH_START !== undefined) {
                const maxBatches = currentYear === "BTECH" ? 8 : 12;
                for (let b = 1; b <= maxBatches; b++) {
                    const colIdx = colMap.BATCH_START + (b - 1);
                    const batchFaculty = String(row[colIdx] || "").trim();
                    if (batchFaculty && batchFaculty !== "-" && batchFaculty.toUpperCase() !== "N/A") {
                        batches[b] = batchFaculty;
                    }
                }
            }

            constraints.push({
                year: currentYear,

                courseName: col0,

                L: finalL,
                T: finalT,
                P: finalP,

                divisions: {
                    A: String(row[colMap.A] || "").trim(),
                    B: String(row[colMap.B] || "").trim(),
                    C: String(row[colMap.C] || "").trim(),
                },

                batches,

                day: dayVal,

                time: timeVal,

                // Number of practical batches that must be scheduled simultaneously.
                // 0 means no PR-Batch specification (normal constraint).
                prBatch,

                // LTP type classification for downstream processing
                constraintType: finalP > 0 ? "PRACTICAL" : (finalT > 0 ? "TUTORIAL" : "LECTURE"),

                // If P > 0 and prBatch > 0, this is a global practical reservation
                isGlobalPracticalReservation: finalP > 0 && prBatch > 0,
            });
        }
    });

    return constraints;
}