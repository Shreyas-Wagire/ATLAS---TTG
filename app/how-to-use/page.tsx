import type { Metadata } from "next";
import Link from "next/link";
import AtlasWorkflowVisual from "./AtlasWorkflowVisual";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cpu,
  Database,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Home as HomeIcon,
  Keyboard,
  Layers,
  Link2,
  CircleHelp,
  type LucideIcon,
  MonitorPlay,
  Package,
  Printer,
  Redo2,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Undo2,
  Upload,
  UserCheck,
  Users,
  Volume2,
  Zap,
} from "lucide-react";

export const metadata: Metadata = {
  title: "How to Use ATLAS — Stage-by-Stage Visual Guide | ATLAS Engine v9",
  description:
    "Complete stage-by-stage visual guide for ATLAS Engine v9 covering Stage 1–6, Excel input format, Manual TT Import, Soft Rules, Cell Inspector, Proxy Finder, Heatmap, Slot Diff, and Branded Exports.",
};

const QUICK_NAV = [
  { id: "tutorial", label: "Step-by-Step Tutorial" },
  { id: "time-excel", label: "Time & Excel Examples" },
  { id: "stage-1", label: "Stage 1 · Import" },
  { id: "stage-2", label: "Stage 2 · Rules" },
  { id: "stage-3", label: "Stage 3 · Diagnostics" },
  { id: "stage-4", label: "Stage 4 · Studio" },
  { id: "stage-5", label: "Stage 5 · Analytics" },
  { id: "stage-6", label: "Stage 6 · Export" },
  { id: "workspaces", label: "Workspaces & FAQ" },
];

const TUTORIAL_STEPS = [
  {
    step: "Step 01",
    title: "Create or Open a Semester Workspace",
    detail:
      "Click 'Open timetable workspaces' on the Home page to open the Semesters Dashboard. Create a new semester (e.g., Odd 2026–27), clone an earlier semester with 'Rollover Setup', or restore a '.atlas.json' backup.",
  },
  {
    step: "Step 02",
    title: "Prepare Your Excel Workbook (or Existing Manual TT)",
    detail:
      "Download 'Atlas-template-file.xlsx' and fill in your Load, Location, Fixed, and Global sheets (see worked examples below). If you already have a manually created timetable Excel file, you can skip the template and import it directly.",
  },
  {
    step: "Step 03",
    title: "Upload & Validate in Stage 1",
    detail:
      "Drop your '.xlsx' workbook in the Stage 1 upload box (or click 'Import Manual Timetable (.xlsx)' for an existing timetable). ATLAS automatically cleans formatting typos and flags any missing sheets or columns.",
  },
  {
    step: "Step 04",
    title: "Review Rules & Soft Preferences in Stage 2",
    detail:
      "Check Course Load, Global Constraints (toggle 'Avoid 9:15 & 3:15' or 'Max 2 Consecutive Hours'), External Courses, PE Sync Rules, and Faculty Availability blackouts.",
  },
  {
    step: "Step 05",
    title: "Run Pre-Flight Diagnostics & Generate in Stage 3",
    detail:
      "Verify zero blocking errors, check shared cross-department faculty alerts and Primary/Fallback lab mappings, then click 'Generate Engine' in the top bar.",
  },
  {
    step: "Step 06",
    title: "Refine, Pin & Find Proxies in Stage 4",
    detail:
      "Drag and drop sessions to move or swap, click any cell to open the Cell Inspector (to pin/lock or change rooms), use Ctrl+Z / Ctrl+Y to undo/redo, and use 'Proxy Finder' to find free substitute teachers.",
  },
  {
    step: "Step 07",
    title: "Verify Analytics, Place Gaps & Export in Stages 5–6",
    detail:
      "Check your Validation & Fairness Score and Daily Load Heatmap in Stage 5, click 'Find Free Slots' for any unallocated sessions, compare saved versions with Slot Diff, and export formatted Division/Faculty/Lab Excel, PDF, or ZIP packs in Stage 6.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Why did a 2-hour practical not merge in Excel?",
    a: "Practicals must start on an even slot index (9:15, 11:30, or 14:15) so they span a valid 2-hour block (9:15–11:15, 11:30–13:30, or 14:15–16:15). They cannot cross Recess or Lunch.",
  },
  {
    q: "How do I place an unallocated session manually?",
    a: "Go to Stage 5 -> Unallocated Sessions and click 'Find Free Slots'. ATLAS jumps to Stage 4 and highlights every conflict-free slot in green—click any green slot to place it.",
  },
  {
    q: "Can I check conflicts on an existing manual Excel timetable?",
    a: "Yes. In Stage 1, click 'Import Manual Timetable (.xlsx)'. ATLAS parses division sheets or Master Timetable (including Saturday if present) and immediately runs the conflict detector.",
  },
  {
    q: "How do I move my workspace to another computer?",
    a: "Open Semesters -> card menu -> 'Export Backup (.json)' to save a .atlas.json file, then click 'Import Backup (.json)' on the target computer.",
  },
];

const TIME_SLOTS = [
  { label: "Slot 1", time: "9:15 – 10:15", note: "Lecture / Tutorial / Practical Pt. 1" },
  { label: "Slot 2", time: "10:15 – 11:15", note: "Lecture / Tutorial / Practical Pt. 2" },
  { label: "Recess", time: "11:15 – 11:30", note: "Morning Break (Locked)", isBreak: true },
  { label: "Slot 3", time: "11:30 – 12:30", note: "Lecture / Tutorial / Practical Pt. 1" },
  { label: "Slot 4", time: "12:30 – 1:30", note: "Lecture / Tutorial / Practical Pt. 2" },
  { label: "Lunch", time: "1:30 – 2:15", note: "Lunch Break (Locked)", isBreak: true },
  { label: "Slot 5", time: "2:15 – 3:15", note: "Lecture / Tutorial / Practical Pt. 1" },
  { label: "Slot 6", time: "3:15 – 4:15", note: "Lecture / Tutorial / Practical Pt. 2" },
];

const WORKBOOK_SHEETS = [
  {
    name: "Load (or <DEPT>-Load)",
    purpose: "Courses, L-T-P hours, division faculty, and batch-wise lab faculty.",
    columns: "Year (SY/TY/BTech), L, T, P, Divisions (A, B, C), Batches (1–12). Prefix electives with 'PE = Course Name'.",
  },
  {
    name: "Location (or <DEPT>-Location)",
    purpose: "Home Classroom, Primary Lab, Fallback Lab, and Tutorial Room per division & course.",
    columns: "Year, Division, Classroom, Course, Primary Lab, Fallback Lab, Tutorial Room.",
  },
  {
    name: "Fixed (or <DEPT>-Fixed)",
    purpose: "Locks fixed/external sessions (e.g., Aptitude, Institute Electives) to exact Days and Times.",
    columns: "Year, Course, L, T, P, A, B, C, DAY, TIME (e.g., WED | 11.30 - 1.30).",
  },
  {
    name: "Global",
    purpose: "Coordinates college-wide shared courses (e.g., Minor Courses) across departments & PR-Batches.",
    columns: "Year, L, T, P, A, B, C, DAY, TIME, PR-Batch, Batches 1–12.",
  },
];

function StageHeader({
  stage,
  title,
  subtitle,
  icon: Icon,
}: {
  stage: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce8ef] pb-4">
      <div className="flex items-center gap-3.5">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-sky-200 bg-[#EAF6FF] text-[#005B91]">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#005B91]">{stage}</p>
          <h2 className="text-lg font-extrabold tracking-tight text-[#17212B] sm:text-xl">{title}</h2>
        </div>
      </div>
      <p className="max-w-md text-xs leading-5 text-[#17212B]">{subtitle}</p>
    </div>
  );
}

export default function HowToUsePage() {
  return (
    <div
      className="min-h-screen text-[#17212B]"
      style={{ background: "linear-gradient(180deg, #FDFDFE 0%, #FDFDFE 55%, #F2F9FE 100%)" }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#dce8ef] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              aria-label="Back to home"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#dce8ef] bg-white text-xs font-bold text-[#17212B] transition-colors hover:border-[#9cc5b6] hover:text-[#005B91] sm:h-auto sm:w-auto sm:gap-2 sm:rounded-xl sm:px-3 sm:py-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Home</span>
            </Link>
            <div className="hidden sm:block">
              <p className="text-xs font-extrabold tracking-tight text-[#17212B]">ATLAS Engine v9</p>
              <p className="text-[10px] font-medium text-[#17212B]">Stage-by-Stage Visual Manual</p>
            </div>
            <div className="min-w-0 sm:hidden">
              <p className="truncate text-xs font-extrabold tracking-tight text-[#17212B]">ATLAS</p>
              <p className="text-[9px] font-medium text-[#64748b]">How it works</p>
            </div>
          </div>

          <a
            href="/Atlas-template-file.xlsx"
            download="Atlas-template-file.xlsx"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#0D1C42] px-3.5 text-[11px] font-bold text-white shadow-sm transition-colors hover:bg-[#162B5E] sm:rounded-xl sm:px-4 sm:py-2 sm:text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="sm:hidden">Template</span>
            <span className="hidden sm:inline">Download Template (.xlsx)</span>
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-3 py-5 pb-28 sm:space-y-12 sm:px-6 sm:py-12 sm:pb-16 lg:px-8">
        <AtlasWorkflowVisual />

        <nav aria-label="Guide sections" className="hidden gap-2 overflow-x-auto pb-1 sm:flex">
          {QUICK_NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`} className="shrink-0 rounded-full border border-[#dce8ef] bg-white px-3.5 py-2 text-[10px] font-bold text-[#64748b] transition-colors hover:border-[#b7d0df] hover:bg-[#EAF6FF] hover:text-[#005B91]">
              {item.label}
            </a>
          ))}
        </nav>

        {/* SECTION: STEP-BY-STEP TUTORIAL */}
        <section id="tutorial" className="scroll-mt-24 space-y-4 rounded-[22px] border border-[#dce8ef] bg-white p-4 sm:space-y-5 sm:rounded-[26px] sm:p-8">
          <StageHeader
            stage="Quick Start Tutorial"
            title="The complete step-by-step guide"
            subtitle="Follow these steps in order the first time you build or audit a timetable."
            icon={BookOpen}
          />

          <div className="grid gap-3.5 md:grid-cols-2">
            {TUTORIAL_STEPS.map((item) => (
              <div key={item.step} className="flex items-start gap-3.5 rounded-2xl border border-[#dce8ef] bg-white p-4">
                <span className="shrink-0 rounded-lg bg-[#005B91] px-2.5 py-1 text-[10px] font-extrabold text-white">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-[#17212B]">{item.title}</h3>
                  <p className="mt-1 text-[11px] leading-5 text-[#005B91]">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Worked Excel Row Examples */}
          <div className="rounded-2xl border border-sky-200 bg-[#EAF6FF]/40 p-5">
            <h3 className="text-xs font-extrabold text-[#17212B]">Worked Excel Cell &amp; Row Examples</h3>
            <p className="mt-0.5 text-[11px] text-[#005B91]">
              Use these exact patterns when filling <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">Atlas-template-file.xlsx</code> or importing a manual timetable:
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-2 text-[11px]">
              <div className="rounded-xl border border-sky-200/80 bg-white p-3">
                <p className="font-extrabold text-[#17212B]">Load Sheet (`CSE-Load`)</p>
                <p className="mt-1 font-mono text-[10px] text-[#005B91]">Database Engineering | 3 | 0 | 2 | SGS | PBM | BAJ | SGS ...</p>
                <p className="mt-1 font-mono text-[10px] text-sky-700">PE = Distributed System | 3 | 0 | 0 | SSP</p>
              </div>
              <div className="rounded-xl border border-sky-200/80 bg-white p-3">
                <p className="font-extrabold text-[#17212B]">Manual Timetable Import Cell Syntax</p>
                <p className="mt-1 font-mono text-[10px] text-[#005B91]">Lecture: DM / SK / CR101</p>
                <p className="mt-1 font-mono text-[10px] text-teal-700">Practical: S1 WP-I AMB PL (one batch per line)</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 0: TIME GRID & EXCEL STRUCTURE */}
        <section id="time-excel" className="scroll-mt-24 space-y-4 sm:scroll-mt-20 sm:space-y-5">
          <StageHeader
            stage="Foundation"
            title="Daily Time Grid & Excel Input Structure"
            subtitle="Understand the 6-slot daily matrix and the sheets included in Atlas-template-file.xlsx."
            icon={Clock}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#dce8ef] bg-white p-6">
              <h3 className="mb-3 text-sm font-extrabold text-[#17212B]">Daily Timetable Grid (Monday – Friday)</h3>
              <div className="divide-y divide-[#eef3f1] overflow-hidden rounded-xl border border-[#dce8ef]">
                {TIME_SLOTS.map((slot) => (
                  <div
                    key={slot.label}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2 text-xs ${
                      slot.isBreak ? "bg-[#FEF3C7]/70 text-amber-900" : "bg-white text-[#17212B]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-14 font-extrabold">{slot.label}</span>
                      <span className="font-mono text-[11px] font-semibold">{slot.time}</span>
                    </div>
                    <span className="text-[11px] text-[#005B91]">{slot.note}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-5 text-[#005B91]">
                2-hour Practicals automatically span paired slots (<strong>9:15–11:15</strong>, <strong>11:30–1:30</strong>, or <strong>2:15–4:15</strong>).
              </p>
            </div>

            <div className="rounded-2xl border border-[#dce8ef] bg-white p-6">
              <h3 className="mb-3 text-sm font-extrabold text-[#17212B]">Excel Workbook Sheets</h3>
              <div className="space-y-3">
                {WORKBOOK_SHEETS.map((sheet) => (
                  <div key={sheet.name} className="rounded-xl border border-[#dce8ef] bg-white p-3.5">
                    <p className="text-xs font-extrabold text-[#17212B]">{sheet.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#005B91]">{sheet.purpose}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#005B91]">Columns: {sheet.columns}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* STAGE 1 */}
        <section id="stage-1" className="scroll-mt-24 space-y-4 rounded-[22px] border border-[#dce8ef] bg-white p-4 sm:scroll-mt-20 sm:space-y-5 sm:rounded-[26px] sm:p-8">
          <StageHeader
            stage="Stage 1"
            title="Import Data, Auto-Fixer & Manual Timetable Import"
            subtitle="Upload your course-load workbook or import an already-created Excel timetable for instant conflict checking."
            icon={Upload}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Visual: Dropzone + Manual Import */}
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-dashed border-[#dce8ef] bg-white p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white text-[#005B91]">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#17212B]">Drop your workbook here (.xlsx / .xls)</p>
                      <p className="mt-0.5 text-[11px] text-[#17212B]">Single-dept or multi-dept (CSE-Load, IT-Load, Global)</p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#102f2d] px-3 py-1.5 text-[10px] font-bold text-[#062638]">Browse</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-[#EAF6FF]/50 p-4">
                <div>
                  <p className="text-xs font-extrabold text-[#17212B]">Import Manual Timetable (.xlsx)</p>
                  <p className="mt-0.5 text-[11px] text-[#005B91]">
                    Upload an existing Division or Master Excel sheet (Time-as-rows or Day-as-rows) to jump straight to Stage 4.
                  </p>
                </div>
                <span className="rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-[10px] font-extrabold text-sky-700">
                  Import Manual TT
                </span>
              </div>
            </div>

            {/* Instructions & Auto-Fixer Visual */}
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-200 bg-[#E6F4F1]/60 p-4">
                <p className="text-xs font-extrabold text-emerald-950">Automatic Spreadsheet Auto-Fixer</p>
                <p className="mt-1 text-[11px] text-emerald-800">
                  Cleans non-breaking spaces, trims stray whitespace, and normalizes dashes in time windows:
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] font-mono">
                  <span className="rounded bg-white px-2 py-1 text-rose-700 line-through">2.15–4.15</span>
                  <ArrowRight className="h-3 w-3 text-emerald-700" />
                  <span className="rounded bg-white px-2 py-1 font-bold text-emerald-700">2.15 - 4.15</span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-[#005B91]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span><strong>Workbook Validation:</strong> Flags missing sheets or invalid columns before Stage 3.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span><strong>Official Template:</strong> Download <code className="rounded bg-white px-1 py-0.5 text-[10px]">Atlas-template-file.xlsx</code> anytime.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* STAGE 2 */}
        <section id="stage-2" className="scroll-mt-24 space-y-4 rounded-[22px] border border-[#dce8ef] bg-white p-4 sm:scroll-mt-20 sm:space-y-5 sm:rounded-[26px] sm:p-8">
          <StageHeader
            stage="Stage 2"
            title="Configure Rules, Sync & Soft Preferences"
            subtitle="Customize course loads, locked slots, PE sync rules, faculty blackouts, and fairness preferences."
            icon={Settings}
          />

          {/* Visual Sub-Tabs Bar */}
          <div className="flex flex-wrap gap-2 rounded-2xl border border-[#dce8ef] bg-white p-2">
            {[
              { icon: BookOpen, label: "Course Load", badge: "18" },
              { icon: Zap, label: "Global Constraints", badge: "4", active: true },
              { icon: Calendar, label: "External Courses", badge: "2" },
              { icon: Link2, label: "Sync Rules", badge: "3" },
              { icon: UserCheck, label: "Faculty Availability", badge: "6" },
            ].map(({ icon: Icon, label, badge, active }) => (
              <div
                key={label}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-bold ${
                  active ? "bg-white text-[#005B91] shadow-sm" : "text-[#005B91]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                <span className="rounded-md bg-white px-1.5 py-0.5 text-[9px] font-extrabold">{badge}</span>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-[#dce8ef] bg-white p-4">
              <p className="text-xs font-extrabold text-[#17212B]">Course Load &amp; External Courses</p>
              <p className="mt-1 text-[11px] leading-5 text-[#005B91]">
                Review L-T-P hours, division faculty, and batch lab instructors. Mark visiting/external courses with fixed Day &amp; Slot locks.
              </p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-[#EAF6FF]/40 p-4">
              <p className="text-xs font-extrabold text-[#17212B]">Soft Preferences (Fairness)</p>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5">
                  <span className="font-semibold text-[#005B91]">Avoid First/Last Slot (9:15 &amp; 3:15)</span>
                  <span className="rounded bg-[#E6F4F1] px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">ON</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5">
                  <span className="font-semibold text-[#005B91]">Max 2 Consecutive Hours</span>
                  <span className="rounded bg-[#E6F4F1] px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">ON</span>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[#dce8ef] bg-white p-4">
              <p className="text-xs font-extrabold text-[#17212B]">PE Sync &amp; Faculty Availability</p>
              <p className="mt-1 text-[11px] leading-5 text-[#005B91]">
                Lock Professional Electives across multiple divisions into identical slots, and set per-faculty blackout windows or daily limits.
              </p>
            </div>
          </div>
        </section>

        {/* STAGE 3 */}
        <section id="stage-3" className="scroll-mt-24 space-y-4 rounded-[22px] border border-[#dce8ef] bg-white p-4 sm:scroll-mt-20 sm:space-y-5 sm:rounded-[26px] sm:p-8">
          <StageHeader
            stage="Stage 3"
            title="Engine Diagnostics & Scarcity Solver"
            subtitle="Pre-flight checks for shared faculty, course-to-lab resolution, and background Web Worker generation."
            icon={Cpu}
          />

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-amber-200 bg-[#FEF3C7]/60 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Shared Faculty Detection
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-amber-900/80">
                Detects instructors teaching across multiple departments (e.g., <strong>CSE</strong> &amp; <strong>IT</strong>) so the college-wide solver prevents cross-dept clashes.
              </p>
            </div>

            <div className="rounded-xl border border-[#dce8ef] bg-white p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#17212B]">
                <Building2 className="h-4 w-4 text-[#005B91]" />
                Course-to-Lab Resolution
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-[#005B91]">
                <p><strong>DBMS:</strong> Primary <code className="rounded bg-white px-1">DBL</code> → Fallback <code className="rounded bg-white px-1">PL</code></p>
                <p><strong>ML:</strong> Primary <code className="rounded bg-white px-1">PL</code> → Fallback <code className="rounded bg-white px-1">HPC</code></p>
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-[#EAF6FF]/50 p-4">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#17212B]">
                <span>Web Worker Solver</span>
                <span className="text-sky-700">78%</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EAF6FF]">
                <div className="h-full w-3/4 rounded-full bg-[#005B91]" />
              </div>
              <p className="mt-2 text-[10px] text-[#005B91]">
                Scarcity-ranked placement runs without freezing the browser; includes live progress &amp; Cancel.
              </p>
            </div>
          </div>
        </section>

        {/* STAGE 4 */}
        <section id="stage-4" className="scroll-mt-24 space-y-4 rounded-[22px] border border-[#dce8ef] bg-white p-4 sm:scroll-mt-20 sm:space-y-6 sm:rounded-[26px] sm:p-8">
          <StageHeader
            stage="Stage 4"
            title="Scheduler Studio, Cell Inspector, Undo/Redo & Proxy Finder"
            subtitle="Five synchronized perspectives plus drag-and-drop editing, room overrides, pinning, and substitute discovery."
            icon={MonitorPlay}
          />

          {/* 5 Studio Tabs + Undo/Redo Toolbar Visual */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce8ef] bg-white p-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                { icon: GraduationCap, label: "Division View", active: true },
                { icon: UserCheck, label: "Faculty View" },
                { icon: Building2, label: "Location / Labs" },
                { icon: Users, label: "Batch View" },
                { icon: Search, label: "Proxy Finder" },
              ].map(({ icon: Icon, label, active }) => (
                <span
                  key={label}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold ${
                    active ? "bg-white text-[#005B91] shadow-sm" : "text-[#005B91]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#dce8ef] bg-white px-2.5 py-1 text-[10px] font-bold text-[#005B91]">
                <Undo2 className="h-3 w-3" /> Undo (Ctrl+Z)
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#dce8ef] bg-white px-2.5 py-1 text-[10px] font-bold text-[#005B91]">
                <Redo2 className="h-3 w-3" /> Redo (Ctrl+Y)
              </span>
            </div>
          </div>

          {/* Interactive Grid + Floating Cell Inspector */}
          <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="rounded-2xl border border-[#dce8ef] bg-white p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#17212B]">2D Matrix Editor (Drag &amp; Drop + Free Slot Highlight)</p>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className="rounded bg-[#EAF6FF] px-2 py-0.5 text-sky-700">Selected (Dimmed Others)</span>
                  <span className="rounded border border-emerald-400 bg-[#E6F4F1] px-2 py-0.5 text-emerald-700">Free Slot</span>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#dce8ef] bg-white">
                <div className="min-w-[460px]">
                  <div className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] border-b border-[#dce8ef] bg-white text-center text-[10px] font-extrabold text-[#17212B]">
                    <span className="px-2 py-2 text-left">TIME</span>
                    {["MON", "TUE", "WED", "THU", "FRI"].map((d) => (
                      <span key={d} className="border-l border-[#dce8ef] py-2">{d}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] border-b border-[#dce8ef] text-[10px]">
                    <span className="flex items-center px-2 py-2.5 font-mono font-bold text-[#005B91]">9:15–10:15</span>
                    <div className="border-l border-[#dce8ef] p-1.5">
                      <div className="rounded-lg border-2 border-[#005B91] bg-[#EAF6FF] p-1.5">
                        <p className="font-extrabold text-[#17212B]">DSA · SGS</p>
                        <p className="text-[9px] text-sky-700">PGCR1 · Pinned</p>
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5 opacity-50">
                      <div className="rounded-lg bg-white p-1.5">
                        <p className="font-bold text-[#17212B]">OS · PBM</p>
                        <p className="text-[9px] text-[#64748b]">PGCR1</p>
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5">
                      <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-emerald-500 bg-[#E6F4F1] p-1.5 font-extrabold text-emerald-700">
                        + Click to Place
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5 opacity-50">
                      <div className="rounded-lg bg-white p-1.5">
                        <p className="font-bold text-[#17212B]">DM · BAJ</p>
                        <p className="text-[9px] text-[#64748b]">PGCR1</p>
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5 opacity-50">
                      <div className="rounded-lg bg-[#F3E8FF] p-1.5">
                        <p className="font-bold text-purple-800">TOC (Tut)</p>
                        <p className="text-[9px] text-purple-600">TR1</p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] text-[10px]">
                    <span className="flex items-center px-2 py-2.5 font-mono font-bold text-[#005B91]">2:15–4:15</span>
                    <div className="border-l border-[#dce8ef] p-1.5">
                      <div className="rounded-lg border border-teal-200 bg-[#E6F4F1] p-1.5">
                        <p className="font-extrabold text-teal-900">B1: DBMS (DBL)</p>
                        <p className="text-[9px] text-teal-700">B2: DSA (PL) · 2h</p>
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5">
                      <div className="rounded-lg bg-[#EAF6FF]/70 p-1.5">
                        <p className="font-bold text-sky-900">PE-I (Sync)</p>
                        <p className="text-[9px] text-sky-700">All Divs</p>
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5">
                      <div className="rounded-lg border border-teal-200 bg-[#E6F4F1] p-1.5">
                        <p className="font-extrabold text-teal-900">B1: OS (OSL)</p>
                        <p className="text-[9px] text-teal-700">B2: CN (NL) · 2h</p>
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5">
                      <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-emerald-500 bg-[#E6F4F1] p-1.5 font-extrabold text-emerald-700">
                        + Click to Place
                      </div>
                    </div>
                    <div className="border-l border-[#dce8ef] p-1.5">
                      <div className="rounded-lg bg-white p-1.5">
                        <p className="font-bold text-[#17212B]">Minor Course</p>
                        <p className="text-[9px] text-[#64748b]">Global</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Cell Inspector + Proxy Finder */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">Floating Cell Inspector</p>
                <p className="mt-0.5 text-xs font-extrabold text-[#17212B]">DSA (Monday · 9:15 – 10:15)</p>
                <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#dce8ef] bg-white px-2.5 py-1.5 text-[11px]">
                  <span className="font-bold text-[#17212B]">Pin / Lock Session</span>
                  <span className="rounded bg-[#EAF6FF] px-2 py-0.5 text-[10px] font-extrabold text-sky-700">Locked</span>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-lg border border-[#dce8ef] px-2.5 py-1.5 text-[11px]">
                  <span className="font-bold text-[#005B91]">Room: PGCR1</span>
                  <span className="text-[10px] font-bold text-emerald-700">Free</span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#dce8ef] bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#17212B]">Proxy Finder (Substitute Radar)</span>
                  <span className="rounded bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-bold text-emerald-700">Mon · 10:15</span>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5">
                    <span className="font-bold text-emerald-900">Prof. SDK (Free)</span>
                    <span className="text-[10px] text-emerald-700">1 hr today</span>
                  </div>
                  <div className="flex justify-between rounded-lg border border-[#dce8ef] bg-white px-2.5 py-1.5">
                    <span className="font-bold text-[#17212B]">Free Rooms</span>
                    <span className="text-[10px] text-[#64748b]">PGCR2, LAB-3</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STAGE 5 */}
        <section id="stage-5" className="scroll-mt-24 space-y-4 rounded-[22px] border border-[#dce8ef] bg-white p-4 sm:scroll-mt-20 sm:space-y-5 sm:rounded-[26px] sm:p-8">
          <StageHeader
            stage="Stage 5"
            title="Review, Analytics, Daily Heatmap & Version Slot Diff"
            subtitle="Audit empirical quality & fairness scores, locate gaps, and compare saved schedule versions."
            icon={ClipboardCheck}
          />

          <div className="grid gap-5 md:grid-cols-3">
            {/* Validation Score + Find Free Slots */}
            <div className="space-y-3 rounded-2xl border border-[#dce8ef] bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#17212B]">Validation &amp; Fairness</span>
                <span className="rounded-full bg-[#E6F4F1] px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">98 / 100</span>
              </div>
              <p className="text-[11px] text-[#005B91]">
                Verifies 0 faculty/room clashes, tracks unallocated sessions, and scores soft preference compliance.
              </p>
              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-[#FEF3C7]/70 px-3 py-2 text-[11px]">
                <span className="font-bold text-amber-900">1 Unallocated Session</span>
                <span className="rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold text-[#062638]">Find Free Slots</span>
              </div>
            </div>

            {/* Daily Load Heatmap */}
            <div className="rounded-2xl border border-[#dce8ef] bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#17212B]">Daily Load Heatmap</span>
                <span className="rounded-md bg-[#EAF6FF] px-2 py-0.5 text-[10px] font-bold text-sky-700">SY-A · 24/30</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                {[
                  { d: "Mon", n: "5/6", cls: "bg-sky-600 text-white" },
                  { d: "Tue", n: "6/6", cls: "bg-rose-600 text-[#062638]" },
                  { d: "Wed", n: "4/6", cls: "bg-emerald-500 text-[#062638]" },
                  { d: "Thu", n: "5/6", cls: "bg-sky-600 text-white" },
                  { d: "Fri", n: "4/6", cls: "bg-emerald-500 text-[#062638]" },
                ].map((col) => (
                  <div key={col.d} className="space-y-1">
                    <span className="block font-bold text-[#005B91]">{col.d}</span>
                    <div className={`rounded-lg py-2 font-extrabold ${col.cls}`}>{col.n}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-[10px] text-[#005B91]">Spots overloaded 6/6 days vs. lighter 4/6 days per division.</p>
            </div>

            {/* Schedule Workbench & Version Slot Diff */}
            <div className="rounded-2xl border border-[#dce8ef] bg-white p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#17212B]">Schedule Workbench · Slot Diff</span>
                <span className="rounded-md bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-amber-800">v1 → v2</span>
              </div>
              <div className="space-y-2 text-[10px]">
                <div className="rounded-lg border border-amber-200 bg-white p-2">
                  <p className="font-extrabold text-[#17212B]">SY-A · Mon 9:15</p>
                  <p className="text-rose-700 line-through">Before: DSA · SGS · PGCR1</p>
                  <p className="font-bold text-emerald-700">After: DSA · SGS · CR2</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-white p-2">
                  <p className="font-extrabold text-[#17212B]">SY-B · Wed 11:30</p>
                  <p className="font-bold text-emerald-700">+ Placed: TOC (Tut) · TR1</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STAGE 6 */}
        <section id="stage-6" className="scroll-mt-24 space-y-4 rounded-[22px] border border-[#dce8ef] bg-white p-4 sm:scroll-mt-20 sm:space-y-5 sm:rounded-[26px] sm:p-8">
          <StageHeader
            stage="Stage 6"
            title="Export Station, Bulk ZIP & Institution Branding"
            subtitle="Download formatted Excel workbooks, PDFs, or bulk ZIPs with merged practicals and custom signatures."
            icon={BarChart3}
          />

          <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-3">
              <p className="text-xs font-extrabold text-[#17212B]">8 Export Formats + Department Scope Filter</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-[11px]">
                {[
                  { icon: Layers, label: "Full Master (.xlsx)" },
                  { icon: FileSpreadsheet, label: "Master Grid Only" },
                  { icon: GraduationCap, label: "Division-Wise" },
                  { icon: UserCheck, label: "Faculty-Wise" },
                  { icon: Building2, label: "Location / Labs" },
                  { icon: Users, label: "Batch-Wise" },
                  { icon: BarChart3, label: "Analytics Report" },
                  { icon: Printer, label: "Print / PDF" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-2.5 py-2 font-bold text-[#17212B]">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#005B91]" />
                    <span className="truncate">{label}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-[#EAF6FF]/50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-sky-700" />
                  <div>
                    <p className="text-xs font-extrabold text-[#17212B]">Bulk Distribution Pack (.zip)</p>
                    <p className="text-[10px] text-[#005B91]">Bundles individual Division &amp; Faculty Excel files in one archive.</p>
                  </div>
                </div>
                <span className="rounded-lg bg-[#005B91] px-2.5 py-1 text-[10px] font-bold text-white">Download ZIP</span>
              </div>
            </div>

            {/* Institution Branding Preview */}
            <div className="rounded-2xl border border-[#dce8ef] bg-white p-4">
              <p className="text-xs font-extrabold text-[#17212B]">Institution Branding &amp; Signatures Preview</p>
              <div className="mt-3 rounded-xl border border-[#dce8ef] bg-white p-3.5 text-center text-[10px]">
                <p className="font-extrabold uppercase tracking-wider text-[#17212B]">ATLAS Institute of Technology</p>
                <p className="text-[#005B91]">Department of Computer Engineering · AY 2026–27</p>
                <div className="my-2.5 border-y border-dashed border-[#dce8ef] py-2 text-[9px] text-[#005B91]">
                  [ Merged Practicals · Wrapped Centered Text · Recess Headers ]
                </div>
                <div className="flex justify-between pt-1 font-bold text-[#005B91]">
                  <span>HOD: Dr. A. Sharma</span>
                  <span>Principal: Dr. R. Verma</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WORKSPACES, BACKUP & SHORTCUTS */}
        <section id="workspaces" className="scroll-mt-24 space-y-4 sm:scroll-mt-20 sm:space-y-5">
          <StageHeader
            stage="Workspace Controls"
            title="Semesters, Backup & Restore, Shortcuts & Safety"
            subtitle="Manage multiple academic years, clone setups, and work safely with undo history and delete guards."
            icon={Database}
          />

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#dce8ef] bg-white p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#EAF6FF] text-sky-700">
                  <Database className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-extrabold text-[#005B91]">Backup &amp; Semester Rollover</h3>
              </div>
              <ul className="space-y-1.5 text-[11px] leading-5 text-[#005B91]">
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Export Backup (.atlas.json):</strong> Save full semester state to disk.</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Import Backup (.json):</strong> Restore any workspace on any device.</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Rollover Setup:</strong> Clone courses, rooms &amp; rules into a new AY.</span></li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#dce8ef] bg-white p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#EAF6FF] text-sky-700">
                  <Keyboard className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-extrabold text-[#005B91]">Keyboard Shortcuts</h3>
              </div>
              <ul className="space-y-1.5 text-[11px] leading-5 text-[#005B91]">
                <li className="flex items-start gap-2"><Activity className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Ctrl + Z:</strong> Undo last edit (up to 15 steps)</span></li>
                <li className="flex items-start gap-2"><Activity className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Ctrl + Y / Ctrl + Shift + Z:</strong> Redo edit</span></li>
                <li className="flex items-start gap-2"><Sliders className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Esc:</strong> Close Cell Inspector or modals</span></li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#dce8ef] bg-white p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#EAF6FF] text-sky-700">
                  <Volume2 className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-extrabold text-[#005B91]">Feedback &amp; Safety Guards</h3>
              </div>
              <ul className="space-y-1.5 text-[11px] leading-5 text-[#005B91]">
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>5s Toast Alerts:</strong> Bottom-right status notifications</span></li>
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Delete Guards:</strong> Confirmation prompts before deletions</span></li>
                <li className="flex items-start gap-2"><Zap className="mt-0.5 h-3 w-3 shrink-0 text-sky-600" /><span><strong>Sound Control Panel:</strong> Mute or adjust UI audio cues</span></li>
              </ul>
            </div>
          </div>

          {/* Troubleshooting FAQ */}
          <div className="rounded-2xl border border-[#dce8ef] bg-white p-6">
            <h3 className="text-sm font-extrabold text-[#17212B]">Troubleshooting &amp; Common Questions</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {FAQ_ITEMS.map((item) => (
                <div key={item.q} className="rounded-xl border border-[#dce8ef] bg-white p-4">
                  <p className="text-xs font-extrabold text-[#005B91]">{item.q}</p>
                  <p className="mt-1 text-[11px] leading-5 text-[#005B91]">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-[22px] bg-[#005B91] p-5 text-white sm:flex-row sm:items-center sm:rounded-[24px] sm:p-8">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#a9d5c2]">Ready to schedule?</p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Download the template or jump into ATLAS.</h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/Atlas-template-file.xlsx"
              download="Atlas-template-file.xlsx"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white transition-colors hover:bg-white/20 sm:w-auto"
            >
              <Download className="h-3.5 w-3.5" />
              Atlas-template-file.xlsx
            </a>
            <Link
              href="/"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-[#17212B] transition-colors hover:bg-[#EAF6FF] sm:w-auto"
            >
              <Users className="h-3.5 w-3.5" />
              Go to Home
            </Link>
          </div>
        </section>
      </main>

      <nav aria-label="Mobile guide navigation" className="mobile-guide-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-[#dce8ef] bg-white/95 shadow-[0_-8px_28px_-22px_rgba(0,53,87,0.3)] backdrop-blur-xl md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto flex h-16 max-w-xl items-center justify-around px-2">
          {[
            { label: "Home", href: "/", icon: HomeIcon },
            { label: "Guide", href: "#tutorial", icon: BookOpen, active: true },
            { label: "Stages", href: "#stage-1", icon: Calendar },
            { label: "Help", href: "#workspaces", icon: CircleHelp },
          ].map(({ label, href, icon: Icon, active }) => (
            <Link key={label} href={href} aria-current={active ? "page" : undefined} className={`flex min-w-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-3 py-1.5 text-[9px] font-semibold transition-colors ${active ? "text-[#005B91]" : "text-[#64748b] hover:text-[#005B91]"}`}>
              <span className={`grid h-7 min-w-14 place-items-center rounded-full transition-colors ${active ? "bg-[#EAF6FF]" : "bg-transparent"}`}><Icon className="h-[18px] w-[18px]" /></span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
