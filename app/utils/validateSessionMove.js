/**
 * validateSessionMove.js
 *
 * Validates and applies manual drag-and-drop session moves/swaps in TimetableGrid.
 * Checks faculty availability, room/location availability, fixed/sync/global locks,
 * and 2-slot practical continuity across the full college timetable.
 */

import { isFallbackLabAllowedForBranch } from "./courseLabResolver.js";

const SLOTS_PER_DAY = 6;
const PRACTICAL_VALID_STARTS = [0, 2, 4];
const GHOST_FACULTIES = new Set(["", "TBD", "FIXED", "TBD-FACULTY", "DEPT-FACULTY", "PROF"]);
const GHOST_LOCATIONS = new Set(["", "TBD", "LAB", "NO LAB", "CLASSROOM", "CR"]);

const SLOT_LABELS = [
    "9.15 - 10.15 AM",
    "10.15 - 11.15 AM",
    "11.30 - 12.30 PM",
    "12.30 - 1.30 PM",
    "2.15 - 3.15 PM",
    "3.15 - 4.15 PM",
];

function normalizeToken(val) {
    return String(val || "").trim().toUpperCase();
}

function isRealFaculty(f) {
    return Boolean(f) && !GHOST_FACULTIES.has(normalizeToken(f));
}

function isRealLocation(loc) {
    return Boolean(loc) && !GHOST_LOCATIONS.has(normalizeToken(loc));
}

export function isSessionImmovable(session) {
    if (!session) return false;
    return Boolean(
        session.fixed ||
        session.isGlobal ||
        session.isGlobalPracticalReservation ||
        session.isSync ||
        session.syncGroupId ||
        session.isElective ||
        session.isProfessionalElective
    );
}

export function getImmovableReason(session) {
    if (!session) return "";
    if (session.isGlobalPracticalReservation) return "Global practical reservation cannot be moved.";
    if (session.isProfessionalElective || session.isSync || session.syncGroupId || session.isElective) {
        return "Synchronized / Elective session cannot be moved.";
    }
    if (session.fixed || session.isGlobal) return "Fixed / Global constraint session cannot be moved.";
    return "";
}

function isPracticalSession(session) {
    if (!session) return false;
    return session.type === "PRACTICAL" || session.type === "LAB" || session.span === 2;
}

/**
 * Extract all { faculty, subject } pairs from a cell at a specific slot.
 */
function getCellFaculties(cell, slotIdx) {
    if (!cell) return [];
    const result = new Set();
    const addFacs = (raw) => {
        if (!raw) return;
        String(raw).split("/").map((f) => f.trim()).filter(Boolean).forEach((fac) => {
            if (isRealFaculty(fac)) result.add(normalizeToken(fac));
        });
    };
    addFacs(cell.faculty);
    if (Array.isArray(cell.batchAllocations)) {
        cell.batchAllocations.forEach((a) => addFacs(a.faculty));
    }
    if (Array.isArray(cell.tutorialAllocations)) {
        cell.tutorialAllocations.forEach((t) => {
            if (t.labSubSlot === undefined || t.labSubSlot === slotIdx) {
                addFacs(t.faculty);
            }
        });
    }
    return [...result];
}

/**
 * Extract all real locations/rooms used by a cell at a specific slot.
 */
function getCellLocations(cell, slotIdx) {
    if (!cell) return [];
    const result = new Set();
    if (isRealLocation(cell.location)) {
        result.add(normalizeToken(cell.location));
    }
    if (Array.isArray(cell.batchAllocations)) {
        cell.batchAllocations.forEach((a) => {
            const loc = a.labAssignedInitial || a.location;
            if (isRealLocation(loc)) result.add(normalizeToken(loc));
        });
    }
    if (Array.isArray(cell.tutorialAllocations)) {
        cell.tutorialAllocations.forEach((t) => {
            if (isRealLocation(t.location) && (t.labSubSlot === undefined || t.labSubSlot === slotIdx)) {
                result.add(normalizeToken(t.location));
            }
        });
    }
    return [...result];
}

function cloneCell(cell) {
    return cell ? JSON.parse(JSON.stringify(cell)) : null;
}

/**
 * Collect all locations already occupied in other divisions at `(day, slotIdx)`.
 */
function getOccupiedLocationsAt(fullTimetable, divKey, day, slotIdx, excludePositions) {
    const occupied = new Set();
    for (const [otherDiv, daysMap] of Object.entries(fullTimetable || {})) {
        if (otherDiv === divKey) continue;
        if (excludePositions.has(`${otherDiv}|${day}|${slotIdx}`)) continue;
        const otherCell = daysMap?.[day]?.[slotIdx];
        if (!otherCell) continue;
        for (const loc of getCellLocations(otherCell, slotIdx)) {
            occupied.add(loc);
        }
    }
    return occupied;
}

/**
 * Build candidate pools of labs and classrooms from `resources` (plus any seen in `fullTimetable`).
 */
function buildResourcePools(resources, fullTimetable) {
    const labs = [];
    const classrooms = [];
    const tutorialRooms = [];

    const addUnique = (arr, val) => {
        const norm = normalizeToken(val);
        if (isRealLocation(norm) && !arr.includes(norm)) arr.push(norm);
    };

    (resources?.labs || []).forEach((l) => addUnique(labs, l));
    (resources?.classrooms || []).forEach((c) => addUnique(classrooms, c));
    (resources?.tutorialRooms || []).forEach((t) => addUnique(tutorialRooms, t));

    // Only harvest from timetable if a pool wasn't provided in `resources`
    if (labs.length === 0 || classrooms.length === 0) {
        for (const daysMap of Object.values(fullTimetable || {})) {
            for (const daySlots of Object.values(daysMap || {})) {
                if (!Array.isArray(daySlots)) continue;
                for (const cell of daySlots) {
                    if (!cell) continue;
                    if (labs.length === 0 && Array.isArray(cell.batchAllocations)) {
                        cell.batchAllocations.forEach((a) => {
                            addUnique(labs, a.primaryLabInitial);
                            addUnique(labs, a.labAssignedInitial || a.location);
                        });
                    }
                    if (classrooms.length === 0 && cell.type === "LECTURE" && isRealLocation(cell.location)) {
                        addUnique(classrooms, cell.location);
                    }
                }
            }
        }
    }

    return { labs, classrooms, tutorialRooms };
}

/**
 * Resolve/auto-reassign locations for `cell` when placing it at `(divKey, day, slotIdx)`
 * (and `slotIdx + 1` if it is a 2-slot practical).
 * Mutates the cloned `cell` (and optional `tailCell`) in place and returns
 * `{ overlaps, reassigned }`.
 */
function resolveCellLocations({
    fullTimetable,
    divKey,
    day,
    slotIdx,
    cell,
    tailCell,
    excludePositions,
    pools,
}) {
    const overlaps = [];
    const reassigned = [];
    if (!cell) return { overlaps, reassigned };

    const isPractical = isPracticalSession(cell);
    const slotLabel = isPractical && slotIdx + 1 < SLOTS_PER_DAY
        ? `${SLOT_LABELS[slotIdx].split("-")[0].trim()} - ${SLOT_LABELS[slotIdx + 1].split("-")[1]?.trim() || SLOT_LABELS[slotIdx + 1]}`
        : (SLOT_LABELS[slotIdx] || `Slot ${slotIdx + 1}`);

    const occupiedSlot1 = getOccupiedLocationsAt(fullTimetable, divKey, day, slotIdx, excludePositions);
    const occupiedSlot2 = isPractical && slotIdx + 1 < SLOTS_PER_DAY
        ? getOccupiedLocationsAt(fullTimetable, divKey, day, slotIdx + 1, excludePositions)
        : new Set();

    const isLabFreeBothSlots = (labName) => {
        const norm = normalizeToken(labName);
        if (!isRealLocation(norm)) return false;
        return !occupiedSlot1.has(norm) && !occupiedSlot2.has(norm);
    };

    // 1. Handle Practical batchAllocations
    if (isPractical && Array.isArray(cell.batchAllocations) && cell.batchAllocations.length > 0) {
        const usedLabsInCell = new Set();
        const allowFallback = isFallbackLabAllowedForBranch({
            department: cell.department,
            _deptDivKey: divKey,
        });

        cell.batchAllocations.forEach((alloc, idx) => {
            const currentLab = normalizeToken(alloc.labAssignedInitial || alloc.location);
            const primaryLab = normalizeToken(alloc.primaryLabInitial);

            let chosenLab = null;
            let chosenStatus = alloc.labAssignedStatus || "MAPPED";
            let chosenReason = alloc.labAssignedReason || "";

            // Prefer primary lab if free in both slots and not used by another batch in this cell
            if (isRealLocation(primaryLab) && isLabFreeBothSlots(primaryLab) && !usedLabsInCell.has(primaryLab)) {
                chosenLab = primaryLab;
                chosenStatus = "MAPPED";
                chosenReason = "";
            } else if (isRealLocation(currentLab) && isLabFreeBothSlots(currentLab) && !usedLabsInCell.has(currentLab)) {
                chosenLab = currentLab;
            } else if (allowFallback) {
                // Auto-pick any free lab from pool (IT branch only)
                const fallback = pools.labs.find((l) => isLabFreeBothSlots(l) && !usedLabsInCell.has(l));
                if (fallback) {
                    chosenLab = fallback;
                    chosenStatus = "FALLBACK";
                    chosenReason = `Auto-reassigned to ${fallback} on move (${currentLab || primaryLab || "lab"} busy at ${day} ${slotLabel}).`;
                }
            }

            if (chosenLab) {
                usedLabsInCell.add(chosenLab);
                if (currentLab && chosenLab !== currentLab) {
                    reassigned.push(`${alloc.batch || `Batch ${idx + 1}`} (${alloc.subject || cell.subject}): Lab ${currentLab} → ${chosenLab}`);
                }
                alloc.labAssignedInitial = chosenLab;
                alloc.location = chosenLab;
                alloc.labAssignedStatus = chosenStatus;
                alloc.labAssignedReason = chosenReason;
            } else if (isRealLocation(primaryLab || currentLab)) {
                const requiredLab = primaryLab || currentLab;
                overlaps.push(
                    allowFallback
                        ? `Lab ${requiredLab} (and all fallback labs) are occupied at ${day} ${slotLabel} for ${alloc.batch || ""} ${alloc.subject || cell.subject}.`
                        : `Required lab ${requiredLab} is occupied at ${day} ${slotLabel} for ${alloc.batch || ""} ${alloc.subject || cell.subject} (fallback lab disabled for non-IT branches — move to a free slot of ${requiredLab}).`
                );
            }
        });

        // Mirror updated batchAllocations onto tailCell if present
        if (tailCell) {
            tailCell.batchAllocations = cloneCell(cell.batchAllocations);
        }
        return { overlaps, reassigned };
    }

    // 2. Handle single-slot Lecture / Tutorial location
    const currentLoc = normalizeToken(cell.location);
    if (isRealLocation(currentLoc) && occupiedSlot1.has(currentLoc)) {
        const candidatePool =
            cell.type === "TUTORIAL" && !cell.isWholeDivisionTutorial && pools.tutorialRooms.length > 0
                ? [...pools.tutorialRooms, ...pools.classrooms]
                : pools.classrooms;

        const freeRoom = candidatePool.find((r) => !occupiedSlot1.has(r));
        if (freeRoom) {
            reassigned.push(`${cell.subject || cell.type}: Room ${currentLoc} → ${freeRoom}`);
            cell.location = freeRoom;
            if (tailCell) tailCell.location = freeRoom;
        } else {
            overlaps.push(
                `Room ${currentLoc} (and all other classrooms) are occupied at ${day} ${slotLabel}.`
            );
        }
    }

    return { overlaps, reassigned };
}

/**
 * Check if placing `cell` at `(divKey, day, slotIdx)` conflicts with any other division
 * in `fullTimetable` (ignoring `excludePositions`).
 * Room/lab overlaps are handled separately by `resolveCellLocations` (which auto-reassigns if a free room/lab exists).
 */
function findSlotOverlaps({ fullTimetable, divKey, day, slotIdx, cell, excludePositions }) {
    const overlaps = [];
    if (!cell) return overlaps;

    const movingFaculties = getCellFaculties(cell, slotIdx);
    const slotLabel = SLOT_LABELS[slotIdx] || `Slot ${slotIdx + 1}`;

    for (const [otherDiv, daysMap] of Object.entries(fullTimetable || {})) {
        const otherCell = daysMap?.[day]?.[slotIdx];
        if (!otherCell) continue;
        if (excludePositions.has(`${otherDiv}|${day}|${slotIdx}`)) continue;

        // Global practical reservation check for practicals
        if (isPracticalSession(cell) && otherCell.isGlobalPracticalReservation) {
            overlaps.push(
                `Global Practical Reservation in ${otherDiv} blocks ${day} ${slotLabel}.`
            );
        }

        // Skip same-division check since same-division cells at target are either replaced/swapped
        if (otherDiv === divKey) continue;

        const otherFaculties = getCellFaculties(otherCell, slotIdx);
        for (const fac of movingFaculties) {
            if (otherFaculties.includes(fac)) {
                overlaps.push(
                    `Faculty ${fac} is already scheduled in ${otherDiv} (${otherCell.subject || otherCell.type}) at ${day} ${slotLabel}.`
                );
            }
        }
    }

    return overlaps;
}

/**
 * Validate and optionally build the updated department timetable for a drag-and-drop move.
 *
 * @param {Object} params
 * @param {Object} params.departmentTimetable - Current timetable for the active view (studioTimetable)
 * @param {Object} [params.fullTimetable] - Full college-wide timetable (all departments)
 * @param {string} params.divKey - Division key being edited
 * @param {string} params.sourceDay
 * @param {number} params.sourceSlot
 * @param {string} params.targetDay
 * @param {number} params.targetSlot
 * @returns {{
 *   valid: boolean,
 *   isNoOp?: boolean,
 *   action?: "move" | "swap",
 *   overlaps: string[],
 *   updatedDepartmentTimetable?: Object
 * }}
 */
export function evaluateSessionMove({
    departmentTimetable,
    fullTimetable,
    resources = null,
    divKey,
    sourceDay,
    sourceSlot,
    targetDay,
    targetSlot,
}) {
    const completeTimetable = fullTimetable || departmentTimetable || {};
    const divGrid = departmentTimetable?.[divKey];

    if (!divGrid || !divGrid[sourceDay] || !divGrid[targetDay]) {
        return { valid: false, overlaps: ["Invalid division or day."] };
    }

    if (sourceDay === targetDay && sourceSlot === targetSlot) {
        return { valid: true, isNoOp: true, overlaps: [] };
    }

    const sourceCell = divGrid[sourceDay][sourceSlot];
    if (!sourceCell || sourceCell.span === 0) {
        return { valid: false, overlaps: ["No draggable session at source slot."] };
    }

    if (isSessionImmovable(sourceCell)) {
        return { valid: false, overlaps: [getImmovableReason(sourceCell)] };
    }

    const sourceIsPractical = isPracticalSession(sourceCell);

    // For 2-hour practicals, snap targetSlot to the 2-hour block start (0, 2, or 4)
    // so dropping on either slot of a 2-hour window targets the full 2-cell block.
    const snappedTargetSlot = sourceIsPractical ? targetSlot - (targetSlot % 2) : targetSlot;

    // If source is a 2-slot practical and user drops onto its own 2-slot window, it's a no-op
    if (sourceIsPractical && sourceDay === targetDay && snappedTargetSlot === sourceSlot) {
        return { valid: true, isNoOp: true, overlaps: [], effectiveTargetSlot: snappedTargetSlot };
    }

    // Validate 2-slot practical start slot
    if (sourceIsPractical) {
        if (!PRACTICAL_VALID_STARTS.includes(snappedTargetSlot) || snappedTargetSlot + 1 >= SLOTS_PER_DAY) {
            return {
                valid: false,
                effectiveTargetSlot: snappedTargetSlot,
                overlaps: [
                    "2-hour Practical must be placed in a 2-hour block (9.15 - 11.15 AM, 11.30 - 1.30 PM, or 2.15 - 4.15 PM).",
                ],
            };
        }
    }

    // Identify all cells involved in source and target
    const rawTargetCell = divGrid[targetDay][snappedTargetSlot];

    // If target is a continuation slot (span === 0) of a practical, resolve to its head slot
    let effectiveTargetSlot = snappedTargetSlot;
    let targetCell = rawTargetCell;
    if (rawTargetCell && rawTargetCell.span === 0 && snappedTargetSlot > 0) {
        effectiveTargetSlot = snappedTargetSlot - 1;
        targetCell = divGrid[targetDay][effectiveTargetSlot];
    }

    if (sourceDay === targetDay && effectiveTargetSlot === sourceSlot) {
        return { valid: true, isNoOp: true, overlaps: [], effectiveTargetSlot };
    }

    const targetIsPractical = isPracticalSession(targetCell);

    // Case 1: 1-slot session dropped onto a 2-slot practical
    if (!sourceIsPractical && targetIsPractical) {
        return {
            valid: false,
            effectiveTargetSlot,
            targetSpan: 1,
            overlaps: [
                "Cannot swap a 1-hour session with a 2-hour Practical block. Drag the Practical to a 2-hour window or drop onto a 1-hour/empty slot.",
            ],
        };
    }

    // Check immovability of target cell(s)
    if (targetCell && isSessionImmovable(targetCell)) {
        return {
            valid: false,
            effectiveTargetSlot: snappedTargetSlot,
            targetSpan: sourceIsPractical ? 2 : 1,
            overlaps: [getImmovableReason(targetCell)],
        };
    }

    let targetSecondCell = null;
    if (sourceIsPractical) {
        targetSecondCell = divGrid[targetDay][snappedTargetSlot + 1];
        if (targetSecondCell && targetSecondCell.span !== 0 && isSessionImmovable(targetSecondCell)) {
            return {
                valid: false,
                effectiveTargetSlot: snappedTargetSlot,
                targetSpan: 2,
                overlaps: [getImmovableReason(targetSecondCell)],
            };
        }
        // If snappedTargetSlot+1 is the head of a practical (shouldn't happen for valid starts [0,2,4], but guard anyway)
        if (targetSecondCell && isPracticalSession(targetSecondCell) && targetSecondCell.span !== 0) {
            return {
                valid: false,
                effectiveTargetSlot: snappedTargetSlot,
                targetSpan: 2,
                overlaps: ["Target overlaps with another 2-hour Practical block."],
            };
        }
    }

    // Build excludePositions (all source and target positions being vacated/swapped)
    const excludePositions = new Set([`${divKey}|${sourceDay}|${sourceSlot}`]);
    if (sourceIsPractical) {
        excludePositions.add(`${divKey}|${sourceDay}|${sourceSlot + 1}`);
    }
    excludePositions.add(`${divKey}|${targetDay}|${effectiveTargetSlot}`);
    if (sourceIsPractical) {
        excludePositions.add(`${divKey}|${targetDay}|${snappedTargetSlot + 1}`);
    } else if (targetIsPractical) {
        excludePositions.add(`${divKey}|${targetDay}|${effectiveTargetSlot + 1}`);
    }

    const overlaps = [];

    // 1. Check placing sourceCell at target
    overlaps.push(
        ...findSlotOverlaps({
            fullTimetable: completeTimetable,
            divKey,
            day: targetDay,
            slotIdx: snappedTargetSlot,
            cell: sourceCell,
            excludePositions,
        })
    );
    if (sourceIsPractical) {
        const sourceCont = divGrid[sourceDay][sourceSlot + 1] || sourceCell;
        overlaps.push(
            ...findSlotOverlaps({
                fullTimetable: completeTimetable,
                divKey,
                day: targetDay,
                slotIdx: snappedTargetSlot + 1,
                cell: sourceCont,
                excludePositions,
            })
        );
    }

    // 2. Check placing targetCell(s) back at source (swap)
    if (targetCell) {
        overlaps.push(
            ...findSlotOverlaps({
                fullTimetable: completeTimetable,
                divKey,
                day: sourceDay,
                slotIdx: sourceSlot,
                cell: targetCell,
                excludePositions,
            })
        );
        if (targetIsPractical) {
            const targetCont = divGrid[targetDay][effectiveTargetSlot + 1] || targetCell;
            overlaps.push(
                ...findSlotOverlaps({
                    fullTimetable: completeTimetable,
                    divKey,
                    day: sourceDay,
                    slotIdx: sourceSlot + 1,
                    cell: targetCont,
                    excludePositions,
                })
            );
        }
    }
    if (sourceIsPractical && targetSecondCell && targetSecondCell.span !== 0) {
        overlaps.push(
            ...findSlotOverlaps({
                fullTimetable: completeTimetable,
                divKey,
                day: sourceDay,
                slotIdx: sourceSlot + 1,
                cell: targetSecondCell,
                excludePositions,
            })
        );
    }

    // Build updated department timetable & auto-reassign rooms/labs if needed
    const pools = buildResourcePools(resources, completeTimetable);
    const clonedSourceHead = cloneCell(sourceCell);
    const clonedSourceTail = sourceIsPractical ? cloneCell(divGrid[sourceDay][sourceSlot + 1]) : null;
    const clonedTargetHead = cloneCell(targetCell);
    const clonedTargetTail =
        targetIsPractical
            ? cloneCell(divGrid[targetDay][effectiveTargetSlot + 1])
            : sourceIsPractical
                ? cloneCell(targetSecondCell)
                : null;

    const reassignedLocations = [];

    const sourceLocRes = resolveCellLocations({
        fullTimetable: completeTimetable,
        divKey,
        day: targetDay,
        slotIdx: snappedTargetSlot,
        cell: clonedSourceHead,
        tailCell: clonedSourceTail,
        excludePositions,
        pools,
    });
    overlaps.push(...sourceLocRes.overlaps);
    reassignedLocations.push(...sourceLocRes.reassigned);

    if (clonedTargetHead) {
        const targetLocRes = resolveCellLocations({
            fullTimetable: completeTimetable,
            divKey,
            day: sourceDay,
            slotIdx: sourceSlot,
            cell: clonedTargetHead,
            tailCell: targetIsPractical ? clonedTargetTail : null,
            excludePositions,
            pools,
        });
        overlaps.push(...targetLocRes.overlaps);
        reassignedLocations.push(...targetLocRes.reassigned);
    }

    if (sourceIsPractical && !targetIsPractical && clonedTargetTail && clonedTargetTail.span !== 0) {
        const targetSecondLocRes = resolveCellLocations({
            fullTimetable: completeTimetable,
            divKey,
            day: sourceDay,
            slotIdx: sourceSlot + 1,
            cell: clonedTargetTail,
            tailCell: null,
            excludePositions,
            pools,
        });
        overlaps.push(...targetSecondLocRes.overlaps);
        reassignedLocations.push(...targetSecondLocRes.reassigned);
    }

    // Deduplicate overlap messages
    const uniqueOverlaps = [...new Set(overlaps)];
    if (uniqueOverlaps.length > 0) {
        return {
            valid: false,
            effectiveTargetSlot: snappedTargetSlot,
            targetSpan: sourceIsPractical ? 2 : 1,
            overlaps: uniqueOverlaps,
        };
    }

    // Build updated department timetable
    const updatedDeptTimetable = JSON.parse(JSON.stringify(departmentTimetable));
    const nextDiv = updatedDeptTimetable[divKey];

    // Clear source & target positions first
    nextDiv[sourceDay][sourceSlot] = null;
    if (sourceIsPractical) nextDiv[sourceDay][sourceSlot + 1] = null;
    nextDiv[targetDay][snappedTargetSlot] = null;
    if (sourceIsPractical) nextDiv[targetDay][snappedTargetSlot + 1] = null;

    // Place source at target (explicitly preserve 2-slot span for practicals)
    if (sourceIsPractical) {
        nextDiv[targetDay][snappedTargetSlot] = {
            ...clonedSourceHead,
            span: 2,
        };
        nextDiv[targetDay][snappedTargetSlot + 1] = {
            ...(clonedSourceTail || cloneCell(clonedSourceHead)),
            span: 0,
        };
    } else {
        nextDiv[targetDay][snappedTargetSlot] = clonedSourceHead;
    }

    // Place target(s) at source if swapping
    if (clonedTargetHead) {
        nextDiv[sourceDay][sourceSlot] = clonedTargetHead;
        if (targetIsPractical) {
            nextDiv[sourceDay][sourceSlot + 1] = {
                ...(clonedTargetTail || cloneCell(clonedTargetHead)),
                span: 0,
            };
        }
    }
    if (sourceIsPractical && !targetIsPractical && clonedTargetTail && clonedTargetTail.span !== 0) {
        nextDiv[sourceDay][sourceSlot + 1] = clonedTargetTail;
    }

    const hasTarget = Boolean(clonedTargetHead || (sourceIsPractical && clonedTargetTail && clonedTargetTail.span !== 0));

    return {
        valid: true,
        action: hasTarget ? "swap" : "move",
        effectiveTargetSlot: snappedTargetSlot,
        targetSpan: sourceIsPractical ? 2 : 1,
        overlaps: [],
        reassignedLocations: [...new Set(reassignedLocations)],
        updatedDepartmentTimetable: updatedDeptTimetable,
    };
}

/**
 * Feature 2 Helper: List all classrooms/tutorial rooms or labs with their occupancy
 * status at (day, slotIdx) [and slotIdx+1 if isLab].
 */
export function getRoomOptionsAtSlot({ fullTimetable, resources, divKey, day, slotIdx, isLab = false }) {
    const pools = buildResourcePools(resources, fullTimetable);
    const exclude = new Set([`${divKey}|${day}|${slotIdx}`]);
    if (isLab) exclude.add(`${divKey}|${day}|${slotIdx + 1}`);

    const findBusyDiv = (roomName, sIdx) => {
        const norm = normalizeToken(roomName);
        for (const [otherDiv, daysMap] of Object.entries(fullTimetable || {})) {
            if (otherDiv === divKey) continue;
            if (exclude.has(`${otherDiv}|${day}|${sIdx}`)) continue;
            const otherCell = daysMap?.[day]?.[sIdx];
            if (!otherCell) continue;
            if (getCellLocations(otherCell, sIdx).includes(norm)) {
                return otherDiv;
            }
        }
        return null;
    };

    const list = isLab ? pools.labs : [...new Set([...pools.classrooms, ...pools.tutorialRooms])];
    return list.map((name) => {
        const busy1 = findBusyDiv(name, slotIdx);
        const busy2 = isLab && slotIdx + 1 < SLOTS_PER_DAY ? findBusyDiv(name, slotIdx + 1) : null;
        const busyIn = busy1 || busy2 || null;
        return { name, free: !busyIn, busyIn };
    });
}

/**
 * Feature 3 Helper: Check if an unallocated session can be placed in an empty slot
 * at (divKey, day, slotIdx) and return the updated department timetable if valid.
 */
export function evaluateUnallocatedPlacement({
    departmentTimetable,
    fullTimetable,
    resources = null,
    divKey,
    day,
    slotIdx,
    session,
}) {
    const completeTimetable = fullTimetable || departmentTimetable || {};
    const divGrid = departmentTimetable?.[divKey];
    if (!divGrid || !divGrid[day] || !session) {
        return { valid: false, reason: "Invalid division or day." };
    }

    const isPractical = session.category === "PRACTICAL" || session.type === "PRACTICAL" || session.type === "LAB";
    if (isPractical && (!PRACTICAL_VALID_STARTS.includes(slotIdx) || slotIdx + 1 >= SLOTS_PER_DAY)) {
        return { valid: false, reason: "2-hour Practical must start at 9:15 AM, 11:30 AM, or 2:15 PM." };
    }

    if (divGrid[day][slotIdx]) {
        return { valid: false, reason: "Slot is already occupied." };
    }
    if (isPractical && divGrid[day][slotIdx + 1]) {
        return { valid: false, reason: "Adjacent slot is occupied." };
    }

    const newCell = isPractical
        ? {
            type: "PRACTICAL",
            subject: session.subject || session.courseCode || "Practical",
            subjectName: session.subjectName || "",
            span: 2,
            fixed: false,
            batchAllocations: [
                {
                    batch: session.batch || "B1",
                    subject: session.subject || session.courseCode || "Practical",
                    faculty: session.faculty || "TBD",
                    labAssignedInitial: session.location || "LAB",
                    location: session.location || "LAB",
                    labAssignedStatus: "MANUAL",
                },
            ],
        }
        : {
            type: session.category || session.type || "LECTURE",
            subject: session.subject || session.courseCode || "Course",
            subjectName: session.subjectName || "",
            faculty: session.faculty || "TBD",
            location: session.location || "CR",
            span: 1,
            fixed: false,
            batch: session.batch || null,
        };

    const tailCell = isPractical ? { ...cloneCell(newCell), span: 0 } : null;
    const excludePositions = new Set();
    const overlaps = findSlotOverlaps({ fullTimetable: completeTimetable, divKey, day, slotIdx, cell: newCell, excludePositions });
    if (isPractical) {
        overlaps.push(...findSlotOverlaps({ fullTimetable: completeTimetable, divKey, day, slotIdx: slotIdx + 1, cell: tailCell, excludePositions }));
    }

    const pools = buildResourcePools(resources, completeTimetable);
    const locRes = resolveCellLocations({
        fullTimetable: completeTimetable,
        divKey,
        day,
        slotIdx,
        cell: newCell,
        tailCell,
        excludePositions,
        pools,
    });
    overlaps.push(...locRes.overlaps);

    if (overlaps.length > 0) {
        return { valid: false, reason: overlaps[0] };
    }

    const updatedDept = JSON.parse(JSON.stringify(departmentTimetable));
    updatedDept[divKey][day][slotIdx] = newCell;
    if (isPractical) updatedDept[divKey][day][slotIdx + 1] = tailCell;

    return { valid: true, updatedDepartmentTimetable: updatedDept };
}
