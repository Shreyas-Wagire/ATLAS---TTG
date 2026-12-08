/**
 * parseManualTimetable.js
 * Parses an already-created / exported Excel timetable workbook into ATLAS's
 * internal `timetable` structure so admins can inspect conflicts, drag-and-drop,
 * edit rooms/labs, run analytics, and re-export.
 */

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_MAP = {
    MON: "Monday", MONDAY: "Monday",
    TUE: "Tuesday", TUES: "Tuesday", TUESDAY: "Tuesday",
    WED: "Wednesday", WEDNESDAY: "Wednesday",
    THU: "Thursday", THUR: "Thursday", THURS: "Thursday", THUS: "Thursday", THURSDAY: "Thursday",
    FRI: "Friday", FRIDAY: "Friday",
    SAT: "Saturday", SATURDAY: "Saturday",
};

const SKIP_SHEETS_RE = /^(DEPARTMENT SUMMARY|MASTER TIMETABLE|FACULTY TIMETABLES|LOCATION TIMETABLES|BATCH TIMETABLES|FACULTY REGISTRY|FACULTY WORKLOAD|RESOURCE UTILIZATION|CONFLICT REPORT|VALIDATION SCORE|FAC -|LOC -|BATCH -)/i;

function matchSlotIndex(timeCell) {
    const t = String(timeCell || "").replace(/\s+/g, " ").trim();
    if (!t || /RECESS|BREAK|LUNCH/i.test(t)) return -1;
    const startPart = t.split(/[-–]/)[0].trim();
    if (/9[.:]15/.test(startPart)) return 0;
    if (/10[.:]15/.test(startPart)) return 1;
    if (/11[.:]30/.test(startPart)) return 2;
    if (/12[.:]30/.test(startPart)) return 3;
    if (/2[.:]15|14[.:]15/.test(startPart)) return 4;
    if (/3[.:]15|15[.:]15/.test(startPart)) return 5;
    return -1;
}

function normalizeDivisionKey(rawName) {
    const clean = String(rawName || "").trim().replace(/\s+/g, "");
    // Convert "CSE-SY-A" -> "CSE:SY-A" if prefixed with a dept code
    const deptMatch = clean.match(/^([A-Z]{2,6})-(SY|TY|BTECH|FY)-([A-Z0-9]+)$/i);
    if (deptMatch) {
        return `${deptMatch[1].toUpperCase()}:${deptMatch[2].toUpperCase()}-${deptMatch[3].toUpperCase()}`;
    }
    return clean.toUpperCase();
}

function normalizeManualSubject(raw) {
    const s = String(raw || "").trim();
    if (/^mini\s*project\b/i.test(s) || /^mp\s*[-–]?\s*(i|ii|1|2)?$/i.test(s)) return "MP";
    return s;
}

function parseBatchLine(line) {
    const tokens = String(line || "").trim().split(/\s+/).filter(Boolean);
    if (tokens.length < 2) return null;
    const batchMatch = tokens[0].match(/^([STB]\d+|B\d+)$/i);
    if (!batchMatch) return null;

    const batch = batchMatch[1].toUpperCase();
    if (tokens.length === 2) {
        return { batch, subject: normalizeManualSubject(tokens[1]), faculty: "TBD", location: "LAB", labAssignedInitial: "LAB" };
    }
    if (tokens.length === 3) {
        return { batch, subject: normalizeManualSubject(tokens[1]), faculty: tokens[2], location: "LAB", labAssignedInitial: "LAB" };
    }
    // Last token is typically Lab, second-last is Faculty, middle tokens are Subject
    const location = tokens[tokens.length - 1];
    const faculty = tokens[tokens.length - 2];
    const subject = normalizeManualSubject(tokens.slice(1, tokens.length - 2).join(" "));
    return { batch, subject, faculty, location, labAssignedInitial: location };
}

function mergeMiniProjectBatches(batches) {
    const result = [];
    const mpByBatch = new Map();

    batches.forEach((b) => {
        if (b.subject === "MP") {
            const existing = mpByBatch.get(b.batch);
            if (!existing) {
                const clone = { ...b };
                mpByBatch.set(b.batch, clone);
                result.push(clone);
            } else {
                const facs = [];
                [existing.faculty, b.faculty].forEach((raw) => {
                    String(raw || "").split("/").map((s) => s.trim()).filter(Boolean).forEach((f) => {
                        if (f !== "TBD" && !facs.includes(f)) facs.push(f);
                    });
                });
                existing.faculty = facs.join("/") || "TBD";
                if (existing.location === "LAB" && b.location && b.location !== "LAB") {
                    existing.location = b.location;
                    existing.labAssignedInitial = b.location;
                }
            }
        } else {
            result.push(b);
        }
    });

    return result;
}

function parseCellText(rawValue, slotIdx) {
    const text = String(rawValue ?? "").trim();
    if (!text || text === "-" || text === "—") return null;

    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    // Check if lines represent batch allocations (e.g. "S1 WP-I AMB PL" or "T1 MP SRK/SVM PRL")
    const rawBatches = lines.map(parseBatchLine).filter(Boolean);
    const parsedBatches = mergeMiniProjectBatches(rawBatches);
    if (parsedBatches.length > 0) {
        const isLabStart = slotIdx % 2 === 0;
        return {
            type: "PRACTICAL",
            subject: parsedBatches[0].subject,
            faculty: parsedBatches[0].faculty,
            location: parsedBatches[0].location,
            span: isLabStart ? 2 : 1,
            fixed: false,
            batchAllocations: parsedBatches,
        };
    }

    // Standard slash-separated format: "Subject/Faculty/Room"
    const joined = lines.join(" ");
    const parts = joined.split("/").map((p) => p.trim()).filter(Boolean);
    const subject = normalizeManualSubject(parts[0] || joined);
    const faculty = parts.length >= 3 ? parts.slice(1, parts.length - 1).join("/") : (parts[1] || "TBD");
    const location = parts.length >= 3 ? parts[parts.length - 1] : "CR";
    const isTut = /\bTUT\b|\bTUTORIAL\b/i.test(subject);

    return {
        type: isTut ? "TUTORIAL" : "LECTURE",
        subject,
        faculty,
        location,
        span: 1,
        fixed: false,
    };
}

function createEmptyGrid() {
    const grid = {};
    DAYS.forEach((d) => { grid[d] = [null, null, null, null, null, null]; });
    return grid;
}

export function parseManualTimetableWorkbook(allSheets = {}, sheetNames = []) {
    const timetable = {};
    const classroomsSet = new Set();
    const labsSet = new Set();

    const recordResources = (cell) => {
        if (!cell) return;
        if (cell.location && !["CR", "LAB", "TBD"].includes(cell.location.toUpperCase())) {
            if (cell.type === "PRACTICAL") labsSet.add(cell.location);
            else classroomsSet.add(cell.location);
        }
        (cell.batchAllocations || []).forEach((a) => {
            const loc = a.labAssignedInitial || a.location;
            if (loc && !["LAB", "TBD"].includes(loc.toUpperCase())) labsSet.add(loc);
        });
    };

    const parseSheetRows = (rows, fallbackDivKey) => {
        let dayCols = {}; // colIdx -> "Monday"
        let slotCols = {}; // colIdx -> 0..5 (for Day-as-row orientation)
        let divCol = -1;
        let timeCol = 0;
        let dayRowCol = 0;

        for (let r = 0; r < rows.length; r++) {
            const row = rows[r] || [];
            const foundDays = {};
            const foundSlots = {};
            let foundDivCol = -1;
            let foundTimeCol = -1;
            let foundDayCol = -1;

            row.forEach((cellVal, cIdx) => {
                const token = String(cellVal || "").trim().toUpperCase();
                if (DAY_MAP[token]) foundDays[cIdx] = DAY_MAP[token];
                const sIdx = matchSlotIndex(cellVal);
                if (sIdx >= 0 && Object.values(foundSlots).indexOf(sIdx) === -1) foundSlots[cIdx] = sIdx;
                if (/^(TIME\s*SLOT|SLOT)$/i.test(token)) foundTimeCol = cIdx;
                if (/^(DAY|WEEKDAY)$/i.test(token)) foundDayCol = cIdx;
                if (/^(DIVISION|CLASS)$/i.test(token)) foundDivCol = cIdx;
            });

            if (Object.keys(foundDays).length >= 3) {
                dayCols = foundDays;
                slotCols = {};
                divCol = foundDivCol;
                if (foundTimeCol >= 0) timeCol = foundTimeCol;
                continue;
            }

            if (Object.keys(foundSlots).length >= 3) {
                slotCols = foundSlots;
                dayCols = {};
                divCol = foundDivCol;
                dayRowCol = foundDayCol >= 0 ? foundDayCol : (foundDivCol === 0 ? 1 : 0);
                continue;
            }

            if (Object.keys(dayCols).length > 0) {
                const slotIdx = matchSlotIndex(row[timeCol]);
                if (slotIdx < 0) continue;

                const rawDiv = divCol >= 0 ? String(row[divCol] || "").trim() : "";
                const divKey = normalizeDivisionKey(rawDiv || fallbackDivKey);
                if (!divKey) continue;

                if (!timetable[divKey]) timetable[divKey] = createEmptyGrid();

                Object.entries(dayCols).forEach(([cIdxStr, dayName]) => {
                    const cIdx = Number(cIdxStr);
                    const rawVal = row[cIdx];

                    // If previous slot was a 2-hour practical (span: 2) and this cell is blank, mark span: 0
                    const prevCell = slotIdx > 0 ? timetable[divKey][dayName][slotIdx - 1] : null;
                    if (prevCell && prevCell.span === 2 && (!rawVal || String(rawVal).trim() === "")) {
                        timetable[divKey][dayName][slotIdx] = {
                            ...JSON.parse(JSON.stringify(prevCell)),
                            span: 0,
                        };
                        return;
                    }

                    const parsed = parseCellText(rawVal, slotIdx);
                    if (parsed) {
                        timetable[divKey][dayName][slotIdx] = parsed;
                        recordResources(parsed);
                    }
                });
            } else if (Object.keys(slotCols).length > 0) {
                const dayToken = String(row[dayRowCol] || "").trim().toUpperCase();
                const dayName = DAY_MAP[dayToken];
                if (!dayName) continue;

                const rawDiv = divCol >= 0 ? String(row[divCol] || "").trim() : "";
                const divKey = normalizeDivisionKey(rawDiv || fallbackDivKey);
                if (!divKey) continue;

                if (!timetable[divKey]) timetable[divKey] = createEmptyGrid();

                const orderedCols = Object.entries(slotCols)
                    .map(([cIdxStr, slotIdx]) => [Number(cIdxStr), slotIdx])
                    .sort((a, b) => a[1] - b[1]);

                orderedCols.forEach(([cIdx, slotIdx]) => {
                    const rawVal = row[cIdx];
                    const prevCell = slotIdx > 0 ? timetable[divKey][dayName][slotIdx - 1] : null;
                    if (prevCell && prevCell.span === 2 && (!rawVal || String(rawVal).trim() === "")) {
                        timetable[divKey][dayName][slotIdx] = {
                            ...JSON.parse(JSON.stringify(prevCell)),
                            span: 0,
                        };
                        return;
                    }

                    const parsed = parseCellText(rawVal, slotIdx);
                    if (parsed) {
                        timetable[divKey][dayName][slotIdx] = parsed;
                        recordResources(parsed);
                    }
                });
            }
        }
    };

    // Prefer individual division sheets; fallback to Master Timetable if only master exists
    const candidateSheets = sheetNames.filter((name) => !SKIP_SHEETS_RE.test(name));
    candidateSheets.forEach((name) => {
        parseSheetRows(allSheets[name] || [], name);
    });

    if (Object.keys(timetable).length === 0) {
        const masterKey = sheetNames.find((n) => /^MASTER TIMETABLE/i.test(n));
        if (masterKey) {
            parseSheetRows(allSheets[masterKey] || [], "TIMETABLE");
        }
    }

    // Ensure any span:2 practical has a valid span:0 tail
    Object.values(timetable).forEach((daysMap) => {
        DAYS.forEach((day) => {
            const slots = daysMap[day];
            for (let s = 0; s < 5; s++) {
                if (slots[s]?.span === 2 && !slots[s + 1]) {
                    slots[s + 1] = { ...JSON.parse(JSON.stringify(slots[s])), span: 0 };
                }
            }
        });
    });

    const divKeys = Object.keys(timetable);
    const isMultiDept = divKeys.some((k) => k.includes(":"));
    const departmentOrder = isMultiDept
        ? [...new Set(divKeys.filter((k) => k.includes(":")).map((k) => k.split(":", 1)[0]))]
        : [];

    let hasSaturday = false;
    Object.values(timetable).forEach((daysMap) => {
        if (daysMap.Saturday?.some(Boolean)) hasSaturday = true;
    });
    if (!hasSaturday) {
        Object.values(timetable).forEach((daysMap) => {
            delete daysMap.Saturday;
        });
    }

    const activeDays = hasSaturday ? DAYS : DAYS.slice(0, 5);
    let sessionCount = 0;
    Object.values(timetable).forEach((daysMap) => {
        activeDays.forEach((d) => {
            (daysMap[d] || []).forEach((c) => {
                if (c && c.span !== 0) sessionCount++;
            });
        });
    });

    return {
        timetable,
        isMultiDept,
        departmentOrder,
        sessionCount,
        resources: {
            classrooms: [...classroomsSet],
            labs: [...labsSet],
            tutorialRooms: [],
        },
    };
}
