import { isSubjectMatch, isAptitudeSubject } from "./normalizeSubjectName.js";
import { normalizeYearHeader } from "./parseLoadSheet.js";

/**
 * Apply fixed constraints to a timetable.
 *
 * @param {Object} timetable - The timetable object (divKey -> day -> slots[])
 * @param {Array} globalConstraints - Array of constraint objects
 * @param {Object} options - Optional configuration
 * @param {string} options.department - Department code for dept-scoped fixed sessions
 * @param {boolean} options.isGlobalSheet - Whether these come from the Global sheet (college-wide)
 * @param {Array} options.overlapDiagnostics - Array to push overlap warnings into
 * @returns {Object} The modified timetable
 */
export function applyFixedConstraints(timetable, globalConstraints, options = {}) {
    const {
        department = null,
        isGlobalSheet = true,
        overlapDiagnostics = null,
    } = options;

    const dayMap = {
        MON: "Monday",
        MONDAY: "Monday",
        TUE: "Tuesday",
        TUES: "Tuesday",
        TUESDAY: "Tuesday",
        WED: "Wednesday",
        WEDNESDAY: "Wednesday",
        THU: "Thursday",
        THUR: "Thursday",
        THURS: "Thursday",
        THUS: "Thursday",
        THURSDAY: "Thursday",
        FRI: "Friday",
        FRIDAY: "Friday",
    };

    function getSlotIndex(timeStr) {
        if (!timeStr) return undefined;
        const cleanTime = String(timeStr).replace(/\s+/g, "").replace(/\./g, ":");

        if (cleanTime.includes("9:15")) return 0;
        if (cleanTime.includes("10:15")) return 1;
        if (cleanTime.includes("11:30")) return 2;
        if (cleanTime.includes("12:30")) return 3;
        if (cleanTime.includes("2:15") || cleanTime.includes("14:15")) return 4;
        if (cleanTime.includes("3:15") || cleanTime.includes("15:15")) return 5;

        return undefined;
    }

    /**
     * Check for overlap before placing a fixed constraint.
     * Never silently move/delete/duplicate existing fixed sessions.
     */
    function checkAndPlace(timetableKey, day, slot, newCell) {
        if (!timetable[timetableKey]?.[day]) return;

        const existing = timetable[timetableKey][day][slot];
        if (existing && existing.fixed) {
            // Existing fixed session — never overwrite!
            const msg = `Fixed constraint overlap at ${timetableKey} ${day} slot ${slot}: ` +
                `existing "${existing.subject}" (${existing.department || "unknown"}) ` +
                `vs new "${newCell.subject}" (${newCell.department || department || "unknown"}). ` +
                `Keeping existing; skipping new.`;
            console.warn(msg);
            if (overlapDiagnostics) {
                overlapDiagnostics.push({
                    level: "WARNING",
                    type: "FIXED_OVERLAP",
                    timetableKey,
                    day,
                    slot,
                    existing: existing.subject,
                    incoming: newCell.subject,
                    existingDept: existing.department,
                    incomingDept: newCell.department || department,
                    message: msg,
                });
            }
            return; // Do NOT overwrite
        }

        timetable[timetableKey][day][slot] = newCell;
    }

    // Deduplicate Aptitude constraints per year (keep at most 1 official Aptitude constraint per year)
    const seenAptitudePerYear = new Set();
    const cleanConstraints = [];

    (globalConstraints || []).forEach((constraint) => {
        const rawYear = constraint.year || "";
        const year = normalizeYearHeader(rawYear) || rawYear.trim().toUpperCase().split(/[-_\s]+/)[0];

        const isAptitude = isAptitudeSubject(constraint.courseName);

        if (isAptitude) {
            if (seenAptitudePerYear.has(year)) {
                console.log(`Deduplicating extra Aptitude constraint '${constraint.courseName}' for year ${year}`);
                return; // Skip duplicate Aptitude entry for this year!
            }
            seenAptitudePerYear.add(year);
        }

        cleanConstraints.push(constraint);
    });

    cleanConstraints.forEach((constraint) => {
        const rawYear = constraint.year || "";
        const constraintYear = normalizeYearHeader(rawYear) || rawYear.trim().toUpperCase().split(/[-_\s]+/)[0];

        const days = constraint.day
            ? constraint.day.split(/[-,\s]+/).map((d) => d.trim().toUpperCase()).filter(Boolean)
            : [];

        const slot = typeof constraint.slotIndex === "number" ? constraint.slotIndex : getSlotIndex(constraint.time);

        if (slot === undefined) {
            console.warn("Unknown Time Slot in Global Constraint:", constraint.time);
            return;
        }

        const divisions = ["A", "B", "C"];

        const hasDivisionFaculty = Object.values(constraint.divisions || {}).some(
            (f) => f && String(f).trim() !== ""
        );
        const hasBatchFaculty = Object.values(constraint.batches || {}).some(
            (f) => f && String(f).trim() !== ""
        );

        const getBatchPrefix = (yr) => (yr === "SY" ? "S" : yr === "TY" ? "T" : "B");
        const getDivBatchRange = (div) => (div === "A" ? [1, 4] : div === "B" ? [5, 8] : [9, 12]);

        // Normalize display name for official titles
        let displayName = constraint.courseName || constraint.subject || "FIXED";
        const normUpper = displayName.toUpperCase().replace(/[^A-Z0-9]/g, "");

        const isAptitude = isAptitudeSubject(displayName);

        if (isAptitude) {
            if (constraintYear === "TY" || normUpper.includes("III") || normUpper.includes("3")) {
                displayName = "Aptitude and Reasoning - Part III";
            } else if (constraintYear === "BTECH" || normUpper.includes("IV") || normUpper.includes("4")) {
                displayName = "Aptitude and Reasoning - Part IV";
            } else if (normUpper.includes("II") || normUpper.includes("2")) {
                displayName = "Aptitude and Reasoning - Part II";
            } else {
                displayName = "Aptitude and Reasoning - Part I";
            }
        } else if (normUpper.includes("MILFL") || normUpper.includes("FOREIGN") || normUpper.includes("MODERN")) {
            displayName = "Modern Indian Language/ Foreign Languages";
        }

        const targetYears = (constraintYear === "ALL" || !constraintYear)
            ? ["SY", "TY", "BTECH"]
            : [constraintYear];

        // ── Global Practical Reservation (PR-Batch) ─────────────────────────
        // If this constraint has isGlobalPracticalReservation and prBatch > 0,
        // it represents a coordinated multi-batch practical reservation.
        // The entire (day, slot) window is reserved across all target divisions
        // as an immovable practical block. The prBatch value is preserved in
        // the placed cell so downstream systems can account for lab capacity.
        const isGlobalPR = constraint.isGlobalPracticalReservation && constraint.prBatch > 0;

        targetYears.forEach((cYear) => {
            divisions.forEach((division) => {
                const constraintFaculty = constraint.divisions?.[division];

                // Build batchAllocations for this division if Global sheet provided batch columns (1..12)
                const [bStart, bEnd] = getDivBatchRange(division);
                const prefix = getBatchPrefix(cYear);
                const divBatchAllocations = [];
                if (hasBatchFaculty && constraint.batches) {
                    for (let b = bStart; b <= bEnd; b++) {
                        const bFac = constraint.batches[b];
                        if (bFac && String(bFac).trim() !== "") {
                            divBatchAllocations.push({
                                year: cYear,
                                division,
                                batch: `${prefix}${b}`,
                                subject: displayName,
                                subjectName: displayName,
                                faculty: String(bFac).trim(),
                                type: getConstraintType(constraint),
                                fixed: true,
                                isGlobal: isGlobalSheet,
                                isGlobalPracticalReservation: isGlobalPR || false,
                            });
                        }
                    }
                }

                // ── Empty Division Handling ──────────────────────────────────────
                // Case A: If a division has no faculty assignment (and no batch faculty)
                // while other divisions have faculty, skip this division entirely.
                if (
                    (hasDivisionFaculty || hasBatchFaculty) &&
                    (!constraintFaculty || String(constraintFaculty).trim() === "") &&
                    divBatchAllocations.length === 0
                ) {
                    return;
                }

                const timetableKey = `${cYear}-${division}`;

                if (!timetable[timetableKey]) return;

            days.forEach((dayCode) => {
                const day = dayMap[dayCode];
                if (!day) return;

                const is2HourBlock =
                    constraint.P > 0 ||
                    isAptitude ||
                    normUpper.includes("MILFL") ||
                    normUpper.includes("FOREIGN") ||
                    normUpper.includes("MODERN") ||
                    (constraint.time && (
                        constraint.time.includes("11:15") ||
                        constraint.time.includes("1:30") ||
                        constraint.time.includes("4:15")
                    ));

                const facultyValue = constraintFaculty && String(constraintFaculty).trim() !== ""
                    ? String(constraintFaculty).trim()
                    : (divBatchAllocations.length > 0 ? divBatchAllocations.map((a) => a.faculty).join("/") : "FIXED");

                const batchAllocField = divBatchAllocations.length > 0
                    ? { batchAllocations: divBatchAllocations }
                    : {};

                if (is2HourBlock && slot < 5) {
                    checkAndPlace(timetableKey, day, slot, {
                        year: cYear,
                        division,
                        subject: displayName,
                        type: getConstraintType(constraint),
                        faculty: facultyValue,
                        fixed: true,
                        isGlobal: isGlobalSheet,
                        isSync: true,
                        span: 2,
                        day: constraint.day,
                        time: constraint.time,
                        department: department,
                        // Global practical reservation metadata
                        isGlobalPracticalReservation: isGlobalPR || false,
                        prBatch: constraint.prBatch || 0,
                        ...batchAllocField,
                    });
                    checkAndPlace(timetableKey, day, slot + 1, {
                        year: cYear,
                        division,
                        subject: displayName,
                        type: getConstraintType(constraint),
                        faculty: facultyValue,
                        fixed: true,
                        isGlobal: isGlobalSheet,
                        isSync: true,
                        span: 0,
                        day: constraint.day,
                        time: constraint.time,
                        department: department,
                        isGlobalPracticalReservation: isGlobalPR || false,
                        prBatch: constraint.prBatch || 0,
                        ...batchAllocField,
                    });
                } else {
                    checkAndPlace(timetableKey, day, slot, {
                        year: cYear,
                        division,
                        subject: displayName,
                        type: getConstraintType(constraint),
                        faculty: facultyValue,
                        fixed: true,
                        isGlobal: isGlobalSheet,
                        isSync: true,
                        span: 1,
                        day: constraint.day,
                        time: constraint.time,
                        department: department,
                        isGlobalPracticalReservation: isGlobalPR || false,
                        prBatch: constraint.prBatch || 0,
                        ...batchAllocField,
                    });
                }
            });
        });
    });
});

    return timetable;
}

function getConstraintType(constraint) {
    if (constraint.P > 0) return "PRACTICAL";
    if (constraint.T > 0) return "TUTORIAL";
    return "LECTURE";
}