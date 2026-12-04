import type { Metadata } from "next";
import Link from "next/link";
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
  Keyboard,
  Layers,
  Link2,
  type LucideIcon,
  MonitorPlay,
  Package,
  Printer,
  Redo2,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4ece8] pb-4">
      <div className="flex items-center gap-3.5">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-indigo-200 bg-indigo-50 text-[#4338ca]">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#4338ca]">{stage}</p>
          <h2 className="text-lg font-extrabold tracking-tight text-[#1e1b4b] sm:text-xl">{title}</h2>
        </div>
      </div>
      <p className="max-w-md text-xs leading-5 text-[#61736d]">{subtitle}</p>
    </div>
  );
}

export default function HowToUsePage() {
  return (
    <div
      className="min-h-screen text-[#294943]"
      style={{ background: "linear-gradient(180deg, #f7f9f8 0%, #f3f6f5 55%, #eef3f1 100%)" }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#e3ebe8] bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-[#dce8e2] bg-white px-3 py-2 text-xs font-bold text-[#294943] transition-colors hover:border-[#9cc5b6] hover:text-[#3730a3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <div className="hidden sm:block">
              <p className="text-xs font-extrabold tracking-tight text-[#1e1b4b]">ATLAS Engine v9</p>
              <p className="text-[10px] font-medium text-[#71817d]">Stage-by-Stage Visual Manual</p>
            </div>
          </div>

          <a
            href="/Atlas-template-file.xlsx"
            download="Atlas-template-file.xlsx"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1e1b4b] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#3730a3]"
          >
            <Download className="h-3.5 w-3.5" />
            Download Template (.xlsx)
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Hero Banner + Quick Jump */}
        <section className="rounded-[28px] border border-[#dce7e2] bg-white p-6 shadow-[0_24px_60px_-42px_rgba(20,57,51,0.35)] sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-indigo-700">
              <Sparkles className="h-3 w-3" /> Complete Visual Guide
            </span>
            <span className="text-[11px] font-semibold text-[#71817d]">Every stage &amp; every timetable feature</span>
          </div>

          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-[-0.03em] text-[#1e1b4b] sm:text-4xl">
            How to use ATLAS — Stage by Stage.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#61736d]">
            Each stage below includes full instructions alongside live UI visualizations so you can see exactly how every feature works before opening the studio.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="/Atlas-template-file.xlsx"
              download="Atlas-template-file.xlsx"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4338ca] px-5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#3730a3]"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Download Atlas-template-file.xlsx
            </a>
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#d6e4de] bg-[#f7faf9] px-5 text-xs font-bold text-[#294943] transition-colors hover:bg-white hover:text-[#3730a3]"
            >
              Open ATLAS Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Quick Jump Anchor Pills */}
          <div className="mt-7 flex flex-wrap gap-2 border-t border-[#ebf1ee] pt-5">
            {QUICK_NAV.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rounded-lg border border-[#e0ebe6] bg-[#f7faf9] px-3 py-1.5 text-[11px] font-bold text-[#344945] transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {item.label}
              </a>
            ))}
          </div>
        </section>

        {/* SECTION: STEP-BY-STEP TUTORIAL */}
        <section id="tutorial" className="scroll-mt-20 space-y-5 rounded-[26px] border border-[#dce7e2] bg-white p-6 sm:p-8">
          <StageHeader
            stage="Quick Start Tutorial"
            title="Learn ATLAS in 7 Simple Steps"
            subtitle="Follow these steps in order the first time you build or audit a timetable."
            icon={BookOpen}
          />

          <div className="grid gap-3.5 md:grid-cols-2">
            {TUTORIAL_STEPS.map((item) => (
              <div key={item.step} className="flex items-start gap-3.5 rounded-2xl border border-[#e5ece9] bg-[#fafcfb] p-4">
                <span className="shrink-0 rounded-lg bg-[#4338ca] px-2.5 py-1 text-[10px] font-extrabold text-white">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-[#1e1b4b]">{item.title}</h3>
                  <p className="mt-1 text-[11px] leading-5 text-[#475569]">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Worked Excel Row Examples */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
            <h3 className="text-xs font-extrabold text-[#1e1b4b]">Worked Excel Cell &amp; Row Examples</h3>
            <p className="mt-0.5 text-[11px] text-[#475569]">
              Use these exact patterns when filling <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px]">Atlas-template-file.xlsx</code> or importing a manual timetable:
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-2 text-[11px]">
              <div className="rounded-xl border border-indigo-200/80 bg-white p-3">
                <p className="font-extrabold text-[#1e1b4b]">Load Sheet (`CSE-Load`)</p>
                <p className="mt-1 font-mono text-[10px] text-[#334155]">Database Engineering | 3 | 0 | 2 | SGS | PBM | BAJ | SGS ...</p>
                <p className="mt-1 font-mono text-[10px] text-indigo-700">PE = Distributed System | 3 | 0 | 0 | SSP</p>
              </div>
              <div className="rounded-xl border border-indigo-200/80 bg-white p-3">
                <p className="font-extrabold text-[#1e1b4b]">Manual Timetable Import Cell Syntax</p>
                <p className="mt-1 font-mono text-[10px] text-[#334155]">Lecture: DM / SK / CR101</p>
                <p className="mt-1 font-mono text-[10px] text-teal-700">Practical: S1 WP-I AMB PL (one batch per line)</p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 0: TIME GRID & EXCEL STRUCTURE */}
        <section id="time-excel" className="scroll-mt-20 space-y-5">
          <StageHeader
            stage="Foundation"
            title="Daily Time Grid & Excel Input Structure"
            subtitle="Understand the 6-slot daily matrix and the sheets included in Atlas-template-file.xlsx."
            icon={Clock}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#dce7e2] bg-white p-6">
              <h3 className="mb-3 text-sm font-extrabold text-[#1e1b4b]">Daily Timetable Grid (Monday – Friday)</h3>
              <div className="divide-y divide-[#eef3f1] overflow-hidden rounded-xl border border-[#e5ece9]">
                {TIME_SLOTS.map((slot) => (
                  <div
                    key={slot.label}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2 text-xs ${
                      slot.isBreak ? "bg-amber-50/70 text-amber-900" : "bg-white text-[#294943]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-14 font-extrabold">{slot.label}</span>
                      <span className="font-mono text-[11px] font-semibold">{slot.time}</span>
                    </div>
                    <span className="text-[11px] text-[#64748b]">{slot.note}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-5 text-[#64748b]">
                2-hour Practicals automatically span paired slots (<strong>9:15–11:15</strong>, <strong>11:30–1:30</strong>, or <strong>2:15–4:15</strong>).
              </p>
            </div>

            <div className="rounded-2xl border border-[#dce7e2] bg-white p-6">
              <h3 className="mb-3 text-sm font-extrabold text-[#1e1b4b]">Excel Workbook Sheets</h3>
              <div className="space-y-3">
                {WORKBOOK_SHEETS.map((sheet) => (
                  <div key={sheet.name} className="rounded-xl border border-[#e5ece9] bg-[#f9fbfa] p-3.5">
                    <p className="text-xs font-extrabold text-[#1e1b4b]">{sheet.name}</p>
                    <p className="mt-0.5 text-[11px] text-[#475569]">{sheet.purpose}</p>
                    <p className="mt-1 text-[10px] font-semibold text-[#64748b]">Columns: {sheet.columns}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* STAGE 1 */}
        <section id="stage-1" className="scroll-mt-20 space-y-5 rounded-[26px] border border-[#dce7e2] bg-white p-6 sm:p-8">
          <StageHeader
            stage="Stage 1"
            title="Import Data, Auto-Fixer & Manual Timetable Import"
            subtitle="Upload your course-load workbook or import an already-created Excel timetable for instant conflict checking."
            icon={Upload}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Visual: Dropzone + Manual Import */}
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-dashed border-[#c5d8d2] bg-[#fafcfb] p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#e7f5f1] text-[#3730a3]">
                      <FileSpreadsheet className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#142f2d]">Drop your workbook here (.xlsx / .xls)</p>
                      <p className="mt-0.5 text-[11px] text-[#718581]">Single-dept or multi-dept (CSE-Load, IT-Load, Global)</p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-[#102f2d] px-3 py-1.5 text-[10px] font-bold text-white">Browse</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                <div>
                  <p className="text-xs font-extrabold text-[#1e1b4b]">Import Manual Timetable (.xlsx)</p>
                  <p className="mt-0.5 text-[11px] text-[#475569]">
                    Upload an existing Division or Master Excel sheet (Time-as-rows or Day-as-rows) to jump straight to Stage 4.
                  </p>
                </div>
                <span className="rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-[10px] font-extrabold text-indigo-700">
                  Import Manual TT
                </span>
              </div>
            </div>

            {/* Instructions & Auto-Fixer Visual */}
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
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

              <ul className="space-y-2 text-xs text-[#475569]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span><strong>Workbook Validation:</strong> Flags missing sheets or invalid columns before Stage 3.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span><strong>Official Template:</strong> Download <code className="rounded bg-slate-100 px-1 py-0.5 text-[10px]">Atlas-template-file.xlsx</code> anytime.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* STAGE 2 */}
        <section id="stage-2" className="scroll-mt-20 space-y-5 rounded-[26px] border border-[#dce7e2] bg-white p-6 sm:p-8">
          <StageHeader
            stage="Stage 2"
            title="Configure Rules, Sync & Soft Preferences"
            subtitle="Customize course loads, locked slots, PE sync rules, faculty blackouts, and fairness preferences."
            icon={Settings}
          />

          {/* Visual Sub-Tabs Bar */}
          <div className="flex flex-wrap gap-2 rounded-2xl border border-[#e3ebe8] bg-[#f5f8f6] p-2">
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
                  active ? "bg-white text-[#3730a3] shadow-sm" : "text-[#64748b]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                <span className="rounded-md bg-[#eef3f1] px-1.5 py-0.5 text-[9px] font-extrabold">{badge}</span>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-[#e5ece9] bg-[#fafcfb] p-4">
              <p className="text-xs font-extrabold text-[#1e1b4b]">Course Load &amp; External Courses</p>
              <p className="mt-1 text-[11px] leading-5 text-[#64748b]">
                Review L-T-P hours, division faculty, and batch lab instructors. Mark visiting/external courses with fixed Day &amp; Slot locks.
              </p>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <p className="text-xs font-extrabold text-[#1e1b4b]">Soft Preferences (Fairness)</p>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5">
                  <span className="font-semibold text-[#334155]">Avoid First/Last Slot (9:15 &amp; 3:15)</span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">ON</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5">
                  <span className="font-semibold text-[#334155]">Max 2 Consecutive Hours</span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-800">ON</span>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-[#e5ece9] bg-[#fafcfb] p-4">
              <p className="text-xs font-extrabold text-[#1e1b4b]">PE Sync &amp; Faculty Availability</p>
              <p className="mt-1 text-[11px] leading-5 text-[#64748b]">
                Lock Professional Electives across multiple divisions into identical slots, and set per-faculty blackout windows or daily limits.
              </p>
            </div>
          </div>
        </section>

        {/* STAGE 3 */}
        <section id="stage-3" className="scroll-mt-20 space-y-5 rounded-[26px] border border-[#dce7e2] bg-white p-6 sm:p-8">
          <StageHeader
            stage="Stage 3"
            title="Engine Diagnostics & Scarcity Solver"
            subtitle="Pre-flight checks for shared faculty, course-to-lab resolution, and background Web Worker generation."
            icon={Cpu}
          />

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Shared Faculty Detection
              </div>
              <p className="mt-1.5 text-[11px] leading-5 text-amber-900/80">
                Detects instructors teaching across multiple departments (e.g., <strong>CSE</strong> &amp; <strong>IT</strong>) so the college-wide solver prevents cross-dept clashes.
              </p>
            </div>

            <div className="rounded-xl border border-[#e5ece9] bg-[#fafcfb] p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1e1b4b]">
                <Building2 className="h-4 w-4 text-[#4338ca]" />
                Course-to-Lab Resolution
              </div>
              <div className="mt-2 space-y-1 text-[11px] text-[#475569]">
                <p><strong>DBMS:</strong> Primary <code className="rounded bg-white px-1">DBL</code> → Fallback <code className="rounded bg-white px-1">PL</code></p>
                <p><strong>ML:</strong> Primary <code className="rounded bg-white px-1">PL</code> → Fallback <code className="rounded bg-white px-1">HPC</code></p>
              </div>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
              <div className="flex items-center justify-between text-xs font-extrabold text-[#1e1b4b]">
                <span>Web Worker Solver</span>
                <span className="text-indigo-700">78%</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-indigo-100">
                <div className="h-full w-3/4 rounded-full bg-[#4338ca]" />
              </div>
              <p className="mt-2 text-[10px] text-[#475569]">
                Scarcity-ranked placement runs without freezing the browser; includes live progress &amp; Cancel.
              </p>
            </div>
          </div>
        </section>

        {/* STAGE 4 */}
        <section id="stage-4" className="scroll-mt-20 space-y-6 rounded-[26px] border border-[#dce7e2] bg-white p-6 sm:p-8">
          <StageHeader
            stage="Stage 4"
            title="Scheduler Studio, Cell Inspector, Undo/Redo & Proxy Finder"
            subtitle="Five synchronized perspectives plus drag-and-drop editing, room overrides, pinning, and substitute discovery."
            icon={MonitorPlay}
          />

          {/* 5 Studio Tabs + Undo/Redo Toolbar Visual */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3ebe8] bg-[#f5f8f6] p-2.5">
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
                    active ? "bg-white text-[#3730a3] shadow-sm" : "text-[#64748b]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#dce7e2] bg-white px-2.5 py-1 text-[10px] font-bold text-[#334155]">
                <Undo2 className="h-3 w-3" /> Undo (Ctrl+Z)
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#dce7e2] bg-white px-2.5 py-1 text-[10px] font-bold text-[#334155]">
                <Redo2 className="h-3 w-3" /> Redo (Ctrl+Y)
              </span>
            </div>
          </div>

          {/* Interactive Grid + Floating Cell Inspector */}
          <div className="grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="rounded-2xl border border-[#dce7e2] bg-[#fafcfb] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#1e1b4b]">2D Matrix Editor (Drag &amp; Drop + Free Slot Highlight)</p>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700">Selected (Dimmed Others)</span>
                  <span className="rounded border border-emerald-400 bg-emerald-50 px-2 py-0.5 text-emerald-700">Free Slot</span>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#e5ece9] bg-white">
                <div className="min-w-[460px]">
                  <div className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] border-b border-[#e5ece9] bg-[#f6f9f8] text-center text-[10px] font-extrabold text-[#55736a]">
                    <span className="px-2 py-2 text-left">TIME</span>
                    {["MON", "TUE", "WED", "THU", "FRI"].map((d) => (
                      <span key={d} className="border-l border-[#e5ece9] py-2">{d}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] border-b border-[#eef3f1] text-[10px]">
                    <span className="flex items-center px-2 py-2.5 font-mono font-bold text-[#64748b]">9:15–10:15</span>
                    <div className="border-l border-[#eef3f1] p-1.5">
                      <div className="rounded-lg border-2 border-[#4338ca] bg-indigo-50 p-1.5">
                        <p className="font-extrabold text-[#1e1b4b]">DSA · SGS</p>
                        <p className="text-[9px] text-indigo-700">PGCR1 · Pinned</p>
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5 opacity-50">
                      <div className="rounded-lg bg-slate-100 p-1.5">
                        <p className="font-bold text-slate-700">OS · PBM</p>
                        <p className="text-[9px] text-slate-500">PGCR1</p>
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5">
                      <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-emerald-500 bg-emerald-50 p-1.5 font-extrabold text-emerald-700">
                        + Click to Place
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5 opacity-50">
                      <div className="rounded-lg bg-slate-100 p-1.5">
                        <p className="font-bold text-slate-700">DM · BAJ</p>
                        <p className="text-[9px] text-slate-500">PGCR1</p>
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5 opacity-50">
                      <div className="rounded-lg bg-purple-50 p-1.5">
                        <p className="font-bold text-purple-800">TOC (Tut)</p>
                        <p className="text-[9px] text-purple-600">TR1</p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-[76px_repeat(5,minmax(0,1fr))] text-[10px]">
                    <span className="flex items-center px-2 py-2.5 font-mono font-bold text-[#64748b]">2:15–4:15</span>
                    <div className="border-l border-[#eef3f1] p-1.5">
                      <div className="rounded-lg border border-teal-200 bg-teal-50 p-1.5">
                        <p className="font-extrabold text-teal-900">B1: DBMS (DBL)</p>
                        <p className="text-[9px] text-teal-700">B2: DSA (PL) · 2h</p>
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5">
                      <div className="rounded-lg bg-indigo-50/70 p-1.5">
                        <p className="font-bold text-indigo-900">PE-I (Sync)</p>
                        <p className="text-[9px] text-indigo-700">All Divs</p>
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5">
                      <div className="rounded-lg border border-teal-200 bg-teal-50 p-1.5">
                        <p className="font-extrabold text-teal-900">B1: OS (OSL)</p>
                        <p className="text-[9px] text-teal-700">B2: CN (NL) · 2h</p>
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5">
                      <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-emerald-500 bg-emerald-50 p-1.5 font-extrabold text-emerald-700">
                        + Click to Place
                      </div>
                    </div>
                    <div className="border-l border-[#eef3f1] p-1.5">
                      <div className="rounded-lg bg-slate-100 p-1.5">
                        <p className="font-bold text-slate-700">Minor Course</p>
                        <p className="text-[9px] text-slate-500">Global</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Cell Inspector + Proxy Finder */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#4338ca]">Floating Cell Inspector</p>
                <p className="mt-0.5 text-xs font-extrabold text-[#1e1b4b]">DSA (Monday · 9:15 – 10:15)</p>
                <div className="mt-2.5 flex items-center justify-between rounded-lg border border-[#e5ece9] bg-[#f8fbfa] px-2.5 py-1.5 text-[11px]">
                  <span className="font-bold text-[#1e1b4b]">Pin / Lock Session</span>
                  <span className="rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700">Locked</span>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-lg border border-[#e5ece9] px-2.5 py-1.5 text-[11px]">
                  <span className="font-bold text-[#334155]">Room: PGCR1</span>
                  <span className="text-[10px] font-bold text-emerald-700">Free</span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#dce7e2] bg-[#fafcfb] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#1e1b4b]">Proxy Finder (Substitute Radar)</span>
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Mon · 10:15</span>
                </div>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex justify-between rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5">
                    <span className="font-bold text-emerald-900">Prof. SDK (Free)</span>
                    <span className="text-[10px] text-emerald-700">1 hr today</span>
                  </div>
                  <div className="flex justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                    <span className="font-bold text-slate-700">Free Rooms</span>
                    <span className="text-[10px] text-slate-600">PGCR2, LAB-3</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STAGE 5 */}
        <section id="stage-5" className="scroll-mt-20 space-y-5 rounded-[26px] border border-[#dce7e2] bg-white p-6 sm:p-8">
          <StageHeader
            stage="Stage 5"
            title="Review, Analytics, Daily Heatmap & Version Slot Diff"
            subtitle="Audit empirical quality & fairness scores, locate gaps, and compare saved schedule versions."
            icon={ClipboardCheck}
          />

          <div className="grid gap-5 md:grid-cols-3">
            {/* Validation Score + Find Free Slots */}
            <div className="space-y-3 rounded-2xl border border-[#dce7e2] bg-[#fafcfb] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1e1b4b]">Validation &amp; Fairness</span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800">98 / 100</span>
              </div>
              <p className="text-[11px] text-[#64748b]">
                Verifies 0 faculty/room clashes, tracks unallocated sessions, and scores soft preference compliance.
              </p>
              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px]">
                <span className="font-bold text-amber-900">1 Unallocated Session</span>
                <span className="rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white">Find Free Slots</span>
              </div>
            </div>

            {/* Daily Load Heatmap */}
            <div className="rounded-2xl border border-[#dce7e2] bg-[#fafcfb] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1e1b4b]">Daily Load Heatmap</span>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">SY-A · 24/30</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                {[
                  { d: "Mon", n: "5/6", cls: "bg-indigo-600 text-white" },
                  { d: "Tue", n: "6/6", cls: "bg-rose-600 text-white" },
                  { d: "Wed", n: "4/6", cls: "bg-emerald-500 text-white" },
                  { d: "Thu", n: "5/6", cls: "bg-indigo-600 text-white" },
                  { d: "Fri", n: "4/6", cls: "bg-emerald-500 text-white" },
                ].map((col) => (
                  <div key={col.d} className="space-y-1">
                    <span className="block font-bold text-[#64748b]">{col.d}</span>
                    <div className={`rounded-lg py-2 font-extrabold ${col.cls}`}>{col.n}</div>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 text-[10px] text-[#64748b]">Spots overloaded 6/6 days vs. lighter 4/6 days per division.</p>
            </div>

            {/* Schedule Workbench & Version Slot Diff */}
            <div className="rounded-2xl border border-[#dce7e2] bg-[#fafcfb] p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1e1b4b]">Schedule Workbench · Slot Diff</span>
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">v1 → v2</span>
              </div>
              <div className="space-y-2 text-[10px]">
                <div className="rounded-lg border border-amber-200 bg-white p-2">
                  <p className="font-extrabold text-[#1e1b4b]">SY-A · Mon 9:15</p>
                  <p className="text-rose-700 line-through">Before: DSA · SGS · PGCR1</p>
                  <p className="font-bold text-emerald-700">After: DSA · SGS · CR2</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-white p-2">
                  <p className="font-extrabold text-[#1e1b4b]">SY-B · Wed 11:30</p>
                  <p className="font-bold text-emerald-700">+ Placed: TOC (Tut) · TR1</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STAGE 6 */}
        <section id="stage-6" className="scroll-mt-20 space-y-5 rounded-[26px] border border-[#dce7e2] bg-white p-6 sm:p-8">
          <StageHeader
            stage="Stage 6"
            title="Export Station, Bulk ZIP & Institution Branding"
            subtitle="Download formatted Excel workbooks, PDFs, or bulk ZIPs with merged practicals and custom signatures."
            icon={BarChart3}
          />

          <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-3">
              <p className="text-xs font-extrabold text-[#1e1b4b]">8 Export Formats + Department Scope Filter</p>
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
                  <div key={label} className="flex items-center gap-2 rounded-xl border border-[#e5ece9] bg-[#fafcfb] px-2.5 py-2 font-bold text-[#294943]">
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#4338ca]" />
                    <span className="truncate">{label}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-indigo-700" />
                  <div>
                    <p className="text-xs font-extrabold text-[#1e1b4b]">Bulk Distribution Pack (.zip)</p>
                    <p className="text-[10px] text-[#475569]">Bundles individual Division &amp; Faculty Excel files in one archive.</p>
                  </div>
                </div>
                <span className="rounded-lg bg-[#4338ca] px-2.5 py-1 text-[10px] font-bold text-white">Download ZIP</span>
              </div>
            </div>

            {/* Institution Branding Preview */}
            <div className="rounded-2xl border border-[#dce7e2] bg-[#fafcfb] p-4">
              <p className="text-xs font-extrabold text-[#1e1b4b]">Institution Branding &amp; Signatures Preview</p>
              <div className="mt-3 rounded-xl border border-[#e5ece9] bg-white p-3.5 text-center text-[10px]">
                <p className="font-extrabold uppercase tracking-wider text-[#1e1b4b]">ATLAS Institute of Technology</p>
                <p className="text-[#475569]">Department of Computer Engineering · AY 2026–27</p>
                <div className="my-2.5 border-y border-dashed border-[#dce7e2] py-2 text-[9px] text-[#64748b]">
                  [ Merged Practicals · Wrapped Centered Text · Recess Headers ]
                </div>
                <div className="flex justify-between pt-1 font-bold text-[#334155]">
                  <span>HOD: Dr. A. Sharma</span>
                  <span>Principal: Dr. R. Verma</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WORKSPACES, BACKUP & SHORTCUTS */}
        <section id="workspaces" className="scroll-mt-20 space-y-5">
          <StageHeader
            stage="Workspace Controls"
            title="Semesters, Backup & Restore, Shortcuts & Safety"
            subtitle="Manage multiple academic years, clone setups, and work safely with undo history and delete guards."
            icon={Database}
          />

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#dce7e2] bg-white p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Database className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-extrabold text-[#0f172a]">Backup &amp; Semester Rollover</h3>
              </div>
              <ul className="space-y-1.5 text-[11px] leading-5 text-[#64748b]">
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Export Backup (.atlas.json):</strong> Save full semester state to disk.</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Import Backup (.json):</strong> Restore any workspace on any device.</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Rollover Setup:</strong> Clone courses, rooms &amp; rules into a new AY.</span></li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#dce7e2] bg-white p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Keyboard className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-extrabold text-[#0f172a]">Keyboard Shortcuts</h3>
              </div>
              <ul className="space-y-1.5 text-[11px] leading-5 text-[#64748b]">
                <li className="flex items-start gap-2"><Activity className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Ctrl + Z:</strong> Undo last edit (up to 15 steps)</span></li>
                <li className="flex items-start gap-2"><Activity className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Ctrl + Y / Ctrl + Shift + Z:</strong> Redo edit</span></li>
                <li className="flex items-start gap-2"><Sliders className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Esc:</strong> Close Cell Inspector or modals</span></li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#dce7e2] bg-white p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Volume2 className="h-4 w-4" />
                </div>
                <h3 className="text-xs font-extrabold text-[#0f172a]">Feedback &amp; Safety Guards</h3>
              </div>
              <ul className="space-y-1.5 text-[11px] leading-5 text-[#64748b]">
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>5s Toast Alerts:</strong> Bottom-right status notifications</span></li>
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Delete Guards:</strong> Confirmation prompts before deletions</span></li>
                <li className="flex items-start gap-2"><Zap className="mt-0.5 h-3 w-3 shrink-0 text-indigo-600" /><span><strong>Sound Control Panel:</strong> Mute or adjust UI audio cues</span></li>
              </ul>
            </div>
          </div>

          {/* Troubleshooting FAQ */}
          <div className="rounded-2xl border border-[#dce7e2] bg-white p-6">
            <h3 className="text-sm font-extrabold text-[#1e1b4b]">Troubleshooting &amp; Common Questions</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {FAQ_ITEMS.map((item) => (
                <div key={item.q} className="rounded-xl border border-[#e5ece9] bg-[#fafcfb] p-4">
                  <p className="text-xs font-extrabold text-[#0f172a]">{item.q}</p>
                  <p className="mt-1 text-[11px] leading-5 text-[#64748b]">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-[24px] bg-[#1e1b4b] p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#a9d5c2]">Ready to schedule?</p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">Download the template or jump into ATLAS.</h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/Atlas-template-file.xlsx"
              download="Atlas-template-file.xlsx"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white transition-colors hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              Atlas-template-file.xlsx
            </a>
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-[#1e1b4b] transition-colors hover:bg-indigo-50"
            >
              <Users className="h-3.5 w-3.5" />
              Go to Home
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
