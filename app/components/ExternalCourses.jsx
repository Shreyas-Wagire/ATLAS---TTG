"use client";

import React, { useState } from "react";
import { Globe, Plus, Trash2, BookOpen } from "lucide-react";
import { useAppFeedback } from "./AppFeedbackProvider";

export default function ExternalCourses({ yearWiseData = {}, onUpdateYearWiseData, setYearWiseData, activeDepartment = "" }) {
    const { notifySuccess, notifyError, confirmDelete } = useAppFeedback();
    const yearsList = Object.keys(yearWiseData);
    const [year, setYear] = useState(yearsList[0] || "");
    const [subject, setSubject] = useState("");
    const [faculty, setFaculty] = useState("");
    const [location, setLocation] = useState("");
    const [lectures, setLectures] = useState(2);
    const [tutorials, setTutorials] = useState(0);
    const [practicals, setPracticals] = useState(0);
    const [selectedDivs, setSelectedDivs] = useState(["A", "B", "C"]);
    const [formError, setFormError] = useState("");

    const activeYear = yearsList.includes(year) ? year : (yearsList[0] || "");
    const applyUpdate = onUpdateYearWiseData || setYearWiseData;

    const toggleDiv = (div) => {
        setSelectedDivs((prev) =>
            prev.includes(div) ? prev.filter((d) => d !== div) : [...prev, div]
        );
    };

    const externalCoursesList = yearsList.flatMap((yr) =>
        (yearWiseData[yr] || [])
            .map((course, idx) => ({ ...course, _year: yr, _idx: idx }))
            .filter((course) => course.isExternal)
    );

    const handleAddExternal = (e) => {
        e.preventDefault();
        if (!activeYear) {
            const msg = "No academic year available. Upload a Load sheet first.";
            setFormError(msg);
            notifyError("Cannot inject course", [msg]);
            return;
        }
        if (!subject.trim()) {
            const msg = "Please enter a Course Title.";
            setFormError(msg);
            notifyError("Missing Course Title", [msg]);
            return;
        }
        if (selectedDivs.length === 0) {
            const msg = "Select at least one division (A, B, or C).";
            setFormError(msg);
            notifyError("No division selected", [msg]);
            return;
        }
        setFormError("");

        const facValue = (faculty.trim() || "EXT-PROF").toUpperCase();
        const divisions = {};
        selectedDivs.forEach((d) => {
            divisions[d] = facValue;
        });

        const lCount = Math.max(0, Number(lectures) || 0);
        const tCount = Math.max(0, Number(tutorials) || 0);
        const pCount = Math.max(0, Number(practicals) || 0);

        const newCourse = {
            year: activeYear,
            department: activeDepartment || undefined,
            subject: subject.trim(),
            courseName: subject.trim(),
            courseCode: `EXT-${subject.trim().replace(/[^A-Za-z0-9]/g, "").slice(0, 5).toUpperCase() || "101"}`,
            faculty: facValue,
            location: location.trim() || "CR-EXT",
            L: lCount,
            T: tCount,
            P: pCount,
            lectures: lCount,
            tutorials: tCount,
            practicals: pCount,
            lectureCount: lCount,
            tutorialCount: tCount,
            practicalCount: pCount,
            divisions,
            batches: {},
            type: lCount === 0 && tCount === 0 && pCount > 0 ? "PRACTICAL" : "LECTURE",
            isExternal: true,
        };

        const updated = { ...yearWiseData };
        updated[activeYear] = [...(updated[activeYear] || []), newCourse];

        applyUpdate(updated);
        notifySuccess(`Injected external course "${newCourse.subject}"`, [
            `${activeYear} (${selectedDivs.join(", ")}) · Synced with Course Load.`,
        ]);
        setSubject("");
        setFaculty("");
        setLocation("");
    };

    const handleDeleteExternal = (targetYear, targetIdx, title) => {
        confirmDelete({
            title: "Remove External Course",
            message: `Are you sure you want to remove "${title}" from ${targetYear}?`,
            confirmLabel: "Remove Course",
            onConfirm: () => {
                const updated = { ...yearWiseData };
                updated[targetYear] = (updated[targetYear] || []).filter((_, i) => i !== targetIdx);
                applyUpdate(updated);
                notifySuccess(`Removed external course "${title}" from ${targetYear}.`);
            },
        });
    };

    return (
        <div className="atlas-settings-card rounded-[22px] bg-white border border-[#e1e9e6] shadow-[0_12px_40px_-32px_rgba(20,57,51,0.3)] overflow-hidden">
            <div className="px-5 sm:px-6 py-5 bg-white border-b border-[#edf1ef] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#edf6f3] border border-[#dcebe6] flex items-center justify-center text-[#3730a3]">
                        <Globe className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold tracking-tight text-[#142d2a]">
                            Inter-Department & External Courses
                        </h3>
                        <p className="text-xs text-[#71817d] mt-0.5">
                            Inject cross-faculty electives or external department load directly into {activeDepartment || "the schedule"}
                        </p>
                    </div>
                </div>
                <span className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#f1f7f4] text-[#3e6c5e] border border-[#dcebe3]">
                    {externalCoursesList.length} External Course{externalCoursesList.length !== 1 ? "s" : ""}
                </span>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
                <form onSubmit={handleAddExternal} className="p-5 rounded-2xl bg-[#f7f9f8] border border-[#e7eeeb] space-y-4">
                    <h4 className="text-xs font-extrabold uppercase text-[#3730a3] tracking-wider">
                        Add External Course Load
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Target Academic Year
                            </label>
                            <select
                                value={activeYear}
                                onChange={(e) => setYear(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] focus:outline-none focus:border-[#4338ca]"
                            >
                                {yearsList.length === 0 ? (
                                    <option value="">No years loaded</option>
                                ) : (
                                    yearsList.map((y) => (
                                        <option key={y} value={y}>{y}</option>
                                    ))
                                )}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Course Title
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Cyber Law & Ethics"
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Assigned Faculty Initials
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. EXT1"
                                value={faculty}
                                onChange={(e) => setFaculty(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                                Assigned Location / Room
                            </label>
                            <input
                                type="text"
                                placeholder="e.g. Hall-B"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a] placeholder-[#94a3b8] focus:outline-none focus:border-[#4338ca]"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-end gap-4">
                        <div className="grid grid-cols-3 gap-3 max-w-sm">
                            <div>
                                <label className="block text-[11px] font-bold text-[#64748b] mb-1">Lectures/Wk</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={lectures}
                                    onChange={(e) => setLectures(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-[#64748b] mb-1">Tutorials/Wk</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={tutorials}
                                    onChange={(e) => setTutorials(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-[#64748b] mb-1">Practicals/Wk</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={practicals}
                                    onChange={(e) => setPracticals(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-white border border-[#b8ccc8] text-xs font-bold text-[#0f172a]"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-[#64748b] mb-1">Apply to Divisions</label>
                            <div className="flex items-center gap-1.5">
                                {["A", "B", "C"].map((d) => {
                                    const active = selectedDivs.includes(d);
                                    return (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => toggleDiv(d)}
                                            className={`px-3 py-2 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                                                active
                                                    ? "bg-[#4338ca] text-white border-[#4338ca]"
                                                    : "bg-white text-[#64748b] border-[#b8ccc8]"
                                            }`}
                                        >
                                            Div {d}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {formError && <p className="text-xs font-bold text-rose-700">{formError}</p>}

                    <div className="flex justify-end pt-1">
                        <button
                            type="submit"
                            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#4338ca] hover:bg-[#3730a3] text-white text-xs font-extrabold transition-all shadow-xs cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Inject External Course</span>
                        </button>
                    </div>
                </form>

                {/* Active External Courses List */}
                <div className="space-y-3">
                    <h4 className="text-xs font-extrabold uppercase text-[#3730a3] tracking-wider">
                        Injected External Courses ({externalCoursesList.length})
                    </h4>
                    {externalCoursesList.length === 0 ? (
                        <div className="p-6 rounded-xl bg-[#ebf4f2]/40 border border-[#b8ccc8] text-center text-[#64748b] text-xs font-medium">
                            No external courses injected yet. Add one above to include it in Course Load and timetable generation.
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {externalCoursesList.map((course) => (
                                <div
                                    key={`${course._year}-${course._idx}`}
                                    className="p-3.5 rounded-xl bg-white border border-[#b8ccc8] flex flex-wrap items-center justify-between gap-3 shadow-2xs"
                                >
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="px-2.5 py-1 rounded-md bg-[#eef2ff] text-[#3730a3] border border-[#c7d2fe] font-extrabold">
                                            {course._year}
                                        </span>
                                        <span className="flex items-center gap-1 font-extrabold text-[#0f172a]">
                                            <BookOpen className="w-3.5 h-3.5 text-[#4338ca]" />
                                            {course.subject}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[11px]">
                                            L-T-P: {course.L ?? course.lectures ?? 0}-{course.T ?? course.tutorials ?? 0}-{course.P ?? course.practicals ?? 0}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200 font-bold text-[11px]">
                                            Faculty: {course.faculty}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-900 border border-teal-200 font-bold text-[11px]">
                                            Divisions: {Object.keys(course.divisions || {}).join(", ") || "All"}
                                        </span>
                                        {course.location && (
                                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-bold text-[11px]">
                                                Room: {course.location}
                                            </span>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteExternal(course._year, course._idx, course.subject)}
                                        className="p-1.5 rounded-md hover:bg-red-50 text-[#64748b] hover:text-red-600 transition-colors cursor-pointer"
                                        title="Remove External Course"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
