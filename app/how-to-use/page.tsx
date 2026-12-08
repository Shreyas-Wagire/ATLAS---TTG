import type { Metadata } from "next";
import Link from "next/link";
import AtlasWorkflowVisual from "./AtlasWorkflowVisual";
import {
  AnalyticsExportDiagram,
  SlotArchitectureDiagram,
  SolverEngineDiagram,
  StudioInteractionDiagram,
  WorkbookPipelineDiagram,
} from "./AtlasIllustrations";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Building2,
  CircleHelp,
  Clock,
  Cpu,
  Download,
  FileSpreadsheet,
  GitCompare,
  Layers,
  Link2,
  Lock,
  type LucideIcon,
  Printer,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Undo2,
  Upload,
  UserCheck,
  Volume2,
  Zap,
} from "lucide-react";

export const metadata: Metadata = {
  title: "How to Use ATLAS — Complete System & Feature Guide | ATLAS Engine",
  description:
    "Deep visual guide to ATLAS Engine: animated architecture diagrams, Excel & Manual TT import, Stage 1–6 workflows, and every micro-feature explained.",
};

const QUICK_NAV = [
  { id: "tutorial", label: "Quick Start" },
  { id: "time-excel", label: "Time & Excel" },
  { id: "stage-1", label: "Stage 1 · Import" },
  { id: "stage-2", label: "Stage 2 · Rules" },
  { id: "stage-3", label: "Stage 3 · Solver" },
  { id: "stage-4", label: "Stage 4 · Studio" },
  { id: "stage-5", label: "Stage 5–6 · Analytics & Export" },
  { id: "workspaces", label: "Workspaces & FAQ" },
];

const TUTORIAL_STEPS = [
  {
    step: "Step 01",
    title: "Create or Rollover a Semester Workspace",
    detail:
      "Open Semesters from the header or Home page. Create a fresh academic year workspace, clone an earlier semester with Rollover Setup (copies rooms, constraints, sync rules, and faculty blackouts), or import a .atlas.json backup.",
  },
  {
    step: "Step 02",
    title: "Prepare Workbook or Existing Manual TT",
    detail:
      "Download Atlas-template-file.xlsx and fill Load, Location, Fixed, and Global sheets—or skip the template and upload an existing manual timetable Excel file directly.",
  },
  {
    step: "Step 03",
    title: "Upload & Auto-Sanitize in Stage 1",
    detail:
      "Drop your .xlsx file in Stage 1. ATLAS automatically cleans spacing/casing typos, normalizes subject names, and flags any missing sheets or columns.",
  },
  {
    step: "Step 04",
    title: "Configure Rules & Soft Preferences in Stage 2",
    detail:
      "Review Course Load (L-T-P), toggle Global Constraints (Avoid 9:15 & 3:15, Max 2 Consecutive Hours), verify External Fixed slots, build PE Sync groups, and mark Faculty Availability blackouts.",
  },
  {
    step: "Step 05",
    title: "Run Diagnostics & Generate in Stage 3",
    detail:
      "Confirm zero blocking errors, review cross-department shared faculty alerts and Primary → Fallback lab mappings, then click Generate Engine.",
  },
  {
    step: "Step 06",
    title: "Refine, Pin & Find Proxies in Stage 4",
    detail:
      "Drag and drop sessions to swap with live validation, click any cell to open the Cell Inspector (pin/lock or change room), use Ctrl+Z / Ctrl+Y to undo/redo, and use Proxy Finder for substitute teachers.",
  },
  {
    step: "Step 07",
    title: "Verify Fairness, Diff & Export in Stages 5–6",
    detail:
      "Inspect your Validation & Fairness Score and Daily Load Heatmap, click Find Free Slots for unallocated sessions, compare versions with Slot Diff, and export Division/Faculty/Lab/Batch Excel, PDF, or a .ZIP pack.",
  },
];

const WORKBOOK_SHEETS = [
  {
    name: "Load (or <DEPT>-Load)",
    purpose: "Courses, L-T-P hours, division theory faculty, and batch-wise lab faculty.",
    columns: "Year (SY/TY/BTech), L, T, P, Divisions (A, B, C), Batches (1–12). Prefix electives with 'PE = Course Name'.",
  },
  {
    name: "Location (or <DEPT>-Location)",
    purpose: "Maps each division & course to a Home Classroom, Primary Lab, Fallback Lab, and Tutorial Room.",
    columns: "Year, Division, Classroom, Course, Primary Lab, Fallback Lab, Tutorial Room.",
  },
  {
    name: "Fixed (or <DEPT>-Fixed)",
    purpose: "Locks fixed or external sessions (e.g., Aptitude, Institute Electives) to exact Days and Times.",
    columns: "Year, Course, L, T, P, A, B, C, DAY, TIME (e.g., WED | 11.30 - 1.30).",
  },
  {
    name: "Global",
    purpose: "Coordinates college-wide shared courses (e.g., Minor Courses) across departments & PR-Batches.",
    columns: "Year, L, T, P, A, B, C, DAY, TIME, PR-Batch, Batches 1–12.",
  },
];

const STAGE_1_FEATURES = [
  {
    icon: FileSpreadsheet,
    title: "Template & Multi-Dept Tabs",
    desc: "Supports single-department sheets (Load, Location, Fixed) or multi-department prefixed tabs (<DEPT>-Load, <DEPT>-Location, <DEPT>-Fixed) in one workbook.",
  },
  {
    icon: Zap,
    title: "Auto-Sanitization & Typo Cleanup",
    desc: "Automatically trims whitespace, normalizes subject names, and fixes common formatting inconsistencies before validation.",
  },
  {
    icon: Upload,
    title: "Import Manual Timetable (.xlsx)",
    desc: "Already have a manual Excel timetable? Upload it directly (including Saturday sheets or Master TT) to run instant clash detection and analytics.",
  },
];

const STAGE_2_FEATURES = [
  {
    icon: BookOpen,
    title: "Course Load & PE= Prefixing",
    desc: "Inspects Lecture (L), Tutorial (T), and Practical (P) hours per division. Courses prefixed with 'PE =' are recognized as Parallel Electives.",
  },
  {
    icon: Settings,
    title: "Global Soft Constraints",
    desc: "Toggle 'Avoid 9:15 & 3:15' edge slots, 'Max 2 Consecutive Hours' for faculty fatigue prevention, and balanced daily distribution.",
  },
  {
    icon: Link2,
    title: "PE Sync Rule Builder",
    desc: "Synchronize parallel electives across divisions or departments so students can attend shared elective tracks without clashes.",
  },
  {
    icon: Clock,
    title: "Faculty Availability Blackouts",
    desc: "Mark specific day/time slots as unavailable for visiting or senior faculty; the solver strictly avoids those windows.",
  },
];

const STAGE_3_FEATURES = [
  {
    icon: ShieldCheck,
    title: "Pre-Flight Blocking Validator",
    desc: "Catches missing rooms, unmapped lab batches, or impossible hour totals before generation starts.",
  },
  {
    icon: Building2,
    title: "Primary → Fallback Lab Routing",
    desc: "If a division's Primary Lab is occupied by another batch or department, courseLabResolver automatically routes to the Fallback Lab.",
  },
  {
    icon: Cpu,
    title: "Multi-Pass Solver (CASC + DAPS)",
    desc: "Places Fixed & Global locks first, packs 2-hour batch practicals into valid pairs, then optimizes Lectures & Tutorials across departments.",
  },
];

const STAGE_4_FEATURES = [
  {
    icon: Sliders,
    title: "Drag & Drop with Live Guard",
    desc: "Drag any session to another slot; validateSessionMove checks faculty, room, batch, and sync rules in real time before allowing the drop.",
  },
  {
    icon: Lock,
    title: "Cell Inspector (Pin & Room Swap)",
    desc: "Click any cell to open the floating Cell Inspector. Pin/Lock sessions so re-generation keeps them fixed, or switch classrooms/labs on the fly.",
  },
  {
    icon: UserCheck,
    title: "Proxy Finder (Substitute Radar)",
    desc: "Need a substitute teacher? Select any slot and Proxy Finder lists all free faculty members ranked by current workload.",
  },
  {
    icon: Layers,
    title: "4 Live Grid Perspectives",
    desc: "Switch seamlessly between Division, Faculty, Location/Lab, and Batch grids—every edit stays synchronized across all four views.",
  },
  {
    icon: Undo2,
    title: "Undo / Redo History (Ctrl+Z / Y)",
    desc: "Experiment freely with manual edits; full undo/redo history lets you step backward and forward instantly.",
  },
  {
    icon: Volume2,
    title: "Audio Feedback Toggle",
    desc: "Subtle optional sound effects (sfx) confirm successful drops, locks, and generation completion.",
  },
];

const STAGE_5_6_FEATURES = [
  {
    icon: BarChart3,
    title: "Validation & Fairness Score",
    desc: "Computes an objective 0–100 score across allocation rate, clash count, faculty fatigue, and daily load balance.",
  },
  {
    icon: Zap,
    title: "Find Free Slots (1-Click Healing)",
    desc: "For any unallocated session in Stage 5, click 'Find Free Slots' to jump to Stage 4 with every conflict-free slot highlighted in green.",
  },
  {
    icon: GitCompare,
    title: "Slot Diff (Version Comparison)",
    desc: "Compare up to 3 saved schedule snapshots side-by-side to see exactly which sessions moved, changed rooms, or were newly placed.",
  },
  {
    icon: Download,
    title: "Branded Excel, PDF & .ZIP Pack",
    desc: "Download formatted Division, Faculty, Lab, Batch, and Master workbooks, print-ready PDFs, or a single-click .ZIP bundle of everything.",
  },
];

const WORKSPACE_FEATURES = [
  {
    icon: RotateCcw,
    title: "Rollover Setup",
    desc: "Clone an existing semester's rooms, global constraints, sync rules, and faculty blackouts into a new academic year in one click.",
  },
  {
    icon: Download,
    title: ".atlas.json Backup & Restore",
    desc: "Export any workspace as a portable .atlas.json file to share with colleagues or move to another computer.",
  },
  {
    icon: Layers,
    title: "Status Lifecycle & Reset",
    desc: "Organize workspaces as Active, Draft, or Archived. Use Reset Data to clear workbooks/timetables while keeping workspace metadata.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Why did a 2-hour practical not merge in Excel?",
    a: "Practicals must start on an even slot pair (9:15, 11:30, or 2:15) so they span a valid 2-hour block (9:15–11:15, 11:30–1:30, or 2:15–4:15). They cannot cross Recess or Lunch.",
  },
  {
    q: "How do I place an unallocated session manually?",
    a: "Go to Stage 5 → Unallocated Sessions and click 'Find Free Slots'. ATLAS jumps to Stage 4 and highlights every conflict-free slot in green—click any green slot to place it.",
  },
  {
    q: "Can I check conflicts on an existing manual Excel timetable?",
    a: "Yes. In Stage 1, click 'Import Manual Timetable (.xlsx)'. ATLAS parses division sheets or Master Timetable (including Saturday if present) and immediately runs the conflict detector.",
  },
  {
    q: "How do I move my workspace to another computer?",
    a: "Open Semesters → card menu → 'Export Backup' to save a .atlas.json file, then click 'Import' on the target computer.",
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
      <p className="max-w-md text-xs leading-5 text-[#5b6b79]">{subtitle}</p>
    </div>
  );
}

function FeatureGrid({
  items,
}: {
  items: { icon: LucideIcon; title: string; desc: string }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.title}
            className="rounded-2xl border border-[#dce8ef] bg-[#fdfdfe] p-4 transition-colors hover:border-[#b6d7eb] hover:bg-[#f8fbfe]"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#EAF6FF] text-[#005B91]">
                <Icon className="h-4 w-4" />
              </span>
              <h3 className="text-xs font-extrabold text-[#17212B] sm:text-[13px]">{item.title}</h3>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#5b6b79]">{item.desc}</p>
          </div>
        );
      })}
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
              <p className="text-xs font-extrabold tracking-tight text-[#17212B]">ATLAS Engine</p>
              <p className="text-[10px] font-medium text-[#5b6b79]">Complete System &amp; Feature Manual</p>
            </div>
            <div className="min-w-0 sm:hidden">
              <p className="truncate text-xs font-extrabold tracking-tight text-[#17212B]">ATLAS Guide</p>
              <p className="text-[9px] font-medium text-[#64748b]">System &amp; Features</p>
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

      <main className="mx-auto max-w-6xl space-y-8 px-3 py-6 pb-28 sm:space-y-10 sm:px-6 sm:py-10 sm:pb-16 lg:px-8">
        {/* Interactive System Architecture Hero */}
        <AtlasWorkflowVisual />

        {/* Quick Navigation Pills */}
        <nav aria-label="Guide sections" className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {QUICK_NAV.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="shrink-0 rounded-full border border-[#dce8ef] bg-white px-3.5 py-2 text-[11px] font-bold text-[#5b6b79] transition-colors hover:border-[#b7d0df] hover:bg-[#EAF6FF] hover:text-[#005B91]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* SECTION: QUICK START TUTORIAL */}
        <section id="tutorial" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Quick Start Tutorial"
            title="End-to-end workflow in 7 steps"
            subtitle="Follow this sequence the first time you build, audit, or publish a semester timetable."
            icon={BookOpen}
          />
          <div className="grid gap-3.5 md:grid-cols-2">
            {TUTORIAL_STEPS.map((item) => (
              <div key={item.step} className="flex items-start gap-3.5 rounded-2xl border border-[#dce8ef] bg-[#fdfdfe] p-4">
                <span className="shrink-0 rounded-lg bg-[#005B91] px-2.5 py-1 text-[10px] font-extrabold text-white">
                  {item.step}
                </span>
                <div>
                  <h3 className="text-xs font-extrabold text-[#17212B] sm:text-sm">{item.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#5b6b79]">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION: TIME & EXCEL ARCHITECTURE */}
        <section id="time-excel" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Core Architecture"
            title="Time slots, 2-hour practicals & Excel sheets"
            subtitle="How ATLAS structures the college day and maps your workbook tabs into scheduling constraints."
            icon={Clock}
          />
          <SlotArchitectureDiagram />
          <div className="grid gap-3.5 sm:grid-cols-2">
            {WORKBOOK_SHEETS.map((sheet) => (
              <div key={sheet.name} className="rounded-2xl border border-[#dce8ef] bg-[#f8fbfe] p-4">
                <p className="text-xs font-extrabold text-[#005B91]">{sheet.name}</p>
                <p className="mt-1 text-xs font-semibold text-[#17212B]">{sheet.purpose}</p>
                <p className="mt-1.5 text-[11px] leading-4 text-[#5b6b79]">{sheet.columns}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION: STAGE 1 */}
        <section id="stage-1" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Stage 1 · Ingestion"
            title="Import, auto-sanitization & Manual TT audit"
            subtitle="Upload a structured workbook or an existing manual Excel timetable to begin."
            icon={Upload}
          />
          <WorkbookPipelineDiagram />
          <FeatureGrid items={STAGE_1_FEATURES} />
        </section>

        {/* SECTION: STAGE 2 */}
        <section id="stage-2" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Stage 2 · Configuration"
            title="Course load, soft preferences & sync rules"
            subtitle="Fine-tune campus rules, elective synchronization, and faculty availability before solving."
            icon={Settings}
          />
          <FeatureGrid items={STAGE_2_FEATURES} />
        </section>

        {/* SECTION: STAGE 3 */}
        <section id="stage-3" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Stage 3 · Diagnostics & Solver"
            title="Pre-flight checks, lab fallback & smart generation"
            subtitle="Verify zero blocking errors, inspect cross-department faculty, and run the multi-pass solver."
            icon={Cpu}
          />
          <SolverEngineDiagram />
          <FeatureGrid items={STAGE_3_FEATURES} />
        </section>

        {/* SECTION: STAGE 4 */}
        <section id="stage-4" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Stage 4 · Interactive Studio"
            title="Live drag & drop, Cell Inspector & Proxy Finder"
            subtitle="Refine every detail manually with real-time clash protection, pinning, undo/redo, and 4 synchronized views."
            icon={Sliders}
          />
          <StudioInteractionDiagram />
          <FeatureGrid items={STAGE_4_FEATURES} />
        </section>

        {/* SECTION: STAGES 5 & 6 */}
        <section id="stage-5" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Stages 5 & 6 · Analytics, Diff & Export"
            title="Fairness scoring, Slot Diff & branded export packs"
            subtitle="Audit schedule quality, heal unallocated sessions, compare versions, and publish ready-to-share files."
            icon={Printer}
          />
          <AnalyticsExportDiagram />
          <FeatureGrid items={STAGE_5_6_FEATURES} />
        </section>

        {/* SECTION: WORKSPACES & FAQ */}
        <section id="workspaces" className="scroll-mt-24 space-y-5 rounded-[24px] border border-[#dce8ef] bg-white p-5 sm:p-8">
          <StageHeader
            stage="Workspaces & Support"
            title="Semester management, backups & common questions"
            subtitle="Manage multiple academic years, roll over rules, and troubleshoot common Excel edge cases."
            icon={CircleHelp}
          />
          <FeatureGrid items={WORKSPACE_FEATURES} />
          <div className="grid gap-3.5 md:grid-cols-2">
            {FAQ_ITEMS.map((faq) => (
              <div key={faq.q} className="rounded-2xl border border-[#dce8ef] bg-[#f8fbfe] p-4">
                <h3 className="text-xs font-extrabold text-[#17212B]">{faq.q}</h3>
                <p className="mt-1.5 text-xs leading-5 text-[#5b6b79]">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
