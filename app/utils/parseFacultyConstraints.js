/**
 * parseFacultyConstraints.js
 * Converts the FacultyConstraints UI list into a facultyAvailability map
 * that the allocation engine uses to block specific session windows per faculty.
 *
 * Session mapping:
 *   Morning   = slots [0, 1]  (9:15 AM  – 11:15 AM)
 *   Midday    = slots [2, 3]  (11:30 AM – 1:30 PM)
 *   Afternoon = slots [4, 5]  (2:15 PM  – 4:15 PM)
 */

const SESSION_SLOT_MAP = {
    "morning":   [0, 1],
    "midday":    [2, 3],
    "afternoon": [4, 5],
};

const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/**
 * @param {Array} facultyConstraints - Array of constraint objects from FacultyConstraints.jsx
 * @returns {Object} facultyAvailability map:
 *   {
 *     "Prof. Sharma": {
 *       "Monday":    [0, 1],   // blocked slots on Monday
 *       "ALL":       [0, 1],   // blocked slots on every day (if "All Days" selected)
 *     }
 *   }
 */
export function parseFacultyConstraints(facultyConstraints = []) {
    const facultyAvailability = {};

    facultyConstraints.forEach((constraint) => {
        const { facultyName, day, session, type } = constraint;
        if (!facultyName || !session) return;

        // Only process "Not Available" constraints (preferred-only handled as soft hint)
        if (type !== "not_available") return;

        const blockedSlots = SESSION_SLOT_MAP[session.toLowerCase()] || [];
        if (blockedSlots.length === 0) return;

        const name = facultyName.trim();
        if (!facultyAvailability[name]) {
            facultyAvailability[name] = {};
        }

        if (day === "ALL" || !day) {
            // Block on every weekday
            ALL_DAYS.forEach((d) => {
                if (!facultyAvailability[name][d]) {
                    facultyAvailability[name][d] = [];
                }
                blockedSlots.forEach((slot) => {
                    if (!facultyAvailability[name][d].includes(slot)) {
                        facultyAvailability[name][d].push(slot);
                    }
                });
            });
        } else {
            // Block on specific day only
            if (!facultyAvailability[name][day]) {
                facultyAvailability[name][day] = [];
            }
            blockedSlots.forEach((slot) => {
                if (!facultyAvailability[name][day].includes(slot)) {
                    facultyAvailability[name][day].push(slot);
                }
            });
        }
    });

    return facultyAvailability;
}

/**
 * Check if a faculty member is blocked at a given day+slot.
 * @param {Object} facultyAvailability - Result of parseFacultyConstraints()
 * @param {string} faculty
 * @param {string} day
 * @param {number} slot
 * @returns {boolean} true if blocked (unavailable)
 */
export function isFacultyBlockedByAvailability(facultyAvailability, faculty, day, slot) {
    if (!facultyAvailability || !faculty) return false;

    const name = faculty.trim();
    const blockedSlotsForDay = facultyAvailability[name]?.[day] || [];
    return blockedSlotsForDay.includes(slot);
}

/**
 * Evaluate soft faculty preferences & fairness rules against a generated timetable.
 * Supports:
 *  - preferred: avoid specific session window
 *  - avoid_first_last: avoid slot 0 (9:15 AM) and slot 5 (3:15 PM)
 *  - max_consecutive: limit consecutive teaching hours per day to <= 2
 */
export function evaluateSoftFairness(timetable = {}, facultyConstraints = []) {
    const softRules = (facultyConstraints || []).filter(
        (c) => c.type && c.type !== "not_available"
    );

    if (softRules.length === 0 || !timetable || Object.keys(timetable).length === 0) {
        return { score: 100, totalRules: softRules.length, satisfiedRules: softRules.length, violations: [] };
    }

    // Build faculty -> day -> Set<slot>
    const facultySlots = {};
    Object.values(timetable).forEach((daysMap) => {
        ALL_DAYS.forEach((day) => {
            const slots = daysMap?.[day] || [];
            slots.forEach((cell, slotIdx) => {
                if (!cell) return;
                const addFac = (f) => {
                    const key = String(f || "").trim().toUpperCase();
                    if (!key || key === "TBD" || key === "PROF") return;
                    if (!facultySlots[key]) facultySlots[key] = {};
                    if (!facultySlots[key][day]) facultySlots[key][day] = new Set();
                    facultySlots[key][day].add(slotIdx);
                };
                if (cell.faculty) addFac(cell.faculty);
                if (Array.isArray(cell.batchAllocations)) {
                    cell.batchAllocations.forEach((a) => addFac(a.faculty));
                }
                if (Array.isArray(cell.tutorialAllocations)) {
                    cell.tutorialAllocations.forEach((t) => addFac(t.faculty));
                }
            });
        });
    });

    const violations = [];
    let satisfiedRules = 0;

    softRules.forEach((rule) => {
        const facKey = String(rule.facultyName || "").trim().toUpperCase();
        const targetDays = rule.day === "ALL" || !rule.day ? ALL_DAYS : [rule.day];
        let violated = false;

        if (rule.type === "avoid_first_last") {
            targetDays.forEach((d) => {
                const daySet = facultySlots[facKey]?.[d];
                if (daySet && (daySet.has(0) || daySet.has(5))) {
                    violated = true;
                    violations.push({
                        facultyName: rule.facultyName,
                        ruleType: "Avoid First / Last Slot",
                        day: d,
                        detail: `${rule.facultyName} scheduled in ${daySet.has(0) ? "9:15 AM" : "3:15 PM"} on ${d}.`,
                    });
                }
            });
        } else if (rule.type === "max_consecutive") {
            targetDays.forEach((d) => {
                const dayArr = [...(facultySlots[facKey]?.[d] || [])].sort((a, b) => a - b);
                let run = 1;
                for (let i = 1; i < dayArr.length; i++) {
                    if (dayArr[i] === dayArr[i - 1] + 1) {
                        run++;
                        if (run > 2) {
                            violated = true;
                            violations.push({
                                facultyName: rule.facultyName,
                                ruleType: "Max 2 Consecutive Hours",
                                day: d,
                                detail: `${rule.facultyName} has ${run} consecutive hours on ${d}.`,
                            });
                            break;
                        }
                    } else {
                        run = 1;
                    }
                }
            });
        } else if (rule.type === "preferred") {
            const prefSlots = SESSION_SLOT_MAP[String(rule.session || "").toLowerCase()] || [];
            targetDays.forEach((d) => {
                const daySet = facultySlots[facKey]?.[d];
                if (daySet && prefSlots.some((s) => daySet.has(s))) {
                    violated = true;
                    violations.push({
                        facultyName: rule.facultyName,
                        ruleType: `Prefer to Avoid (${rule.session})`,
                        day: d,
                        detail: `${rule.facultyName} scheduled during ${rule.session} on ${d}.`,
                    });
                }
            });
        }

        if (!violated) satisfiedRules++;
    });

    const score = Math.round((satisfiedRules / softRules.length) * 100);
    return { score, totalRules: softRules.length, satisfiedRules, violations };
}
