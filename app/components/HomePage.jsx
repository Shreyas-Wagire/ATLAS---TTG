"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { 
    Sparkles, Cpu, ShieldCheck, Layers, ArrowRight, Download,
    CheckCircle2, Users, FileSpreadsheet, BarChart3, Database, Calendar, Building2, Search,
    BookOpen, Beaker, X, ChevronRight,
    Activity, Clock, Sliders, Compass, Upload, Settings2, WandSparkles,
    CircleCheck, ArrowUpRight, Timer, AlertCircle, GraduationCap
} from "lucide-react";
import ShimmerButton from "./ui/ShimmerButton";
import { useProductTour } from "./ProductTourProvider";

const V90_RELEASE_NOTES = [
    { icon: FileSpreadsheet, title: "Import Manually Created Timetable (.xlsx)", detail: "Upload any existing division or Master Timetable Excel sheet directly in Stage 1 to inspect faculty/room clashes, compute workload & utilization, and edit slots interactively in Stage 4." },
    { icon: Users, title: "Proxy / Substitute Teacher & Free Resource Finder", detail: "Added a dedicated Proxy Finder tab in Stage 4 showing available faculty (with today's lecture load), free rooms/labs, and busy instructors for any Day and Time Slot." },
    { icon: Database, title: "Workspace Backup & Restore (.atlas.json) + Semester Rollover", detail: "Export and restore full semester workspaces as portable .atlas.json files, or clone an existing semester setup into a new Academic Year with one click." },
    { icon: Layers, title: "Visual Side-by-Side Slot Diff", detail: "Compare your active timetable against any saved version slot-by-slot in Stage 5 to review every moved, added, or changed lecture and lab." },
    { icon: BarChart3, title: "Daily Load Heatmap", detail: "View Monday–Friday slot density and weekly totals (/30) per division inside Stage 5 Overview Metrics to spot overloaded days immediately." },
    { icon: Building2, title: "Custom Institution Branding & Signatures on Exports", detail: "Configure College Name, Department Header, Academic Year, and HOD/Principal signature lines in Stage 6 to stamp onto exported Excel sheets." },
    { icon: CheckCircle2, title: "Clean Merged Excel Exports & Focused Cell Inspector", detail: "Improved Excel exports with conflict-free merged 2-hour practicals, recess/class headers, wrapped centered text, proper row heights, plus viewport-aware Cell Inspector popups." },
];

const V89_RELEASE_NOTES = [
    { icon: Activity, title: "Undo / Redo Edit History (Ctrl+Z / Ctrl+Y)", detail: "Added a 15-step undo/redo stack for drag-and-drop moves, swaps, cell overrides, and manual placements with Stage 4 toolbar buttons and keyboard shortcuts." },
    { icon: Sliders, title: "Floating Cell Inspector (Room/Lab Override & Pinning)", detail: "Click any timetable slot to open a viewport-aware floating popover with Free/Busy room status, per-batch lab overrides, Pin/Lock toggle, and focused cell highlighting." },
    { icon: Search, title: "Visual Highlight Free Slots & Click-to-Place", detail: "Click 'Find Free Slots' on any unallocated session in Stage 5 to jump to Stage 4, highlight all conflict-free slots in green, and place the session in one click." },
    { icon: Download, title: "Bulk Distribution Pack (ZIP)", detail: "Export individual Division and Faculty Excel workbooks bundled into a single department-scoped .zip archive from Stage 6." },
    { icon: ShieldCheck, title: "Soft Preferences & Fairness Scoring", detail: "Added 'Avoid First/Last Slot (9:15 & 3:15)' and 'Max 2 Consecutive Hours' soft rules in Stage 2 with live fairness scoring in Stage 5." },
    { icon: FileSpreadsheet, title: "Official Excel Template & Auto-Fixer", detail: "Added a downloadable ATLAS_Official_Template.xlsx in Stage 1 and automatic spreadsheet formatting cleanup on upload." },
];

const V78_RELEASE_NOTES = [
    { icon: Cpu, title: "PE Shared Electives, Global PR-Batch & Whole-Div Tutorials", detail: "Added simultaneous Professional Elective (PE) scheduling across divisions, Global sheet L-T-P + 12-batch faculty + PR-Batch lab reservations, and whole-division Classroom tutorials." },
    { icon: Layers, title: "Interactive Drag-and-Drop Grid & Auto Location Reassignment", detail: "Drag lectures, tutorials, or 2-hour lab blocks to move or swap with live overlap detection, automatic fallback lab/classroom reassignment, and instant sync across all views." },
    { icon: Sliders, title: "Stage 2 Fixes & Stage 5/6 Consolidation", detail: "Fixed Global Constraints, PE Sync Rules, External Courses, and Course Load L=0 display; moved all Analytics into Stage 5 and made Stage 6 a dedicated Export Station." },
    { icon: FileSpreadsheet, title: "Per-Entity & Department-Scoped Exports", detail: "Added individual formatted sheets for every Faculty, Location, and Batch alongside Master Timetable, Analytics, and Department Scope filtering in XLSX and PDF." },
    { icon: ShieldCheck, title: "5s Bottom-Right Toasts, Delete Guards & Sound Control Panel", detail: "Added global 5-second bottom-right notifications, confirmation modals for every deletion, /sfx audio cues (click, success, danger, generation), and a floating Sound Control Panel." },
    { icon: Sparkles, title: "Smooth Blur-Text & Reveal Animations", detail: "Added smooth blur-in reveal animations across the Home Page hero, scroll sections, and Studio stage transitions with reduced-motion accessibility support." },
];

const V67_RELEASE_NOTES = [
    { icon: Layers, title: "Workspace navigation and department context", detail: "Added clear view switching, semester context, stage navigation, and department tabs so users can move through college-wide workflows without losing their place." },
    { icon: FileSpreadsheet, title: "Workbook setup and department progress", detail: "Added department overview cards, configuration and review progress, and clearer workbook validation and generation feedback." },
    { icon: Activity, title: "Schedule review workbench", detail: "Added conflict and unallocated-session review, schedule comparisons, resource balance, and validated manual session moves." },
    { icon: Download, title: "Flexible exports", detail: "Added department-wise XLSX downloads, worksheet selection, custom filenames, and print-ready PDF output through the browser print dialog." },
    { icon: Cpu, title: "Responsive layouts and custom 404", detail: "Improved narrow-screen editing controls and touch scrolling for wide tables, and added a branded not-found page with a route back to ATLAS." },
    { icon: Search, title: "Workspace dashboard refinements", detail: "Improved workspace search, status filters, lifecycle actions, and responsive cards for semester management." },
];

const V65_RELEASE_NOTES = [
    { icon: Database, title: "Multi-department workbook parser", detail: "Recognizes department-scoped workbook sheets, parses their course loads and scheduling inputs, and validates workbook structure before generation." },
    { icon: Cpu, title: "Unified college-wide generation", detail: "Coordinates department schedules through shared college occupancy so faculty, rooms, labs, and tutorial spaces are considered across the institution." },
    { icon: Users, title: "Canonical faculty registry", detail: "Resolves shared faculty identities across departments and disambiguates duplicate initials for consistent scheduling and reports." },
    { icon: Building2, title: "Department-aware resource tracking", detail: "Tracks department ownership and current scheduling context while maintaining college-wide availability for shared resources." },
    { icon: BarChart3, title: "Master and department reports", detail: "Produces combined timetables with per-department allocation results, diagnostics, workload and resource summaries, and validation results." },
    { icon: Clock, title: "Persistent college workspaces", detail: "Stores department configuration, generation results, review status, schedule comparison snapshots, and audit events in semester workspaces." },
];

/* ── Scroll-reveal hook for subtle micro-transitions ──────────────── */
function useRevealOnScroll() {
    const ref = useRef(null);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.classList.add("visible");
                    observer.unobserve(el);
                }
            },
            { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    return ref;
}

/* ── Reveal Wrapper Component ─────────────────────────────────────── */
function RevealSection({ children, className = "", delay = 0, id }) {
    const ref = useRevealOnScroll();
    return (
        <section
            id={id}
            ref={ref}
            className={`section-reveal ${className}`}
            style={{ transitionDelay: `${delay}ms` }}
        >
            {children}
        </section>
    );
}

export default function HomePage({ onLaunchStudio }) {
    const [showChangelog, setShowChangelog] = useState(false);
    const [changelogVersion, setChangelogVersion] = useState("all"); // release filter
    const [workflowStep, setWorkflowStep] = useState(2);
    const [comparisonMode, setComparisonMode] = useState("atlas");
    const reduceMotion = useReducedMotion();
    const mounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    );

    const { startTour } = useProductTour();

    useEffect(() => {
        if (!showChangelog) return;
        const handleKeyDown = (e) => {
            if (e.key === "Escape") setShowChangelog(false);
        };
        window.addEventListener("keydown", handleKeyDown);
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = originalOverflow;
        };
    }, [showChangelog]);

        return (
        <div className="relative overflow-hidden text-[#17212B]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,255,255,0.25),transparent_58%)]" />
            <div className="mx-auto max-w-[1320px] px-4 pb-16 sm:px-6 lg:px-10">
                <section className="relative grid min-h-[670px] items-center gap-12 pb-20 pt-12 lg:grid-cols-[0.88fr_1.12fr] lg:gap-8 lg:pb-28 lg:pt-16">
                    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }} className="relative z-10 mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
                        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/15 px-3.5 py-2 text-[11px] font-semibold tracking-wide text-white shadow-sm backdrop-blur-md">
                            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-60"/><span className="relative inline-flex h-2 w-2 rounded-full bg-white"/></span>
                            Academic scheduling, thoughtfully coordinated
                            <button type="button" onClick={() => setShowChangelog(true)} className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white transition hover:bg-white/30">v9 · What&apos;s new</button>
                        </div>
                        <h1 className="text-balance text-[3.2rem] font-extrabold leading-[0.98] tracking-[-0.065em] text-white sm:text-6xl lg:text-[4.6rem]">Your campus.<br/><span className="text-[#d9f0ff]">In sync.</span></h1>
                        <p className="mx-auto mt-6 max-w-lg text-pretty text-[15px] leading-7 text-white/90 sm:text-base lg:mx-0">Turn course loads, faculty availability, and room rules into a timetable your whole college can move forward with.</p>
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                            <ShimmerButton onClick={onLaunchStudio} variant="primary" className="h-12 rounded-full px-6 text-sm font-bold shadow-[0_14px_30px_-16px_rgba(0,55,100,0.65)]"><span>Explore workspaces</span><ArrowRight className="h-4 w-4"/></ShimmerButton>
                            <a href="/Atlas-template-file.xlsx" download="Atlas-template-file.xlsx" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/55 bg-white/15 px-5 text-sm font-semibold text-white backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white/25"><Download className="h-4 w-4"/>Get the Excel template</a>
                        </div>
                        <div className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[11px] font-medium text-white/85 lg:justify-start"><span className="inline-flex items-center gap-1.5"><CircleCheck className="h-3.5 w-3.5"/> College-wide coordination</span><span className="inline-flex items-center gap-1.5"><CircleCheck className="h-3.5 w-3.5"/> Conflict-aware scheduling</span></div>
                        <div className="mt-6 flex justify-center gap-4 lg:justify-start"><Link href="/how-to-use" className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 transition hover:text-white">How ATLAS works <ArrowUpRight className="h-3.5 w-3.5"/></Link><button type="button" onClick={() => startTour()} className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 transition hover:text-white"><Compass className="h-3.5 w-3.5"/>Take a tour</button></div>
                    </motion.div>

                    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 26, rotate: 1.2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }} className="relative mx-auto w-full max-w-[690px] lg:ml-auto">
                        <div className="absolute -inset-5 -z-10 rounded-[2.5rem] bg-white/15 blur-2xl"/>
                        <div className="overflow-hidden rounded-[26px] border border-[#dce8ef] bg-white shadow-[0_28px_70px_-48px_rgba(20,57,51,0.45)] sm:rounded-[30px]">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6edf2] bg-[#fbfcfb] px-4 py-3.5 sm:px-6">
                                <div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf6ff] text-[#0076b5]"><Calendar className="h-4 w-4"/></span><div><div className="text-xs font-extrabold text-[#17212B]">CS · Semester 5</div><div className="mt-0.5 text-[10px] text-slate-500">Weekly timetable · AY 2026–27</div></div></div>
                                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4F1] px-2.5 py-1.5 text-[10px] font-bold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/>Optimized</div>
                            </div>
                            <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-6"><div><div className="text-sm font-extrabold tracking-tight text-[#17212B]">Division CS-A</div><div className="mt-0.5 text-[10px] text-slate-500">5 days <span className="mx-1 text-[#64748b]">/</span> 30 sessions <span className="mx-1 text-[#64748b]">/</span> 3 departments</div></div><div className="flex -space-x-2"><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-[#dbeafe] text-[8px] font-bold text-blue-700">CS</span><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-[#ede9fe] text-[8px] font-bold text-violet-700">IT</span><span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-slate-100 text-[8px] font-bold text-slate-600">+1</span></div></div>
                            <div className="overflow-x-auto px-3 pb-4 sm:px-5"><div className="min-w-[500px]">
                                <div className="grid grid-cols-[58px_repeat(5,minmax(0,1fr))] gap-1.5 pb-2 pt-3 text-center text-[9px] font-bold uppercase tracking-wider text-slate-400"><span>Time</span>{["Mon","Tue","Wed","Thu","Fri"].map(day=><span key={day}>{day}</span>)}</div>
                                <div className="space-y-1.5">
                                    {[
                                        {time:"09:00",cells:[["Data Structures","C-204","blue"],["Operating Systems","C-105","violet"],["Database Systems","C-204","cyan"],["Networks","C-108","blue"],["Data Structures","C-205","violet"]]},
                                        {time:"10:00",cells:[["Networks","C-204","cyan"],["Database Systems","C-105","blue"],["Operating Systems","C-204","violet"],["Data Structures","C-108","cyan"],["Free period","","empty"]]},
                                        {time:"11:15",cells:[["DS Lab · B1","Lab 02","lab"],["Tutorial","C-105","empty"],["Networks","C-204","blue"],["DB Lab · B2","Lab 01","lab"],["Operating Systems","C-205","violet"]]},
                                        {time:"12:15",cells:[["Free period","","empty"],["Data Structures","C-105","cyan"],["Tutorial","C-204","empty"],["Networks","C-108","blue"],["Database Systems","C-205","violet"]]},
                                    ].map((row,rowIndex)=><div key={row.time} className="grid grid-cols-[58px_repeat(5,minmax(0,1fr))] gap-1.5"><div className="flex items-start justify-center pt-2 text-[9px] font-semibold tabular-nums text-slate-400">{row.time}</div>{row.cells.map(([course,room,tone],cellIndex)=><motion.div key={`${row.time}-${cellIndex}`} initial={reduceMotion?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:0.32,delay:0.18+rowIndex*0.09+cellIndex*0.035}} className={`min-h-[58px] rounded-xl border px-2 py-2 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm ${tone==="blue"?"border-blue-100 bg-blue-50/90 text-blue-950":tone==="violet"?"border-violet-100 bg-violet-50/90 text-violet-950":tone==="cyan"?"border-sky-100 bg-sky-50 text-sky-950":tone==="lab"?"border-[#b7e4ff] bg-[#e7f6ff] text-[#005c91]":"border-dashed border-slate-200 bg-slate-50/75 text-slate-400"}`}><div className="line-clamp-2 text-[9px] font-bold leading-3.5">{course}</div>{room&&<div className="mt-1 text-[8px] opacity-65">{room}</div>}</motion.div>)}</div>)}
                                </div>
                            </div></div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6edf2] bg-white px-4 py-3 sm:px-6"><div className="flex items-center gap-3 text-[9px] font-medium text-slate-500"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-blue-400"/>Lecture</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-violet-400"/>Tutorial</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-sky-500"/>Practical</span></div><span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700"><ShieldCheck className="h-3.5 w-3.5"/>Validated schedule</span></div>
                        </div>
                    </motion.div>
                    <div aria-hidden="true" className="pointer-events-none absolute bottom-8 left-1/2 h-12 w-px bg-gradient-to-b from-white/70 to-transparent lg:bottom-4"/>
                </section>

                <RevealSection id="atlas-workflow" className="scroll-mt-28 pb-4 pt-8 sm:pt-12">
                    <div className="mb-10 grid gap-5 md:grid-cols-[0.82fr_1fr] md:items-end"><div><span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#005B91]">From inputs to insight</span><h2 className="mt-3 max-w-xl text-3xl font-extrabold leading-tight tracking-[-0.05em] text-[#17212B] sm:text-4xl">A calmer way to build the whole week.</h2></div><p className="max-w-lg text-sm leading-6 text-[#005B91] md:justify-self-end">ATLAS brings your academic data, real campus constraints, and review tools into one guided flow.</p></div>
                    <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:items-center">
                        <div className="relative space-y-1">
                            <div aria-hidden="true" className="absolute bottom-8 left-[22px] top-8 w-px bg-gradient-to-b from-[#005B91] via-[#9ad9ff] to-[#e5f4fc]"/>
                            {[
                                {title:"Add your academic data",desc:"Bring in course loads, faculty, and campus resources.",icon:Upload},
                                {title:"Set the rules that matter",desc:"Keep fixed sessions, preferences, and availability in view.",icon:Settings2},
                                {title:"Generate a coordinated week",desc:"Let the engine place sessions across departments and spaces.",icon:WandSparkles},
                                {title:"Review, refine, and export",desc:"Check every view, resolve issues, then share the schedule.",icon:Download},
                            ].map((step,index)=>{const Icon=step.icon;const selected=workflowStep===index;return <button type="button" key={step.title} onClick={()=>setWorkflowStep(index)} className={`group relative flex w-full gap-4 rounded-2xl p-3 text-left transition duration-300 ${selected?"bg-white shadow-[0_12px_40px_-30px_rgba(0,90,145,0.42)]":"hover:bg-white/70"}`}><span className={`relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full border transition duration-300 ${selected?"border-[#005B91] bg-[#005B91] text-white shadow-[0_0_0_5px_rgba(0,91,145,0.1)]":"border-[#dce8ef] bg-white text-[#6f8999] group-hover:border-[#dce8ef] group-hover:text-[#005B91]"}`}><Icon className="h-4 w-4"/></span><span className="py-1"><span className={`block text-sm font-bold ${selected?"text-[#17212B]":"text-[#005B91]"}`}><span className="mr-2 text-[10px] font-bold text-[#005B91]">0{index+1}</span>{step.title}</span><span className={`mt-1 block text-xs leading-5 transition ${selected?"text-[#005B91]":"text-[#8b9aa5]"}`}>{step.desc}</span></span><ChevronRight className={`ml-auto mt-3 h-4 w-4 shrink-0 transition ${selected?"translate-x-0 text-[#005B91] opacity-100":"-translate-x-1 text-slate-300 opacity-0 group-hover:opacity-100"}`}/></button>})}
                        </div>
                        <div className="relative min-h-[330px] overflow-hidden rounded-[28px] bg-white p-5 sm:min-h-[390px] sm:p-8"><div aria-hidden="true" className="atlas-grid-bg absolute inset-0 opacity-50"/><div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/60 blur-2xl"/><motion.div key={workflowStep} initial={reduceMotion?false:{opacity:0,y:12,scale:0.99}} animate={{opacity:1,y:0,scale:1}} transition={{duration:0.38}} className="relative z-10 flex min-h-[290px] flex-col justify-between rounded-[22px] border border-[#dce8ef] bg-white/85 p-5 shadow-[0_20px_60px_-38px_rgba(0,80,130,0.4)] backdrop-blur sm:p-7"><div className="flex items-center justify-between"><span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold text-[#005B91]"><span className="h-1.5 w-1.5 rounded-full bg-[#005B91]"/>WORKFLOW PREVIEW · 0{workflowStep+1}/04</span><span className="text-[10px] font-semibold text-slate-400">ATLAS Engine</span></div><div className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-4">{["Courses","Faculty","Rooms","Rules"].map((label,index)=><motion.div key={label} animate={reduceMotion?{}:{y:[0,index%2?4:-4,0]}} transition={{duration:3.5+index*.3,repeat:Infinity,ease:"easeInOut"}} className={`rounded-2xl border p-3 ${index===workflowStep?"border-[#dce8ef] bg-white":"border-[#dce8ef] bg-white"}`}><div className={`mb-4 grid h-9 w-9 place-items-center rounded-xl ${index===workflowStep?"bg-[#EAF6FF] text-[#005B91]":"bg-white text-[#8295a1]"}`}>{index===0?<BookOpen className="h-4 w-4"/>:index===1?<Users className="h-4 w-4"/>:index===2?<Building2 className="h-4 w-4"/>:<Sliders className="h-4 w-4"/>}</div><div className="text-[10px] font-bold text-[#005B91]">{label}</div><div className="mt-1 text-[9px] text-slate-400">{["24 courses","18 faculty","12 spaces","6 priorities"][index]}</div></motion.div>)}</div><div className="flex items-center justify-between border-t border-[#dce8ef] pt-4"><div><div className="text-xs font-bold text-[#005B91]">{["Everything in one place","Your rules, respected","A schedule takes shape","Ready to share"][workflowStep]}</div><div className="mt-1 text-[10px] text-[#64748b]">{["A clear starting point for your department.","Availability and fixed periods stay in context.","Sessions are coordinated across shared resources.","Review divisions, faculty, and rooms in one workspace."][workflowStep]}</div></div><span className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#005B91]"><ArrowRight className="h-4 w-4"/></span></div></motion.div></div>
                    </div>
                </RevealSection>

                <RevealSection id="atlas-demo" className="scroll-mt-28 py-10 sm:py-16">
                    <div className="overflow-hidden rounded-[30px] bg-[#122737] text-white shadow-[0_28px_80px_-48px_rgba(13,45,64,0.55)]"><div className="grid lg:grid-cols-[0.72fr_1.28fr]"><div className="relative p-7 sm:p-10 lg:p-12"><div aria-hidden="true" className="absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-[#005B91]/20 blur-3xl"/><div className="relative"><span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#70cbff]">See the shift</span><h2 className="mt-4 max-w-sm text-3xl font-extrabold leading-tight tracking-[-0.05em] sm:text-4xl">From a tangle of tabs to a clear week.</h2><p className="mt-4 max-w-sm text-sm leading-6 text-white/65">Keep your attention on decisions. Let ATLAS coordinate the moving pieces.</p><div className="mt-8 inline-flex rounded-full border border-white/15 bg-white/5 p-1"><button type="button" onClick={()=>setComparisonMode("manual")} className={`rounded-full px-4 py-2 text-xs font-bold transition ${comparisonMode==="manual"?"bg-white text-[#005B91]":"text-white/65 hover:text-white"}`}>Traditional</button><button type="button" onClick={()=>setComparisonMode("atlas")} className={`rounded-full px-4 py-2 text-xs font-bold transition ${comparisonMode==="atlas"?"bg-[#005B91] text-white":"text-white/65 hover:text-white"}`}>With ATLAS</button></div><div className="mt-6 flex items-center gap-2 text-[11px] font-medium text-white/55"><Timer className="h-4 w-4 text-[#70cbff]"/>{comparisonMode==="atlas"?"From setup to a reviewable schedule":"Hours of edits, checks, and follow-ups"}</div></div></div><div className="relative min-h-[360px] overflow-hidden bg-white p-5 sm:p-8 lg:min-h-[440px] lg:p-10"><div aria-hidden="true" className="atlas-grid-bg absolute inset-0 opacity-55"/><motion.div key={comparisonMode} initial={reduceMotion?false:{opacity:0,x:18}} animate={{opacity:1,x:0}} transition={{duration:.35}} className="relative mx-auto max-w-[620px]"><div className="mb-3 flex items-center justify-between"><div className="text-xs font-bold text-[#005B91]">{comparisonMode==="atlas"?"Coordinated timetable":"Manual draft in progress"}</div><span className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${comparisonMode==="atlas"?"bg-[#E6F4F1] text-emerald-700":"bg-[#FEF3C7] text-amber-800"}`}>{comparisonMode==="atlas"?"CHECKED · READY":"NEEDS REVIEW"}</span></div><div className="overflow-hidden rounded-2xl border border-white bg-white shadow-[0_18px_50px_-32px_rgba(0,53,87,0.45)]"><div className="grid grid-cols-[66px_repeat(5,minmax(0,1fr))] border-b border-[#dce8ef] bg-white text-center text-[9px] font-bold text-slate-400"><span className="p-3">TIME</span>{["MON","TUE","WED","THU","FRI"].map(d=><span key={d} className="p-3">{d}</span>)}</div>{[0,1,2,3].map((row)=><div key={row} className="grid grid-cols-[66px_repeat(5,minmax(0,1fr))] border-b border-[#dce8ef] last:border-0"><div className="p-2.5 text-center text-[8px] font-semibold text-slate-400">{["09:00","10:00","11:15","12:15"][row]}</div>{Array.from({length:5},(_,col)=>{const manual=(row===0&&col===1)||(row===1&&col===1)||(row===2&&col===3)||(row===3&&col===0);const free=(row+col)%5===1;const filled=comparisonMode==="atlas"?!free:manual;return <div key={col} className="border-l border-[#dce8ef] p-1"><div className={`flex h-12 items-center justify-center rounded-lg px-1 text-center text-[8px] font-bold transition-all duration-300 ${filled?(comparisonMode==="atlas"?"bg-white text-[#005B91]":"bg-[#FEF3C7] text-amber-800"):comparisonMode==="manual"&&((row+col)%3===0)?"border border-dashed border-rose-200 bg-[#FEF2F2]/70 text-rose-400":"bg-white/60 text-slate-300"}`}>{filled?(comparisonMode==="atlas"?["DSA","OS","DBMS","NETWORKS","LAB"][((row*2+col)%5)]:["DSA","OS","?","LAB"][((row+col)%4)]):comparisonMode==="manual"&&((row+col)%3===0)?"⚠":"·"}</div></div>})}</div>)}</div><div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white bg-white/80 px-3.5 py-3"><span className="flex items-center gap-2 text-[10px] font-semibold text-[#005B91]">{comparisonMode==="atlas"?<ShieldCheck className="h-4 w-4 text-emerald-600"/>:<AlertCircle className="h-4 w-4 text-amber-600"/>}{comparisonMode==="atlas"?"Faculty and rooms checked together":"Conflicts still need manual checks"}</span><span className="text-[9px] font-bold text-[#7c919e]">{comparisonMode==="atlas"?"Ready to export":"Draft 03 · 7 open checks"}</span></div></motion.div></div></div></div>
                </RevealSection>

                <RevealSection id="atlas-features" className="scroll-mt-28 py-6 sm:py-12">
                    <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#005B91]">Made for real campuses</span><h2 className="mt-3 max-w-2xl text-3xl font-extrabold tracking-[-0.05em] text-[#17212B] sm:text-4xl">The details that make a timetable work.</h2></div><p className="max-w-md text-sm leading-6 text-[#005B91]">A lot happens behind a good week. ATLAS helps keep the people, places, and practicals in step.</p></div>
                    <div className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">{[
                        {title:"Automatic scheduling",desc:"Place sessions around availability, fixed periods, and course load.",icon:WandSparkles,tag:"THE ENGINE"},
                        {title:"Faculty allocation",desc:"Coordinate shared instructors and balance teaching commitments.",icon:Users,tag:"PEOPLE"},
                        {title:"Rooms & laboratories",desc:"Use campus spaces with live awareness of availability and capacity.",icon:Building2,tag:"SPACES"},
                        {title:"Practical batch planning",desc:"Group lab sessions into workable windows for batches and faculty.",icon:Beaker,tag:"PRACTICALS"},
                        {title:"Conflict detection",desc:"Surface overlaps and unallocated sessions before the schedule is shared.",icon:ShieldCheck,tag:"VALIDATION"},
                        {title:"Ready-to-use exports",desc:"Share polished Excel schedules for divisions, faculty, rooms, and batches.",icon:FileSpreadsheet,tag:"DISTRIBUTION"},
                    ].map(({title,desc,icon:Icon,tag},index)=><motion.div key={title} whileHover={reduceMotion?{}:{y:-3}} className={`group relative border-t border-[#dce8ef] py-6 ${index%3===0?"lg:pl-0": "lg:pl-6"}`}><div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-white text-[#005B91] shadow-[0_6px_20px_-14px_rgba(0,97,153,0.42)] ring-1 ring-[#e3eff6] transition group-hover:bg-white"><Icon className="h-[18px] w-[18px]"/></span><span className="text-[9px] font-extrabold tracking-[0.16em] text-[#99aab5]">{tag}</span></div><h3 className="mt-5 text-base font-extrabold tracking-tight text-[#005B91]">{title}</h3><p className="mt-2 max-w-sm text-xs leading-5 text-[#17212B]">{desc}</p></motion.div>)}</div>
                </RevealSection>

                <RevealSection className="pb-8 pt-4 sm:pb-14">
                    <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#e7f5ff] via-white to-[#f5fbff] px-6 py-10 sm:px-10 sm:py-12 lg:px-14"><div aria-hidden="true" className="absolute -right-10 -top-24 h-72 w-72 rounded-full border border-[#dce8ef]/70"/><div aria-hidden="true" className="absolute -right-2 -top-16 h-56 w-56 rounded-full border border-[#dce8ef]/50"/><div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center"><div className="max-w-2xl"><span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#005B91]"><GraduationCap className="h-4 w-4"/>Built for academic teams</span><h2 className="mt-3 text-3xl font-extrabold tracking-[-0.05em] text-[#17212B] sm:text-4xl">Make room for a better week.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-[#005B91]">Start with your semester workspace, bring in your data, and let ATLAS help you coordinate the rest.</p><div className="mt-6 flex flex-wrap gap-3"><ShimmerButton onClick={onLaunchStudio} variant="primary" className="h-12 rounded-full px-5 text-sm font-bold"><span>Open workspaces</span><ArrowRight className="h-4 w-4"/></ShimmerButton><Link href="/how-to-use" className="inline-flex h-12 items-center gap-2 rounded-full border border-[#dce8ef] bg-white px-5 text-sm font-semibold text-[#005B91] transition hover:border-[#dce8ef] hover:text-[#005B91]"><BookOpen className="h-4 w-4 text-[#005B91]"/>How to use ATLAS</Link></div></div><div className="hidden shrink-0 items-center gap-3 rounded-2xl border border-white bg-white/75 px-4 py-3 shadow-sm sm:flex"><div className="flex -space-x-2"><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-[#EAF6FF] text-[#005B91]"><Users className="h-4 w-4"/></span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-white text-[#005B91]"><Building2 className="h-4 w-4"/></span><span className="grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-white text-[#17212B]"><Calendar className="h-4 w-4"/></span></div><div><div className="text-[11px] font-extrabold text-[#005B91]">One coordinated view</div><div className="mt-1 text-[10px] text-[#64748b]">Courses · people · places</div></div></div></div></div>
                </RevealSection>
            </div>
            {showChangelog && mounted && createPortal(
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.2 }}
                    className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-[#0c2723]/40 p-3 backdrop-blur-md sm:p-6"
                    onMouseDown={(event) => { if (event.target === event.currentTarget) setShowChangelog(false); }}
                    role="presentation"
                >
                    <motion.section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="changelog-dialog-title"
                        initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.985 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.99 }}
                        transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="relative my-auto flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[28px] border border-[#dce8ef] bg-white shadow-[0_36px_100px_-38px_rgba(8,38,33,0.55)]"
                    >
                        {/* Modal Header */}
                        <div className="relative flex shrink-0 items-start justify-between gap-4 border-b border-[#dce8ef] bg-white px-5 py-5 sm:px-7 sm:py-6">
                            <div className="pointer-events-none absolute -right-10 -top-20 h-48 w-48 rounded-full bg-white blur-3xl" />
                            <div className="relative flex min-w-0 items-start gap-3.5">
                                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#dce8ef] bg-white text-[#005B91]">
                                    <Sparkles className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="mb-1 flex flex-wrap items-center gap-2">
                                        <span className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#17212B]">Release notes</span>
                                        <span className="rounded-full border border-[#dce8ef] bg-white px-2 py-0.5 text-[9px] font-extrabold text-[#005B91]">Latest · v9</span>
                                    </div>
                                    <h3 id="changelog-dialog-title" className="text-lg font-extrabold tracking-[-0.035em] text-[#17212B]">What&apos;s new in ATLAS</h3>
                                    <p className="mt-1 max-w-2xl text-xs leading-5 text-[#005B91]">Browse engine, workflow, and interface updates by release.</p>
                                </div>
                            </div>
                            <motion.button
                                type="button"
                                onClick={() => setShowChangelog(false)}
                                whileHover={{ rotate: 90, backgroundColor: "#f1f6f3" }}
                                whileTap={{ scale: 0.92 }}
                                transition={{ duration: 0.18 }}
                                className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#81918c] transition-colors hover:text-[#005B91] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40"
                                aria-label="Close changelog"
                            >
                                <X className="h-4 w-4" />
                            </motion.button>
                        </div>

                        {/* Version Filter Tabs */}
                        <div className="mx-5 mt-4 flex shrink-0 items-center gap-1 overflow-x-auto rounded-2xl border border-[#dce8ef] bg-white p-1.5 sm:mx-7">
                            {[
                                { id: "all", label: "All Updates" },
                                { id: "v9", label: "v9 • Suite & Import" },
                                { id: "v8.9", label: "v8.9 • Power Tools" },
                                { id: "v7.8", label: "v7.8 • Engine & UX" },
                                { id: "v6.7", label: "v6.7 • UI & UX" },
                                { id: "v6.5", label: "v6.5 • College Engine" },
                                { id: "v5.5", label: "v5.5 • Course Labs" },
                                { id: "v4.5", label: "v4.5 • UI & Workflows" },
                                { id: "v4.4", label: "v4.4 • Core Solver" },
                            ].map((tab) => (
                                <motion.button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setChangelogVersion(tab.id)}
                                    whileTap={{ scale: 0.97 }}
                                    className={`relative shrink-0 rounded-xl px-3.5 py-2 text-[11px] font-bold transition-colors duration-200 ${
                                        changelogVersion === tab.id ? "text-[#005B91]" : "text-[#7b8b86] hover:text-[#005B91]"
                                    }`}
                                >
                                    {changelogVersion === tab.id && <motion.span layoutId="changelog-version-active" className="absolute inset-0 rounded-xl border border-white bg-white shadow-[0_2px_8px_rgba(28,66,57,0.08)]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                                    <span className="relative">{tab.label}</span>
                                </motion.button>
                            ))}
                        </div>

                        {/* Scrollable Changelog Content */}
                        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs sm:px-7 sm:py-5">
                            {(changelogVersion === "all" || changelogVersion === "v9") && (
                                <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce8ef] pb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-[#005B91]" />
                                            <h4 className="text-sm font-extrabold text-[#005B91]">Version 9 — Manual Import, Proxy Finder &amp; Institutional Suite</h4>
                                        </div>
                                        <span className="rounded-md border border-sky-200 bg-[#EAF6FF] px-2 py-0.5 text-[10px] font-bold text-sky-800">Nov 2026 · Latest</span>
                                    </div>
                                    {V90_RELEASE_NOTES.map(({ icon: Icon, title, detail }, index) => (
                                        <div key={title} className="space-y-1 rounded-2xl border border-sky-200/70 bg-[#EAF6FF]/40 p-3.5">
                                            <div className="flex items-center gap-1.5 font-extrabold text-sky-950"><Icon className="h-4 w-4 shrink-0 text-sky-600" />{index + 1}. {title}</div>
                                            <p className="font-medium leading-relaxed text-[#005B91]">{detail}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {(changelogVersion === "all" || changelogVersion === "v8.9") && (
                                <div className="space-y-3 pt-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce8ef] pb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                                            <h4 className="text-sm font-extrabold text-[#005B91]">Version 8.9 — Power Editing, Distribution &amp; Fairness</h4>
                                        </div>
                                        <span className="rounded-md border border-[#dce8ef] bg-white px-2 py-0.5 text-[10px] font-bold text-[#17212B]">Nov 2026</span>
                                    </div>
                                    {V89_RELEASE_NOTES.map(({ icon: Icon, title, detail }, index) => (
                                        <div key={title} className="space-y-1 rounded-2xl border border-sky-200/70 bg-[#EAF6FF]/40 p-3.5">
                                            <div className="flex items-center gap-1.5 font-extrabold text-sky-950"><Icon className="h-4 w-4 shrink-0 text-sky-600" />{index + 1}. {title}</div>
                                            <p className="font-medium leading-relaxed text-[#005B91]">{detail}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {(changelogVersion === "all" || changelogVersion === "v7.8") && (
                                <div className="space-y-3 pt-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce8ef] pb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
                                            <h4 className="text-sm font-extrabold text-[#005B91]">Version 7.8 — Scheduling Engine, Drag-Drop & Interactive UX</h4>
                                        </div>
                                        <span className="rounded-md border border-teal-200 bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-bold text-teal-800">Nov 2026</span>
                                    </div>
                                    {V78_RELEASE_NOTES.map(({ icon: Icon, title, detail }, index) => (
                                        <div key={title} className="space-y-1 rounded-2xl border border-teal-200/70 bg-[#E6F4F1]/40 p-3.5">
                                            <div className="flex items-center gap-1.5 font-extrabold text-teal-950"><Icon className="h-4 w-4 shrink-0 text-teal-600" />{index + 1}. {title}</div>
                                            <p className="font-medium leading-relaxed text-[#005B91]">{detail}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {(changelogVersion === "all" || changelogVersion === "v6.7") && (
                                <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce8ef] pb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                                            <h4 className="text-sm font-extrabold text-[#005B91]">Version 6.7 — Interface & Workflow Experience</h4>
                                        </div>
                                        <span className="rounded-md border border-sky-200 bg-[#EAF6FF] px-2 py-0.5 text-[10px] font-bold text-sky-800">Oct 2026</span>
                                    </div>
                                    {V67_RELEASE_NOTES.map(({ icon: Icon, title, detail }, index) => (
                                        <div key={title} className="space-y-1 rounded-2xl border border-sky-200/70 bg-[#EAF6FF]/40 p-3.5">
                                            <div className="flex items-center gap-1.5 font-extrabold text-sky-950"><Icon className="h-4 w-4 shrink-0 text-sky-600" />{index + 1}. {title}</div>
                                            <p className="font-medium leading-relaxed text-[#005B91]">{detail}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {(changelogVersion === "all" || changelogVersion === "v6.5") && (
                                <div className="space-y-3 pt-2">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dce8ef] pb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                            <h4 className="text-sm font-extrabold text-[#005B91]">Version 6.5 — College-Wide Scheduling Engine</h4>
                                        </div>
                                        <span className="rounded-md border border-emerald-200 bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-bold text-emerald-800">Core release</span>
                                    </div>
                                    {V65_RELEASE_NOTES.map(({ icon: Icon, title, detail }, index) => (
                                        <div key={title} className="space-y-1 rounded-2xl border border-emerald-200/70 bg-[#E6F4F1]/50 p-3.5">
                                            <div className="flex items-center gap-1.5 font-extrabold text-emerald-950"><Icon className="h-4 w-4 shrink-0 text-emerald-600" />{index + 1}. {title}</div>
                                            <p className="font-medium leading-relaxed text-[#005B91]">{detail}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* ── SECTION: v5.5 RELEASES (NEW) ── */}
                            {(changelogVersion === "all" || changelogVersion === "v5.5") && (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between pb-1 border-b border-[#dce8ef]">
                                        <div className="flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <h4 className="font-extrabold text-sm text-[#005B91]">
                                                Version 5.5 — Course-Aware Lab Allocation & Physical Location Architecture
                                            </h4>
                                        </div>
                                        <span className="text-[10px] font-black text-emerald-800 bg-[#E6F4F1] px-2 py-0.5 rounded-md border border-emerald-300">
                                            v5.5 NEW
                                        </span>
                                    </div>

                                    {/* 5.5 Items */}
                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <Database className="w-4 h-4 text-emerald-600" />
                                            1. Physical Campus Infrastructure Ingestion (The 3rd Sheet Parser)
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Ingests physical college campus infrastructure from the 3rd sheet (<code>Location</code>): Classrooms, Tutorial Rooms, and Specialized Laboratories with full names, canonical initials, equipment features, and mapped course catalogs. Robust normalization handles multiline strings, dashes, slashes, and Roman numerals to eliminate string mismatches.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <Beaker className="w-4 h-4 text-emerald-600" />
                                            2. Pre-Scheduling Course-to-Lab Resolver & Scored Fallbacks
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Replaced unconstrained lab matching with deterministic course-to-lab binding. Evaluates primary mapped laboratories and scores compatible domain fallbacks based on shared physical equipment. Standardized designations (<code>PRIMARY</code>, <code>FALLBACK</code>, <code>MANUAL</code>, <code>UNRESOLVED</code>) eliminate arbitrary cross-department lab allocations and phantom courses.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <Activity className="w-4 h-4 text-emerald-600" />
                                            3. Lab Resource Pressure Integration in DAPS
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Dynamic Adaptive Priority Scheduling boosts sessions requiring scarce, highly contended laboratories (+100 to +150 score). Laboratories with zero fallback alternatives are prioritized and locked in before general rooms or slots are depleted.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <Users className="w-4 h-4 text-emerald-600" />
                                            4. Pass 0 Division Cohort Packing & 1-Batch-Per-Faculty Invariant
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Introduced Pass 0 Cohort Packing for division-wide practicals without individual batch instructors (<code>!hasBatchCols</code>): all batches attend the lab together in one 2-hour window with their division faculty, saving 3 practical slots and eliminating TY-B CM schedule saturation. Rotation electives (<code>hasBatchCols</code>) strictly enforce the 1-batch-per-faculty invariant across distinct days.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <Layers className="w-4 h-4 text-emerald-600" />
                                            5. Multi-Pass Practical Stacking (Pass 0 to Pass 5: 4 → 3 → 2 → 1)
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Unified parallel execution hierarchy: Pass 0 (Cohorts) → Pass 1 (4-batch stacks) → Pass 2 (3-batch stacks) → Pass 3 (2-batch paired stacks) → Pass 4 (2-batch afternoon blocks) → Pass 5 (Single batches). Prioritizes high cross-course diversity to rotate students across different laboratories.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                            6. Tutorial Room Allocation & Faculty Harmonization
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Batches sharing the same tutorial session and faculty member now co-occupy the assigned tutorial room simultaneously, completely eliminating tutorial room double-booking clashes.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <Sliders className="w-4 h-4 text-emerald-600" />
                                            7. Interactive UI Badges, Controlled Overrides & Diagnostic Explanations
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Eliminated UTF-8 mojibake characters in favor of clean color-coded badges (PRIMARY, FALLBACK, MANUAL, UNRESOLVED). Added Controlled Manual Override Modal preventing invalid assignments or slot collisions, plus slot-by-slot diagnostic root-cause reporting for unallocated sessions.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/70 border border-emerald-300/80 space-y-1 shadow-2xs">
                                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                                            <ShieldCheck className="w-4 h-4 text-emerald-600" />
                                            8. Empirical Benchmarks: 0 Total Clashes & 0 Unallocated Practicals
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Validated with 0 Faculty Clashes, 0 Room Clashes, 0 Lab Clashes, 0 Tutorial Room Clashes, 0 Batch Clashes, 0 Division Clashes, 0 Break Violations, and 0 Fixed Constraint Violations. Next.js 16 (Turbopack) production build compiles cleanly.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* ── SECTION: v4.5 RELEASES ── */}
                            {(changelogVersion === "all" || changelogVersion === "v4.5") && (
                                <div className="space-y-3 pt-2">
                                    <div className="flex items-center justify-between pb-1 border-b border-[#dce8ef]">
                                        <div className="flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                                            <h4 className="font-extrabold text-sm text-[#005B91]">Version 4.5 — Modern Minimal UI/UX Architecture</h4>
                                        </div>
                                        <span className="text-[10px] font-bold text-[#005B91] bg-white px-2 py-0.5 rounded-md">Oct 2026</span>
                                    </div>

                                    {/* 4.5 Items */}
                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/50 border border-emerald-200/60 space-y-1">
                                        <div className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                                            <Layers className="w-4 h-4 text-emerald-600" />
                                            1. Mathematically Centered Global Header Navigation
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Centered the main View Navigation switcher (Home / Semesters) using absolute screen-midpoint alignment, ensuring perfectly balanced aesthetics regardless of left branding or right action widths.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/50 border border-emerald-200/60 space-y-1">
                                        <div className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                                            <Sparkles className="w-4 h-4 text-emerald-600" />
                                            2. Modern & Minimal Home Page Redesign with Interactive Studio Preview
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Redesigned the entire landing experience with minimal luxury styling, subtle ambient mint glow, micro-hover transitions, and an interactive 3-view studio simulation (Division, Faculty Load, and Lab Allocation).
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/50 border border-emerald-200/60 space-y-1">
                                        <div className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                                            <BookOpen className="w-4 h-4 text-emerald-600" />
                                            3. Structured Academic Year Selection & Simplified Semester Creation
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Upgraded free-form year text into a standard Academic Year selector (AY 2024-25, AY 2025-26, etc.) with quick chips and custom format options. Removed student year of study (FE/SE/TE/BE) clutter for a clean, streamlined semester setup.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/50 border border-emerald-200/60 space-y-1">
                                        <div className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                                            <BarChart3 className="w-4 h-4 text-emerald-600" />
                                            4. Accurate Metric Engine & Resilient Quality Scoring
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Resolved property discrepancies between validation metrics, allocation percentages, and quality scores. Cards now dynamically compute and display real values (e.g. 100% Allocation, 0 Conflicts, 100 Quality Score) with fallback timetable inspection for legacy saved workspaces.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-[#E6F4F1]/50 border border-emerald-200/60 space-y-1">
                                        <div className="font-extrabold text-emerald-900 flex items-center gap-1.5">
                                            <Users className="w-4 h-4 text-emerald-600" />
                                            5. Dedicated Team Showcase Modal & Credits
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Added an interactive Development Team showcase modal honoring the project lead, algorithm architects, systems engineers, and academic domain advisors.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* ── SECTION: v4.4 RELEASES ── */}
                            {(changelogVersion === "all" || changelogVersion === "v4.4") && (
                                <div className="space-y-3 pt-2">
                                    <div className="flex items-center justify-between pb-1 border-b border-[#dce8ef]">
                                        <div className="flex items-center gap-2">
                                            <span className="w-2.5 h-2.5 rounded-full bg-[#005B91]" />
                                            <h4 className="font-extrabold text-sm text-[#005B91]">Version 4.4 — Core Multi-Course Parallel Algorithm</h4>
                                        </div>
                                        <span className="text-[10px] font-bold text-[#005B91] bg-white px-2 py-0.5 rounded-md">Architecture</span>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-white/70 border border-[#dce8ef]/60 space-y-1">
                                        <div className="font-extrabold text-[#005B91] flex items-center gap-1.5">
                                            <Layers className="w-4 h-4 text-[#005B91]" />
                                            1. Multi-Course Parallel Practical Stacking (4 → 3 → 2 → 1)
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Practicals from <strong>different courses</strong> (e.g. COA-S2, CP-S3, DSA-S4, OS-S1) are stacked in the same 2-hour window. Absolute priority hierarchy (4 → 3 → 2 → 1) commits the maximum possible stack first. Includes cross-course preference to favor diverse course sets and deterministic tie-breaking.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-white/70 border border-[#dce8ef]/60 space-y-1">
                                        <div className="font-extrabold text-[#005B91] flex items-center gap-1.5">
                                            <Cpu className="w-4 h-4 text-[#005B91]" />
                                            2. College-Wide Master Scheduling Priority & CollegeOccupancy
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Replaced independent department runs with a unified institutional pipeline: 1. Global Sessions → 2. Practical Stacking → 3. Synchronized Common-Time → 4. Tutorials → 5. Lectures → 6. CASC Cascade Repair → 7. Optimization. Global reservations remain 100% immutable.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-white/70 border border-[#dce8ef]/60 space-y-1">
                                        <div className="font-extrabold text-[#005B91] flex items-center gap-1.5">
                                            <Sparkles className="w-4 h-4 text-[#005B91]" />
                                            3. Course-Preserving Global Cascade Repair (CASC)
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Automated multi-hop slot relocation for stuck sessions. Preserves 100% invariant course-faculty bindings without hallucinated reassignments. Relocates 2-hour practicals atomically without crossing break boundaries or displacing global sessions.
                                        </p>
                                    </div>

                                    <div className="p-3.5 rounded-2xl bg-white/70 border border-[#dce8ef]/60 space-y-1">
                                        <div className="font-extrabold text-[#005B91] flex items-center gap-1.5">
                                            <BookOpen className="w-4 h-4 text-[#005B91]" />
                                            4. Dynamic Priority Scheduling (DAPS) & Resource Contention (RCAA)
                                        </div>
                                        <p className="text-[#005B91] font-medium leading-relaxed">
                                            Replaced static ordering with multi-factor scarcity ranking: constrained faculty availability, lab shortages, tutorial room demands, and division slot flexibility are dynamically prioritized before placing sessions.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="flex shrink-0 flex-col gap-3 border-t border-[#dce8ef] bg-white/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                            <span className="text-[11px] font-medium text-[#879791]">
                                Showing <strong className="text-[#005B91]">{changelogVersion === "all" ? "all releases · v9, v8.9, v7.8, v6.7, v6.5, v5.5, v4.5 & v4.4" : changelogVersion}</strong>
                            </span>
                            <motion.button
                                type="button"
                                onClick={() => setShowChangelog(false)}
                                whileHover={{ y: -1 }}
                                whileTap={{ scale: 0.98 }}
                                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#005B91] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#006FA8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/50 focus-visible:ring-offset-2"
                            >
                                Done
                            </motion.button>
                        </div>
                    </motion.section>
                </motion.div>,
                document.body
            )}

        </div>
    );
}
