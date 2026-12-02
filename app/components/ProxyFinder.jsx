"use client";

import React, { useMemo, useState } from "react";
import { UserCheck, MapPin, Search, Clock, Users } from "lucide-react";

const BASE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SLOTS = [
    "9.15 - 10.15 AM",
    "10.15 - 11.15 AM",
    "11.30 - 12.30 PM",
    "12.30 - 1.30 PM",
    "2.15 - 3.15 PM",
    "3.15 - 4.15 PM",
];

export default function ProxyFinder({
    fullTimetable = {},
    facultyTimetable = {},
    locationTimetable = {},
    resources = {},
}) {
    const hasSaturday = useMemo(
        () => Object.values(fullTimetable || {}).some((d) => Array.isArray(d?.Saturday)),
        [fullTimetable]
    );
    const DAYS = hasSaturday ? ALL_DAYS : BASE_DAYS;
    const [day, setDay] = useState("Monday");
    const [slotIdx, setSlotIdx] = useState(0);
    const [query, setQuery] = useState("");

    const analysis = useMemo(() => {
        const allFaculty = new Set(Object.keys(facultyTimetable || {}));
        const allRooms = new Set([
            ...Object.keys(locationTimetable || {}),
            ...(resources?.classrooms || []),
            ...(resources?.labs || []),
            ...(resources?.tutorialRooms || []),
        ].filter(Boolean));

        const busyFacultyMap = new Map(); // fac -> "Div (Subj · Room)"
        const busyRoomMap = new Map(); // room -> "Div (Subj · Fac)"

        Object.entries(fullTimetable || {}).forEach(([divKey, daysMap]) => {
            const cell = daysMap?.[day]?.[slotIdx];
            if (!cell) return;

            const markFac = (f, subj, loc) => {
                const key = String(f || "").trim();
                if (!key || ["TBD", "PROF", "FIXED"].includes(key.toUpperCase())) return;
                allFaculty.add(key);
                if (!busyFacultyMap.has(key)) {
                    busyFacultyMap.set(key, `${divKey} · ${subj || cell.type}${loc ? ` (${loc})` : ""}`);
                }
            };

            const markRoom = (loc, subj, fac) => {
                const key = String(loc || "").trim();
                if (!key || ["TBD", "CR", "LAB"].includes(key.toUpperCase())) return;
                allRooms.add(key);
                if (!busyRoomMap.has(key)) {
                    busyRoomMap.set(key, `${divKey} · ${subj || cell.type}${fac ? ` (${fac})` : ""}`);
                }
            };

            if (Array.isArray(cell.batchAllocations) && cell.batchAllocations.length > 0) {
                cell.batchAllocations.forEach((a) => {
                    markFac(a.faculty, a.subject || cell.subject, a.labAssignedInitial || a.location);
                    markRoom(a.labAssignedInitial || a.location, a.subject || cell.subject, a.faculty);
                });
            } else {
                markFac(cell.faculty, cell.subject, cell.location);
                markRoom(cell.location, cell.subject, cell.faculty);
            }

            if (Array.isArray(cell.tutorialAllocations)) {
                cell.tutorialAllocations.forEach((t) => {
                    if (t.labSubSlot === undefined || t.labSubSlot === slotIdx) {
                        markFac(t.faculty, t.subject, t.location);
                        markRoom(t.location, t.subject, t.faculty);
                    }
                });
            }
        });

        const q = query.trim().toLowerCase();
        const matchesQuery = (name) => !q || name.toLowerCase().includes(q);

        const freeFaculty = [...allFaculty]
            .filter((f) => !busyFacultyMap.has(f) && matchesQuery(f))
            .sort()
            .map((f) => {
                const daySlots = facultyTimetable?.[f]?.[day] || [];
                const dayCount = daySlots.filter(Boolean).length;
                return { name: f, dayHours: dayCount };
            });

        const busyFaculty = [...busyFacultyMap.entries()]
            .filter(([f]) => matchesQuery(f))
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([name, info]) => ({ name, info }));

        const freeRooms = [...allRooms]
            .filter((r) => !busyRoomMap.has(r) && matchesQuery(r))
            .sort();

        return { freeFaculty, busyFaculty, freeRooms };
    }, [fullTimetable, facultyTimetable, locationTimetable, resources, day, slotIdx, query]);

    return (
        <div className="rounded-2xl bg-white border border-[#D3E6E2] p-5 space-y-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1ef] pb-4">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#eef2ff] border border-[#c7d2fe] flex items-center justify-center text-[#3730a3]">
                        <UserCheck className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-extrabold text-[#0f172a]">
                            Proxy / Substitute Teacher &amp; Free Room Finder
                        </h3>
                        <p className="text-xs text-[#64748b]">
                            Select any day and slot to instantly find available faculty and open classrooms/labs across the college.
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={day}
                        onChange={(e) => setDay(e.target.value)}
                        className="h-9 px-3 rounded-xl border border-[#b8ccc8] bg-[#f7f9f8] text-xs font-bold text-[#0f172a] cursor-pointer"
                    >
                        {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select
                        value={slotIdx}
                        onChange={(e) => setSlotIdx(Number(e.target.value))}
                        className="h-9 px-3 rounded-xl border border-[#b8ccc8] bg-[#f7f9f8] text-xs font-bold text-[#0f172a] cursor-pointer"
                    >
                        {SLOTS.map((s, idx) => <option key={s} value={idx}>{s}</option>)}
                    </select>
                    <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 absolute left-3 text-[#64748b] pointer-events-none" />
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Filter faculty or room..."
                            className="h-9 pl-8 pr-3 rounded-xl border border-[#b8ccc8] bg-white text-xs font-semibold text-[#0f172a] focus:outline-none focus:border-[#4338ca]"
                        />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                {/* Free Faculty */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                            <Users className="w-4 h-4 text-emerald-600" />
                            Free Faculty ({analysis.freeFaculty.length})
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700">{day} · {SLOTS[slotIdx]}</span>
                    </div>
                    {analysis.freeFaculty.length === 0 ? (
                        <p className="text-[11px] text-[#64748b]">No free faculty matching filter at this slot.</p>
                    ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-60 overflow-y-auto">
                            {analysis.freeFaculty.map((f) => (
                                <span
                                    key={f.name}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-950 font-extrabold text-[11px]"
                                    title={`${f.dayHours} hr(s) scheduled on ${day}`}
                                >
                                    <span>{f.name}</span>
                                    <span className="text-[9.5px] font-semibold text-emerald-700">({f.dayHours}h today)</span>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Free Rooms & Labs */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="font-extrabold text-indigo-950 flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-indigo-600" />
                            Free Rooms &amp; Labs ({analysis.freeRooms.length})
                        </span>
                    </div>
                    {analysis.freeRooms.length === 0 ? (
                        <p className="text-[11px] text-[#64748b]">No free rooms matching filter at this slot.</p>
                    ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-60 overflow-y-auto">
                            {analysis.freeRooms.map((room) => (
                                <span
                                    key={room}
                                    className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-950 font-extrabold text-[11px]"
                                >
                                    {room}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Busy Faculty */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-slate-500" />
                            Currently Teaching ({analysis.busyFaculty.length})
                        </span>
                    </div>
                    {analysis.busyFaculty.length === 0 ? (
                        <p className="text-[11px] text-[#64748b]">No faculty teaching at this slot.</p>
                    ) : (
                        <div className="space-y-1.5 max-h-60 overflow-y-auto">
                            {analysis.busyFaculty.map((item) => (
                                <div key={item.name} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-slate-200 text-[11px]">
                                    <span className="font-extrabold text-slate-900">{item.name}</span>
                                    <span className="truncate text-slate-500 font-medium">{item.info}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
