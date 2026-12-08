"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownToLine,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Layers3,
  Settings2,
  Sparkles,
  WandSparkles,
} from "lucide-react";

const FLOW_STEPS = [
  { title: "Add data", short: "Import", icon: FileSpreadsheet, eyebrow: "01 / INPUTS", description: "Bring course loads, faculty, rooms, and fixed sessions together." },
  { title: "Set preferences", short: "Configure", icon: Settings2, eyebrow: "02 / RULES", description: "Choose the constraints and shared rules your campus needs." },
  { title: "Generate", short: "Schedule", icon: WandSparkles, eyebrow: "03 / ENGINE", description: "ATLAS places sessions while checking people, rooms, and time." },
  { title: "Review & export", short: "Publish", icon: CalendarDays, eyebrow: "04 / OUTPUT", description: "Inspect the result, resolve conflicts, then export ready-to-share timetables." },
];

const DAYS = ["MON", "TUE", "WED", "THU", "FRI"];
const TIMETABLE_ROWS = [
  ["Data Structures", "Operating Systems", "Database Systems", "Networks", "Data Structures"],
  ["Networks", "Database Systems", "Operating Systems", "Data Structures", "Free period"],
  ["DS Lab · B1", "Tutorial", "Networks", "DB Lab · B2", "Operating Systems"],
];

export default function AtlasWorkflowVisual() {
  const [activeStep, setActiveStep] = useState(2);
  const reduceMotion = useReducedMotion();
  const CurrentIcon = FLOW_STEPS[activeStep].icon;

  return (
    <section className="space-y-5" aria-labelledby="atlas-guide-title">
      <div className="relative isolate overflow-hidden rounded-[30px] border border-[#dce8ef] bg-white shadow-[0_24px_70px_-48px_rgba(0,53,87,0.42)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-36 -z-10 h-[420px] w-[520px] rounded-full bg-[#EAF6FF]/80 blur-3xl" />
        <div className="grid items-center gap-10 px-6 py-10 sm:px-10 sm:py-12 lg:grid-cols-[0.86fr_1.14fr] lg:gap-8 lg:px-14 lg:py-16">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: "easeOut" }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#dce8ef] bg-white px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
              <Sparkles className="h-3.5 w-3.5" /> The ATLAS workflow
            </div>
            <h1 id="atlas-guide-title" className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.04] tracking-[-0.055em] text-[#17212B] sm:text-5xl">
              A clear path from campus data to a better week.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-6 text-[#64748b] sm:text-base sm:leading-7">
              See how ATLAS turns courses, faculty, rooms, and campus rules into a timetable your team can review and share.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#tutorial" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#005B91] px-4 text-xs font-bold text-white transition hover:bg-[#004a78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40 focus-visible:ring-offset-2">
                Explore the steps <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a href="/Atlas-template-file.xlsx" download="Atlas-template-file.xlsx" className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-4 text-xs font-bold text-[#17212B] transition hover:border-[#a7c5d7] hover:text-[#005B91]">
                <ArrowDownToLine className="h-3.5 w-3.5" /> Get the workbook
              </a>
            </div>
            <div className="mt-8 flex items-center gap-3 border-t border-[#eaf0f3] pt-5 text-[11px] font-medium text-[#64748b]">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#EAF6FF] text-[#005B91]"><Check className="h-4 w-4" /></span>
              Built for real campus constraints, not generic calendars.
            </div>
          </motion.div>

          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.65, delay: 0.08, ease: "easeOut" }} className="relative mx-auto w-full max-w-[620px]">
            <motion.div aria-hidden="true" className="absolute -left-3 top-14 h-16 w-16 rounded-2xl border border-[#dce8ef] bg-white/90 shadow-lg sm:-left-7" animate={reduceMotion ? undefined : { y: [0, -7, 0], rotate: [0, -3, 0] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}>
              <div className="grid h-full place-items-center text-[#005B91]"><Layers3 className="h-6 w-6" /></div>
            </motion.div>
            <div className="overflow-hidden rounded-[24px] border border-[#dce8ef] bg-white shadow-[0_28px_70px_-40px_rgba(0,53,87,0.36)]">
              <div className="flex items-center justify-between border-b border-[#e8eff3] px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#EAF6FF] text-[#005B91]"><CalendarDays className="h-4 w-4" /></span>
                  <div><p className="text-xs font-extrabold text-[#17212B]">CS · Semester 5</p><p className="mt-0.5 text-[10px] text-[#82909a]">Weekly timetable · AY 2026–27</p></div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" /> Ready</span>
              </div>
              <div className="p-3 sm:p-5">
                <div className="mb-3 flex items-center justify-between"><span className="text-[10px] font-bold text-[#17212B]">Division CS-A</span><span className="text-[9px] text-[#82909a]">5 days <span className="mx-1 text-[#c7d2d9]">/</span> 30 sessions</span></div>
                <div className="grid grid-cols-[38px_repeat(5,minmax(0,1fr))] gap-1 sm:grid-cols-[48px_repeat(5,minmax(0,1fr))] sm:gap-1.5">
                  <span />
                  {DAYS.map((day) => <span key={day} className="pb-1 text-center text-[8px] font-bold tracking-wide text-[#82909a]">{day}</span>)}
                  {["09:15", "10:15", "11:30"].map((time, row) => <div className="contents" key={time}>
                    <span className="pt-2 text-[8px] font-semibold tabular-nums text-[#94a2ab]">{time}</span>
                    {TIMETABLE_ROWS[row].map((subject, col) => {
                      const isFree = subject === "Free period";
                      const color = isFree ? "border-dashed border-[#e2eaf0] bg-[#fafcfd] text-[#9aa7af]" : (row + col) % 4 === 0 ? "border-[#cce3f2] bg-[#edf6fc] text-[#17212B]" : (row + col) % 3 === 0 ? "border-[#ccebe4] bg-[#edf8f5] text-[#17212B]" : "border-[#e2dcf7] bg-[#f6f3fc] text-[#17212B]";
                      return <motion.div key={`${time}-${DAYS[col]}`} initial={reduceMotion ? false : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, delay: 0.18 + row * 0.08 + col * 0.035 }} className={`flex min-h-[51px] items-center rounded-lg border px-1.5 py-1 text-center text-[8px] font-bold leading-3 sm:min-h-[58px] sm:rounded-xl sm:px-2 sm:text-[9px] ${color}`}>
                        {subject}
                      </motion.div>;
                    })}
                  </div>)}
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[#e8eff3] px-4 py-3 text-[9px] sm:px-5"><span className="inline-flex items-center gap-1.5 font-semibold text-[#64748b]"><span className="h-1.5 w-1.5 rounded-full bg-[#005B91]" /> Balanced across faculty &amp; rooms</span><span className="font-bold text-[#005B91]">0 conflicts</span></div>
            </div>
            <motion.div className="absolute -bottom-5 right-2 flex items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-3 py-2.5 shadow-lg sm:-right-5" animate={reduceMotion ? undefined : { y: [0, 5, 0] }} transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}>
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#EAF6FF] text-[#005B91]"><CheckCircle2 className="h-4 w-4" /></span><span><span className="block text-[9px] font-extrabold text-[#17212B]">Schedule validated</span><span className="mt-0.5 block text-[8px] text-[#82909a]">Ready for review</span></span>
            </motion.div>
          </motion.div>
        </div>
      </div>

      <div className="grid overflow-hidden rounded-[24px] border border-[#dce8ef] bg-white md:grid-cols-[0.72fr_1.28fr]">
        <div className="border-b border-[#e8eff3] p-5 sm:p-6 md:border-b-0 md:border-r">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#005B91]">One connected workflow</p>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-[#17212B]">From the first sheet to the final share.</h2>
          <p className="mt-2 text-xs leading-5 text-[#64748b]">Select a stage to see what ATLAS does at each step.</p>
        </div>
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {FLOW_STEPS.map((step, index) => {
              const Icon = step.icon;
              const selected = activeStep === index;
              return <button type="button" key={step.title} onClick={() => setActiveStep(index)} aria-pressed={selected} className={`group relative flex min-h-[76px] items-center gap-2.5 rounded-xl px-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/30 ${selected ? "bg-[#edf6fc]" : "hover:bg-[#f7fafc]"}`}>
                {selected && <motion.span layoutId="atlas-guide-step" className="absolute inset-0 rounded-xl border border-[#cce3f2]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-lg ${selected ? "bg-[#005B91] text-white" : "bg-[#f1f5f7] text-[#64748b] group-hover:text-[#005B91]"}`}><Icon className="h-4 w-4" /></span>
                <span className="relative min-w-0"><span className={`block text-[10px] font-extrabold ${selected ? "text-[#17212B]" : "text-[#64748b]"}`}>{step.short}</span><span className="mt-0.5 block text-[9px] text-[#94a2ab]">Step 0{index + 1}</span></span>
              </button>;
            })}
          </div>
          <motion.div key={activeStep} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }} className="mt-3 flex min-h-[76px] items-center gap-3 rounded-xl bg-[#f8fbfd] px-4 py-3">
            <span className="text-[10px] font-extrabold tracking-[0.12em] text-[#005B91]">{FLOW_STEPS[activeStep].eyebrow}</span>
            <span className="hidden h-7 w-px bg-[#dce8ef] sm:block" />
            <CurrentIcon className="h-4 w-4 shrink-0 text-[#005B91] sm:hidden" />
            <p className="text-[11px] leading-5 text-[#64748b]"><strong className="font-bold text-[#17212B]">{FLOW_STEPS[activeStep].title}.</strong> {FLOW_STEPS[activeStep].description}</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
