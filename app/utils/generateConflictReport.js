/**
 * generateConflictReport.js
 * Detects all 9 conflict types across the generated timetable.
 */

// Practical allowed blocks: [slot0, slot1], [slot2, slot3], [slot4, slot5]
const PRACTICAL_VALID_BLOCKS = [[0, 1], [2, 3], [4, 5]];

function isRealFaculty(faculty) {
    if (!faculty) return false;
    const f = String(faculty).trim().toUpperCase();
    if (/^[XYZ]\d+$/i.test(f) || f.startsWith("EXT")) return false;
    return f !== "" && f !== "TBD" && f !== "FIXED" && f !== "TBD-FACULTY" && f !== "DEPT-FACULTY" && !f.endsWith("-FACULTY") && !f.includes("TBD");
}

export function generateConflictReport(timetable, sessionPool, globalConstraints = []) {
    const hasSaturday = Object.values(timetable || {}).some((d) => Array.isArray(d?.Saturday));
    const days = hasSaturday
        ? ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const conflicts = [];

    // Build lookup maps
    const facultySlotMap = {}; // faculty -> day -> slot -> [{divisionKey, subject, type}]
    const roomSlotMap = {};    // room -> day -> slot -> [{divisionKey, subject, type}]
    const batchSlotMap = {};   // division -> batch -> day -> slot -> [{subject, type, faculty}]

    function registerFaculty(faculty, day, slot, divisionKey, subject, type, isSync = false) {
        if (!faculty) return;
        String(faculty).split("/").map((f) => f.trim()).filter(Boolean).forEach((fac) => {
            if (!isRealFaculty(fac)) return;
            if (!facultySlotMap[fac]) facultySlotMap[fac] = {};
            if (!facultySlotMap[fac][day]) facultySlotMap[fac][day] = {};
            if (!facultySlotMap[fac][day][slot]) facultySlotMap[fac][day][slot] = [];
            facultySlotMap[fac][day][slot].push({ divisionKey, subject, type, isSync });
        });
    }


    function registerRoom(room, day, slot, divisionKey, subject, type) {
        if (!room || room === "TBD" || room === "") return;
        if (!roomSlotMap[room]) roomSlotMap[room] = {};
        if (!roomSlotMap[room][day]) roomSlotMap[room][day] = {};
        if (!roomSlotMap[room][day][slot]) roomSlotMap[room][day][slot] = [];
        roomSlotMap[room][day][slot].push({ divisionKey, subject, type });
    }

    function registerBatch(batch, day, slot, divisionKey, subject, type, faculty) {
        if (!batch) return;
        const key = `${divisionKey}|${batch}`;
        if (!batchSlotMap[key]) batchSlotMap[key] = { divisionKey, batch, days: {} };
        if (!batchSlotMap[key].days[day]) batchSlotMap[key].days[day] = {};
        if (!batchSlotMap[key].days[day][slot]) batchSlotMap[key].days[day][slot] = [];
        batchSlotMap[key].days[day][slot].push({ subject, type, faculty });
    }

    Object.entries(timetable || {}).forEach(([divisionKey, daysMap]) => {
        days.forEach((day) => {
            const slots = daysMap?.[day] || [];
            slots.forEach((cell, slotIdx) => {
                if (!cell) return;
                const type = cell.type;
                if (!type) return;

                // The continuation cell mirrors the head cell's batch arrays;
                // count the logical two-hour practical only once, while still
                // running the existing per-slot faculty/resource checks below.
                if (type === "PRACTICAL" && cell.span !== 0) {
                    (cell.batchAllocations || []).forEach((allocation) => {
                        [slotIdx, slotIdx + 1].forEach((occupiedSlot) => registerBatch(
                            allocation.batch, day, occupiedSlot, divisionKey,
                            allocation.subjectName || allocation.subject || cell.subject,
                            "PRACTICAL", allocation.faculty
                        ));
                    });
                    (cell.tutorialAllocations || []).forEach((allocation) => registerBatch(
                        allocation.batch, day,
                        Number.isInteger(allocation.labSubSlot) ? allocation.labSubSlot : slotIdx,
                        divisionKey, allocation.subjectName || allocation.subject || "Tutorial",
                        "TUTORIAL", allocation.faculty
                    ));
                } else if (type === "TUTORIAL" && cell.span !== 0 && Array.isArray(cell.batchAllocations)) {
                    cell.batchAllocations.forEach((allocation) => registerBatch(
                        allocation.batch, day, slotIdx, divisionKey,
                        allocation.subjectName || allocation.subject || cell.subject,
                        "TUTORIAL", allocation.faculty
                    ));
                } else if ((type === "LECTURE" || type === "THEORY") && cell.span !== 0) {
                    const divisionSessions = (sessionPool || []).filter((session) =>
                        (session._deptDivKey || `${session.year}-${session.division}`) === divisionKey && session.batch
                    );
                    const batches = [...new Set(divisionSessions.map((session) => session.batch))];
                    const occupiedSlots = cell.span === 2 ? [slotIdx, slotIdx + 1] : [slotIdx];
                    batches.forEach((batch) => occupiedSlots.forEach((occupiedSlot) => registerBatch(
                        batch, day, occupiedSlot, divisionKey,
                        cell.subjectName || cell.subject || cell.courseCode,
                        "LECTURE", cell.faculty
                    )));
                }

                if ((type === "PRACTICAL" || type === "TUTORIAL") && cell.batchAllocations) {
                    const seenFaculty = new Set();
                    const seenRoom = new Set();
                    cell.batchAllocations.forEach((alloc) => {
                        const faculty = alloc.faculty;
                        const room = alloc.location || cell.location;
                        if (faculty && !seenFaculty.has(faculty)) {
                            seenFaculty.add(faculty);
                            registerFaculty(faculty, day, slotIdx, divisionKey, alloc.subject || cell.subject, type);
                        }
                        if (room && !seenRoom.has(room)) {
                            seenRoom.add(room);
                            registerRoom(room, day, slotIdx, divisionKey, alloc.subject || cell.subject, type);
                        }
                    });

                    // PRACTICAL FACULTY MULTI-BATCH VIOLATION: each batch MUST have a distinct faculty
                    if (type === "PRACTICAL" && cell.batchAllocations) {
                        const batchFacultyCount = {};
                        cell.batchAllocations.forEach((alloc) => {
                            const fac = alloc.faculty;
                            if (fac && isRealFaculty(fac)) {
                                batchFacultyCount[fac] = (batchFacultyCount[fac] || 0) + 1;
                            }
                        });
                        Object.entries(batchFacultyCount).forEach(([fac, count]) => {
                            if (count > 1) {
                                conflicts.push({
                                    type: "PRACTICAL_FACULTY_DUPLICATE_BATCH",
                                    severity: "CRITICAL",
                                    divisionKey,
                                    day,
                                    slot: slotIdx,
                                    faculty: fac,
                                    description: `Faculty ${fac} is assigned to ${count} batches in practical session on ${day} slot ${slotIdx + 1}. Each batch must have a different faculty.`,
                                    suggestion: "Ensure each practical batch has a distinct faculty.",
                                });
                            }
                        });
                    }

                    // PRACTICAL BREAK VIOLATION: check span=2 starts at valid block
                    if (type === "PRACTICAL" && cell.span === 2) {
                        const validStart = PRACTICAL_VALID_BLOCKS.some(([s]) => s === slotIdx);
                        if (!validStart) {
                            conflicts.push({
                                type: "PRACTICAL_BREAK_VIOLATION",
                                severity: "HIGH",
                                divisionKey,
                                day,
                                slot: slotIdx,
                                subject: cell.subject,
                                description: `Practical at slot ${slotIdx} violates allowed blocks (must start at 0, 2, or 4)`,
                                suggestion: "Move practical to slot 0, 2, or 4.",
                            });
                        }
                    }
                } else {
                    const isSync = Boolean(cell.isSync || cell.syncGroup || cell.isGlobal || cell.fixed);
                    registerFaculty(cell.faculty, day, slotIdx, divisionKey, cell.subject, type, isSync);
                    registerRoom(cell.location, day, slotIdx, divisionKey, cell.subject, type);
                }
            });

            // Check for duplicate lectures of same course in same day (strictly forbidden)
            const dailyCourseLectureCount = {};
            slots.forEach((cell) => {
                if (cell && (cell.type === "LECTURE" || cell.type === "THEORY") && !cell.fixed) {
                    const subj = (cell.subject || cell.courseCode || cell.courseName || "").toUpperCase().trim();
                    if (subj) {
                        dailyCourseLectureCount[subj] = (dailyCourseLectureCount[subj] || 0) + 1;
                    }
                }
            });
            Object.entries(dailyCourseLectureCount).forEach(([subj, count]) => {
                if (count > 1) {
                    conflicts.push({
                        type: "SAME_COURSE_DUPLICATE_LECTURE_PER_DAY",
                        severity: "HIGH",
                        divisionKey,
                        day,
                        subject: subj,
                        description: `Course "${subj}" has ${count} lectures on ${day} in ${divisionKey}. Duplicate lectures per day are strictly prohibited.`,
                        suggestion: "Distribute lectures across distinct days of the week.",
                    });
                }
            });
        });
    });

    // A batch must never have two active sessions in the same period. This
    // catches accidental practical/tutorial overlaps that are otherwise
    // hidden inside a shared practical cell.
    Object.values(batchSlotMap).forEach(({ divisionKey, batch, days: dayMap }) => {
        Object.entries(dayMap).forEach(([day, slotMap]) => {
            Object.entries(slotMap).forEach(([slot, usages]) => {
                if (usages.length < 2) return;
                conflicts.push({
                    type: "BATCH_SESSION_OVERLAP",
                    severity: "CRITICAL",
                    divisionKey,
                    batch,
                    day,
                    slot: Number(slot),
                    affectedSessions: usages,
                    description: `Batch ${batch} has overlapping ${usages.map((usage) => usage.type.toLowerCase()).join(" and ")} sessions on ${day} slot ${Number(slot) + 1}.`,
                    suggestion: "Move one session so each batch has only one course in that period.",
                });
            });
        });
    });

    // 1. FACULTY CLASH
    Object.entries(facultySlotMap).forEach(([faculty, dayMap]) => {
        Object.entries(dayMap).forEach(([day, slotMap]) => {
            Object.entries(slotMap).forEach(([slot, usages]) => {
                const uniqueClasses = new Set(usages.map((u) => u.divisionKey));
                if (uniqueClasses.size > 1) {
                    const isSynchronized = usages.length > 1 && usages.every((u) => u.isSync);
                    if (isSynchronized) {
                        return; // Co-scheduled sync lecture taught to both divisions simultaneously
                    }
                    conflicts.push({
                        type: "FACULTY_CLASH",
                        severity: "CRITICAL",
                        faculty,
                        day,
                        slot: Number(slot),
                        affectedClasses: usages,
                        description: `Faculty ${faculty} is double-booked on ${day} slot ${Number(slot) + 1}`,
                        suggestion: `Move one of the sessions to a free slot where ${faculty} is available.`,
                    });
                }
            });
        });
    });

    // 2. ROOM CLASH
    Object.entries(roomSlotMap).forEach(([room, dayMap]) => {
        Object.entries(dayMap).forEach(([day, slotMap]) => {
            Object.entries(slotMap).forEach(([slot, usages]) => {
                const uniqueClasses = new Set(usages.map((u) => u.divisionKey));
                if (uniqueClasses.size > 1) {
                    const isLab = usages.some((u) => u.type === "PRACTICAL");
                    const isTutRoom = usages.some((u) => u.type === "TUTORIAL");
                    conflicts.push({
                        type: isLab ? "LAB_CLASH" : isTutRoom ? "TUTORIAL_ROOM_CLASH" : "ROOM_CLASH",
                        severity: "HIGH",
                        room,
                        day,
                        slot: Number(slot),
                        affectedClasses: usages,
                        description: `Room ${room} is double-booked on ${day} slot ${Number(slot) + 1}`,
                        suggestion: `Assign an alternate available room for one of the sessions.`,
                    });
                }
            });
        });
    });

    // 3. FIXED CONSTRAINT VIOLATION
    (globalConstraints || []).forEach((constraint) => {
        const day = constraint.day?.split(/[-,\s]+/)[0]?.trim();
        const divKey = `${constraint.year}-A`;
        if (!day || !timetable[divKey]) return;

        const slotIndex = getSlotIndex(constraint.time);
        if (slotIndex === undefined) return;

        const cell = timetable[divKey]?.[mapDay(day)]?.[slotIndex];
        if (cell && !cell.fixed) {
            conflicts.push({
                type: "FIXED_CONSTRAINT_VIOLATION",
                severity: "CRITICAL",
                divisionKey: divKey,
                day: mapDay(day),
                slot: slotIndex,
                subject: constraint.courseName,
                description: `Fixed constraint for ${constraint.courseName} on ${day} at ${constraint.time} was overwritten.`,
                suggestion: "Ensure fixed constraints are applied before dynamic session allocation.",
            });
        }
    });

    // Group by type
    const summary = {
        FACULTY_CLASH: 0,
        ROOM_CLASH: 0,
        LAB_CLASH: 0,
        TUTORIAL_ROOM_CLASH: 0,
        BATCH_CLASH: 0,
        BATCH_SESSION_OVERLAP: 0,
        DIVISION_CLASH: 0,
        RESOURCE_CLASH: 0,
        PRACTICAL_BREAK_VIOLATION: 0,
        FIXED_CONSTRAINT_VIOLATION: 0,
        PRACTICAL_FACULTY_DUPLICATE_BATCH: 0,
        SAME_COURSE_DUPLICATE_LECTURE_PER_DAY: 0,
        total: conflicts.length,
    };

    conflicts.forEach((c) => {
        if (summary[c.type] !== undefined) summary[c.type]++;
    });

    return { conflicts, summary };
}

function getSlotIndex(timeStr) {
    if (!timeStr) return undefined;
    const clean = String(timeStr).replace(/\s+/g, "").replace(/\./g, ":");
    if (clean.includes("9:15")) return 0;
    if (clean.includes("10:15")) return 1;
    if (clean.includes("11:30")) return 2;
    if (clean.includes("12:30")) return 3;
    if (clean.includes("2:15")) return 4;
    if (clean.includes("3:15")) return 5;
    return undefined;
}

function mapDay(d) {
    const m = { MON: "Monday", TUE: "Tuesday", TUES: "Tuesday", WED: "Wednesday", THU: "Thursday", THUR: "Thursday", THURS: "Thursday", THUS: "Thursday", FRI: "Friday" };
    return m[d?.toUpperCase()] || d;
}
