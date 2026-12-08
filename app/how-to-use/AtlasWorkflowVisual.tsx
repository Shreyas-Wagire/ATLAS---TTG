"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownToLine,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  Layers3,
  Settings2,
  Sliders,
  Sparkles,
} from "lucide-react";

const ARCHITECTURE_NODES = [
  {
    id: "stage-1",
    step: "01",
    short: "Import",
    title: "Excel & Manual TT Ingestion",
    icon: FileSpreadsheet,
    eyebrow: "STAGE 1 · INPUT PIPELINE",
    description:
      "Parses single or multi-department Excel workbooks (Load, Location, Fixed, Global) or existing Manual Timetables, automatically cleaning typos and normalizing course names.",
    highlights: ["Auto typo cleanup", "Multi-dept tabs", "Manual TT clash audit"],
  },
  {
    id: "stage-2",
    step: "02",
    short: "Rules",
    title: "Constraints & Soft Preferences",
    icon: Settings2,
    eyebrow: "STAGE 2 · RULE ENGINE",
    description:
      "Configures L-T-P course loads, global preferences (Avoid 9:15 & 3:15, Max 2 Consecutive Hours), External Fixed slots, PE Sync groups, and Faculty blackouts.",
    highlights: ["PE Sync groups", "Faculty blackouts", "Soft preferences"],
  },
  {
    id: "stage-3",
    step: "03",
    short: "Engine",
    title: "Diagnostics & Smart Solver",
    icon: Cpu,
    eyebrow: "STAGE 3 · SOLVER CORE",
    description:
      "Runs pre-flight blocking checks, alerts on cross-department shared faculty, resolves Primary → Fallback labs, and generates conflict-free schedules.",
    highlights: ["Lab fallback routing", "Shared faculty guard", "2h practical packing"],
  },
  {
    id: "stage-4",
    step: "04",
    short: "Studio",
    title: "Interactive Timetable Studio",
    icon: Sliders,
    eyebrow: "STAGE 4 · LIVE EDITOR",
    description:
      "Drag and drop sessions with live clash validation, pin/lock cells via the Cell Inspector, undo/redo with Ctrl+Z/Ctrl+Y, and find substitutes with Proxy Finder.",
    highlights: ["Drag & drop swap", "Pin / Lock cells", "Proxy Finder"],
  },
  {
    id: "stage-5",
    step: "05",
    short: "Analytics",
    title: "Fairness, Healing & Slot Diff",
    icon: BarChart3,
    eyebrow: "STAGE 5 · VERIFICATION",
    description:
      "Scores schedule quality and fairness, visualizes daily load heatmaps, jumps to green conflict-free slots for unallocated sessions, and compares versions with Slot Diff.",
    highlights: ["Validation score", "Find Free Slots", "Slot Diff comparison"],
  },
  {
    id: "stage-6",
    step: "06",
    short: "Export",
    title: "Branded Excel, PDF & ZIP Packs",
    icon: Download,
    eyebrow: "STAGE 6 · DISTRIBUTION",
    description:
      "Exports styled Division, Faculty, Lab, Batch, and Master timetables as Excel workbooks, printable PDFs, or a single-click .zip distribution bundle.",
    highlights: ["Division & Faculty .xlsx", "Lab & Batch views", "One-click .ZIP pack"],
  },
];

export default function AtlasWorkflowVisual() {
  const [activeIndex, setActiveIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const activeNode = ARCHITECTURE_NODES[activeIndex];
  const ActiveIcon = activeNode.icon;

  return (
    <section className="space-y-6" aria-labelledby="atlas-guide-title">
      {/* Hero Card */}
      <div className="relative isolate overflow-hidden rounded-[28px] border border-[#dce8ef] bg-white shadow-[0_24px_70px_-48px_rgba(0,53,87,0.4)]">
        <div aria-hidden="true" className="atlas-grid-bg pointer-events-none absolute inset-0 opacity-30" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 -z-10 h-[380px] w-[480px] rounded-full bg-[#EAF6FF]/90 blur-3xl" />

        <div className="relative grid items-center gap-8 px-6 py-8 sm:px-10 sm:py-11 lg:grid-cols-[0.95fr_1.05fr] lg:px-12">
          {/* Left Copy */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#cce3f2] bg-[#EAF6FF] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
              <Sparkles className="h-3.5 w-3.5" />
              Complete System Architecture
            </div>
            <h1
              id="atlas-guide-title"
              className="mt-4 text-3xl font-extrabold leading-[1.06] tracking-[-0.045em] text-[#17212B] sm:text-4xl lg:text-[42px]"
            >
              Understand every layer of ATLAS, from Excel to export.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-[#5b6b79] sm:text-base">
              Explore interactive diagrams, animated pipelines, and every micro-feature across Stages 1–6 so you can build, audit, and publish clash-free campus timetables.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#stage-1"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#005B91] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#004a78] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40"
              >
                Explore Stages 1–6 <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="/Atlas-template-file.xlsx"
                download="Atlas-template-file.xlsx"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-4 text-xs font-bold text-[#17212B] transition hover:border-[#a7c5d7] hover:text-[#005B91]"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" /> Download Template (.xlsx)
              </a>
            </div>
          </motion.div>

          {/* Right: Animated 6-Stage System Pipeline */}
          <div className="rounded-[22px] border border-[#dce8ef] bg-[#f8fbfe]/90 p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
                <Layers3 className="h-3.5 w-3.5" />
                Interactive Engine Pipeline
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> 6 Connected Stages
              </span>
            </div>

            {/* 6 Interactive Nodes */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {ARCHITECTURE_NODES.map((node, index) => {
                const Icon = node.icon;
                const selected = activeIndex === index;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-pressed={selected}
                    className={`relative flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40 ${
                      selected
                        ? "border-[#005B91] bg-white shadow-sm"
                        : "border-[#dce8ef] bg-white/80 hover:border-[#b6d7eb] hover:bg-white"
                    }`}
                  >
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${
                        selected ? "bg-[#005B91] text-white" : "bg-[#EAF6FF] text-[#005B91]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[9px] font-extrabold uppercase tracking-wider text-[#7c919e]">
                        Stage {node.step}
                      </span>
                      <span className="block truncate text-xs font-extrabold text-[#17212B]">
                        {node.short}
                      </span>
                    </div>
                    {selected && !reduceMotion && (
                      <motion.span
                        layoutId="atlas-arch-pulse"
                        className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#38bdf8]"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Node Detail Box */}
            <motion.div
              key={activeNode.id}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="mt-3 rounded-xl border border-[#cce3f2] bg-white p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ActiveIcon className="h-4 w-4 text-[#005B91]" />
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
                    {activeNode.eyebrow}
                  </span>
                </div>
                <a
                  href={`#${activeNode.id}`}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#005B91] hover:underline"
                >
                  Jump to section <ArrowRight className="h-3 w-3" />
                </a>
              </div>
              <h2 className="mt-1.5 text-sm font-extrabold text-[#17212B]">{activeNode.title}</h2>
              <p className="mt-1 text-xs leading-5 text-[#5b6b79]">{activeNode.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeNode.highlights.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-[#dce8ef] bg-[#f8fbfe] px-2.5 py-0.5 text-[10px] font-bold text-[#005B91]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
