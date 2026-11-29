export function detectSyncViolations(timetable, syncConstraints) {
    if (!timetable || !syncConstraints || syncConstraints.length === 0) {
        return [];
    }

    const violations = [];
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

    syncConstraints.forEach((syncGroup) => {
        const { groupName, courses } = syncGroup;
        const uppercaseCourses = courses.map((c) => c.toUpperCase().trim());

        // ── PE Sync Groups ──────────────────────────────────────────────────
        // PE sync groups use a different placement model: all PE sessions
        // appear in every division's timetable as a unified "Professional
        // Elective" cell with peAllocations. The violation check must look
        // for peAllocations rather than individual course subjects.
        if (syncGroup.isProfessionalElective) {
            // For PE groups, verify that all PE courses appear together
            // in the same (day, slot) across divisions
            const peSlots = []; // { day, slotIndex }
            Object.entries(timetable).forEach(([divisionKey, divisionTable]) => {
                days.forEach((day) => {
                    const slots = divisionTable[day] || [];
                    slots.forEach((cell, slotIndex) => {
                        if (!cell || !cell.isProfessionalElective || !cell.peAllocations) return;
                        const peSubjects = cell.peAllocations.map((a) =>
                            (a.subject || a.subjectName || "").toUpperCase().trim()
                        );
                        // Check if all PE courses in the sync group appear in this cell
                        const allPresent = uppercaseCourses.every((course) =>
                            peSubjects.some((ps) => ps.includes(course) || course.includes(ps))
                        );
                        if (allPresent || peSubjects.length >= uppercaseCourses.length) {
                            peSlots.push({ divisionKey, day, slotIndex });
                        }
                    });
                });
            });

            if (peSlots.length === 0) {
                violations.push({
                    type: "SYNC_VIOLATION",
                    groupName,
                    courses,
                    slotPlacements: {},
                    coursePlacements: {},
                    isProfessionalElective: true,
                });
            }
            return;
        }

        // ── Standard (non-PE) sync violation detection ──────────────────────
        // Map course -> Array of { divisionKey, day, slot }
        const coursePlacements = {};
        uppercaseCourses.forEach((c) => {
            coursePlacements[c] = [];
        });

        Object.entries(timetable).forEach(([divisionKey, divisionTable]) => {
            days.forEach((day) => {
                const slots = divisionTable[day] || [];
                slots.forEach((cell, slotIndex) => {
                    if (!cell) return;

                    // Handle single session cell or batch allocations
                    const cellCourses = [];
                    if (cell.subject) {
                        cellCourses.push(cell.subject.toUpperCase().trim());
                    }
                    if (cell.subjectName) {
                        cellCourses.push(cell.subjectName.toUpperCase().trim());
                    }
                    if (cell.batchAllocations) {
                        cell.batchAllocations.forEach((alloc) => {
                            if (alloc.subject) cellCourses.push(alloc.subject.toUpperCase().trim());
                            if (alloc.subjectName) cellCourses.push(alloc.subjectName.toUpperCase().trim());
                        });
                    }

                    uppercaseCourses.forEach((targetCourse) => {
                        if (cellCourses.includes(targetCourse)) {
                            coursePlacements[targetCourse].push({
                                divisionKey,
                                day,
                                slotIndex,
                            });
                        }
                    });
                });
            });
        });

        // Group placements by slot signature: `${day}-${slotIndex}`
        const slotMap = {}; // `${day}-${slotIndex}` -> Set of courses present

        Object.entries(coursePlacements).forEach(([course, placements]) => {
            placements.forEach(({ day, slotIndex }) => {
                const key = `${day}-${slotIndex}`;
                if (!slotMap[key]) slotMap[key] = new Set();
                slotMap[key].add(course);
            });
        });

        // Verify if all courses of the sync group appear together in their slots
        let isValid = true;
        Object.entries(slotMap).forEach(([slotKey, presentCourses]) => {
            if (presentCourses.size < uppercaseCourses.length) {
                isValid = false;
            }
        });

        if (!isValid || Object.keys(slotMap).length === 0) {
            violations.push({
                type: "SYNC_VIOLATION",
                groupName,
                courses,
                slotPlacements: slotMap,
                coursePlacements,
            });
        }
    });

    return violations;
}
