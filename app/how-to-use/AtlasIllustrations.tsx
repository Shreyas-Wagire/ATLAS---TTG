"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  Download,
  FileSpreadsheet,
  GitCompare,
  Layers,
  Lock,
  MousePointerClick,
  Redo2,
  ShieldCheck,
  Undo2,
  UserCheck,
} from "lucide-react";

/* ============================================================================
   1. WORKBOOK & MANUAL TT PIPELINE DIAGRAM (STAGE 1)
   ============================================================================ */
export function WorkbookPipelineDiagram() {
  const reduceMotion = useReducedMotion();
  const sheets = [
    { name: "Load", desc: "L-T-P, Faculty, PE=", color: "border-[#cce3f2] bg-[#EAF6FF] text-[#005B91]" },
    { name: "Location", desc: "Rooms, Primary/Fallback Labs", color: "border-teal-200 bg-[#E6F4F1] text-teal-800" },
    { name: "Fixed", desc: "Locked Day & Time Slots", color: "border-purple-200 bg-[#F3E8FF] text-purple-800" },
    { name: "Global", desc: "Shared Minors & PR-Batch", color: "border-amber-200 bg-[#FEF3C7] text-amber-800" },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#dce8ef] bg-[#f8fbfe] p-4 sm:p-5">
      <div aria-hidden="true" className="atlas-grid-bg pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative grid items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        {/* Left: Input Sheets */}
        <div className="space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
            01 · Excel Sheets (or Manual TT)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {sheets.map((sheet, idx) => (
              <motion.div
                key={sheet.name}
                initial={reduceMotion ? false : { opacity: 0, x: -8 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.3, delay: idx * 0.06 }}
                className={`rounded-xl border px-3 py-2.5 shadow-2xs ${sheet.color}`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                  <span>{sheet.name}</span>
                </div>
                <p className="mt-0.5 text-[10px] font-medium opacity-85">{sheet.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Center: Animated Connector */}
        <div className="flex items-center justify-center py-1 lg:px-2">
          <div className="flex items-center gap-2 rounded-full border border-[#cce3f2] bg-white px-3 py-1.5 shadow-2xs">
            <motion.span
              animate={reduceMotion ? undefined : { scale: [1, 1.25, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="h-2 w-2 rounded-full bg-[#005B91]"
            />
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#005B91]">
              Sanitize &amp; Normalize
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-[#005B91]" />
          </div>
        </div>

        {/* Right: Normalized Output */}
        <div className="space-y-2">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-emerald-700">
            02 · Validated Session Pool
          </p>
          <div className="rounded-xl border border-[#dce8ef] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#17212B]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Ready for Solver
              </span>
              <span className="rounded-md bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                Auto-cleaned
              </span>
            </div>
            <ul className="mt-2.5 space-y-1.5 text-[11px] font-medium text-[#5b6b79]">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#005B91]" />
                Fixes trailing spaces, casing &amp; subject typos
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#005B91]" />
                Detects multi-dept tabs (<code className="text-[#005B91]">CS-Load</code>, <code className="text-[#005B91]">IT-Load</code>)
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#005B91]" />
                Manual TT mode skips straight to clash audit
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. SLOT & 2-HOUR PRACTICAL ARCHITECTURE DIAGRAM (TIME & EXCEL)
   ============================================================================ */
export function SlotArchitectureDiagram() {
  const reduceMotion = useReducedMotion();
  const blocks = [
    { label: "Slot 1", time: "9:15–10:15", type: "slot", pair: "Pair A" },
    { label: "Slot 2", time: "10:15–11:15", type: "slot", pair: "Pair A" },
    { label: "Recess", time: "11:15–11:30", type: "break", pair: "Locked" },
    { label: "Slot 3", time: "11:30–12:30", type: "slot", pair: "Pair B" },
    { label: "Slot 4", time: "12:30–1:30", type: "slot", pair: "Pair B" },
    { label: "Lunch", time: "1:30–2:15", type: "break", pair: "Locked" },
    { label: "Slot 5", time: "2:15–3:15", type: "slot", pair: "Pair C" },
    { label: "Slot 6", time: "3:15–4:15", type: "slot", pair: "Pair C" },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#dce8ef] bg-white p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
            Daily Slot &amp; Practical Window Architecture
          </p>
          <p className="text-xs font-medium text-[#5b6b79]">
            2-hour Practicals lock onto even-indexed pairs (1–2, 3–4, 5–6) so they never cross Recess or Lunch.
          </p>
        </div>
        <span className="rounded-full border border-teal-200 bg-[#E6F4F1] px-2.5 py-1 text-[10px] font-extrabold text-teal-800">
          3 Valid 2h Lab Windows
        </span>
      </div>

      {/* Timeline Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[640px] space-y-2">
          {/* Top Pair Brackets */}
          <div className="grid grid-cols-[1fr_1fr_0.55fr_1fr_1fr_0.65fr_1fr_1fr] gap-1.5 text-center text-[10px] font-extrabold">
            <motion.div
              animate={reduceMotion ? undefined : { opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="col-span-2 rounded-lg border border-teal-300 bg-[#E6F4F1] py-1 text-teal-800"
            >
              2h Practical Window A (9:15–11:15)
            </motion.div>
            <div className="flex items-center justify-center text-[9px] text-[#94a3b8]">×</div>
            <motion.div
              animate={reduceMotion ? undefined : { opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 3, delay: 0.6, repeat: Infinity, ease: "easeInOut" }}
              className="col-span-2 rounded-lg border border-teal-300 bg-[#E6F4F1] py-1 text-teal-800"
            >
              2h Practical Window B (11:30–1:30)
            </motion.div>
            <div className="flex items-center justify-center text-[9px] text-[#94a3b8]">×</div>
            <motion.div
              animate={reduceMotion ? undefined : { opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 3, delay: 1.2, repeat: Infinity, ease: "easeInOut" }}
              className="col-span-2 rounded-lg border border-teal-300 bg-[#E6F4F1] py-1 text-teal-800"
            >
              2h Practical Window C (2:15–4:15)
            </motion.div>
          </div>

          {/* Individual Slots */}
          <div className="grid grid-cols-[1fr_1fr_0.55fr_1fr_1fr_0.65fr_1fr_1fr] gap-1.5">
            {blocks.map((b) =>
              b.type === "break" ? (
                <div
                  key={b.label}
                  className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-300 bg-[#FEF3C7]/60 px-1.5 py-2.5 text-center"
                >
                  <span className="text-[10px] font-extrabold text-amber-800">{b.label}</span>
                  <span className="mt-0.5 text-[9px] font-semibold tabular-nums text-amber-700">{b.time}</span>
                </div>
              ) : (
                <div
                  key={b.label}
                  className="flex flex-col items-center justify-center rounded-xl border border-[#dce8ef] bg-[#f8fbfe] px-2 py-2.5 text-center"
                >
                  <span className="text-[11px] font-extrabold text-[#005B91]">{b.label}</span>
                  <span className="mt-0.5 text-[9px] font-semibold tabular-nums text-[#5b6b79]">{b.time}</span>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. SOLVER & LAB FALLBACK ENGINE DIAGRAM (STAGE 3)
   ============================================================================ */
export function SolverEngineDiagram() {
  const reduceMotion = useReducedMotion();
  const [activeLayer, setActiveLayer] = useState(0);

  const layers = [
    {
      title: "1. Fixed & Global Locks",
      desc: "Places Fixed sheet entries & Global Minor courses first so they never move.",
      badge: "Hard Lock",
      color: "bg-purple-50 border-purple-200 text-purple-800",
    },
    {
      title: "2. Practical Packing + Lab Fallback",
      desc: "Packs 2-hour batch practicals into Primary Lab; auto-routes to Fallback Lab if busy.",
      badge: "courseLabResolver",
      color: "bg-[#E6F4F1] border-teal-200 text-teal-800",
    },
    {
      title: "3. Smart Lecture & Tutorial Solver",
      desc: "Balances daily load, respects faculty blackouts, PE sync rules & soft preferences.",
      badge: "CASC + DAPS",
      color: "bg-[#EAF6FF] border-[#cce3f2] text-[#005B91]",
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#dce8ef] bg-[#f8fbfe] p-4 sm:p-5">
      <div aria-hidden="true" className="atlas-grid-bg pointer-events-none absolute inset-0 opacity-35" />
      <div className="relative grid gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        {/* Left: Interactive Solver Layers */}
        <div className="space-y-2.5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
            Click a solver phase to inspect
          </p>
          {layers.map((layer, idx) => {
            const selected = activeLayer === idx;
            return (
              <button
                key={layer.title}
                type="button"
                onClick={() => setActiveLayer(idx)}
                className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005B91]/40 ${
                  selected
                    ? "border-[#005B91] bg-white shadow-sm"
                    : "border-[#dce8ef] bg-white/75 hover:border-[#b6d7eb] hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#17212B]">{layer.title}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${layer.color}`}>
                    {layer.badge}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-4 text-[#5b6b79]">{layer.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Right: Visual Lab Fallback & Shared Faculty Diagram */}
        <div className="rounded-2xl border border-[#dce8ef] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#edf4f8] pb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#17212B]">
              <Cpu className="h-3.5 w-3.5 text-[#005B91]" />
              Live Resolution Preview
            </span>
            <span className="text-[10px] font-bold text-emerald-700">0 Clashes</span>
          </div>

          <div className="mt-3 space-y-2.5 text-[11px]">
            <motion.div
              animate={reduceMotion ? undefined : { x: activeLayer === 1 ? [0, 3, 0] : 0 }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="rounded-xl border border-teal-200 bg-[#E6F4F1]/70 p-2.5"
            >
              <div className="flex items-center justify-between font-extrabold text-teal-900">
                <span>Primary Lab: DBL</span>
                <span className="text-[10px] text-amber-700">Occupied</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[10px] font-bold text-teal-800">
                <ArrowRight className="h-3 w-3" />
                <span>Auto-routed to Fallback Lab: PL-2</span>
              </div>
            </motion.div>

            <div className="rounded-xl border border-[#cce3f2] bg-[#EAF6FF]/60 p-2.5">
              <div className="flex items-center justify-between font-extrabold text-[#005B91]">
                <span>Cross-Dept Faculty Guard</span>
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <p className="mt-1 text-[10px] font-medium text-[#5b6b79]">
                Checks global occupancy across all departments before placing any session.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   4. STUDIO INTERACTION DIAGRAM (STAGE 4)
   ============================================================================ */
export function StudioInteractionDiagram() {
  const reduceMotion = useReducedMotion();
  const [pinned, setPinned] = useState(true);

  return (
    <div className="rounded-2xl border border-[#dce8ef] bg-[#f8fbfe] p-4 sm:p-5">
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        {/* Interactive Mini Grid */}
        <div className="rounded-xl border border-[#dce8ef] bg-white p-3.5 shadow-2xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#17212B]">
              <MousePointerClick className="h-3.5 w-3.5 text-[#005B91]" />
              Interactive Studio Grid
            </span>
            <div className="flex items-center gap-1.5 text-[10px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#dce8ef] bg-[#f8fbfe] px-2 py-0.5 text-[#5b6b79]">
                <Undo2 className="h-3 w-3" /> Ctrl+Z
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#dce8ef] bg-[#f8fbfe] px-2 py-0.5 text-[#5b6b79]">
                <Redo2 className="h-3 w-3" /> Ctrl+Y
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[10px]">
            <motion.div
              whileHover={reduceMotion ? undefined : { y: -2 }}
              className={`rounded-xl border-2 p-2.5 transition-colors ${
                pinned ? "border-[#005B91] bg-[#EAF6FF]" : "border-[#dce8ef] bg-white"
              }`}
            >
              <div className="flex items-center justify-between font-extrabold text-[#17212B]">
                <span>DSA · SGS</span>
                {pinned && <Lock className="h-3 w-3 text-[#005B91]" />}
              </div>
              <p className="mt-0.5 text-[#005B91]">PGCR1 · {pinned ? "Pinned" : "Movable"}</p>
            </motion.div>

            <motion.div
              animate={reduceMotion ? undefined : { scale: [1, 1.02, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500 bg-[#E6F4F1] p-2.5 text-center font-extrabold text-emerald-700"
            >
              <span>+ Free Slot</span>
              <span className="text-[9px] font-semibold">0 Conflicts</span>
            </motion.div>

            <div className="rounded-xl border border-red-200 bg-[#FEF2F2] p-2.5">
              <div className="flex items-center justify-between font-extrabold text-red-700">
                <span>OS · PBM</span>
                <AlertTriangle className="h-3 w-3" />
              </div>
              <p className="mt-0.5 text-red-600">Faculty Clash</p>
            </div>
          </div>
        </div>

        {/* Cell Inspector + Proxy Finder */}
        <div className="space-y-2.5">
          <div className="rounded-xl border border-[#dce8ef] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#005B91]">
                Cell Inspector
              </span>
              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                className="rounded-lg border border-[#cce3f2] bg-[#EAF6FF] px-2.5 py-1 text-[10px] font-extrabold text-[#005B91] transition-colors hover:bg-[#d9f0ff] cursor-pointer"
              >
                {pinned ? "Locked (Click to Unlock)" : "Unlocked (Click to Pin)"}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] font-medium text-[#5b6b79]">
              Click any cell to pin/lock it against re-generation, swap rooms, or inspect batch splits.
            </p>
          </div>

          <div className="rounded-xl border border-[#dce8ef] bg-white p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#17212B]">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                Proxy Finder
              </span>
              <span className="rounded bg-[#E6F4F1] px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                3 Free Faculty
              </span>
            </div>
            <p className="mt-1 text-[11px] text-[#5b6b79]">
              Instantly ranks available substitute teachers for any day &amp; time slot.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   5. ANALYTICS, SLOT DIFF & EXPORT DIAGRAM (STAGES 5 & 6)
   ============================================================================ */
export function AnalyticsExportDiagram() {
  const reduceMotion = useReducedMotion();
  const heatmap = [3, 5, 4, 2, 4, 4, 3, 5, 4, 3];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Stage 5: Fairness & Heatmap */}
      <div className="rounded-2xl border border-[#dce8ef] bg-[#f8fbfe] p-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
            Stage 5 · Validation &amp; Heatmap
          </span>
          <span className="rounded-full bg-[#E6F4F1] px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
            Score 96 / 100
          </span>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {heatmap.map((level, idx) => (
            <motion.div
              key={idx}
              initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.25, delay: idx * 0.03 }}
              className={`h-7 rounded-lg border text-center text-[10px] font-bold leading-7 ${
                level >= 5
                  ? "border-[#005B91]/30 bg-[#005B91] text-white"
                  : level >= 4
                  ? "border-[#70cbff]/50 bg-[#bae6fd] text-[#0D1C42]"
                  : "border-[#dce8ef] bg-white text-[#5b6b79]"
              }`}
            >
              {level}h
            </motion.div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-[#5b6b79]">
          <span className="inline-flex items-center gap-1.5">
            <GitCompare className="h-3.5 w-3.5 text-[#005B91]" />
            Slot Diff compares saved versions
          </span>
          <span className="text-[#005B91]">Find Free Slots →</span>
        </div>
      </div>

      {/* Stage 6: Branded Exports */}
      <div className="rounded-2xl border border-[#dce8ef] bg-[#f8fbfe] p-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#005B91]">
            Stage 6 · Branded Export Pack
          </span>
          <span className="rounded-full bg-[#EAF6FF] px-2.5 py-0.5 text-[10px] font-extrabold text-[#005B91]">
            One-Click .ZIP
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-bold text-[#17212B]">
          <div className="flex items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-3 py-2">
            <Download className="h-3.5 w-3.5 text-[#005B91]" />
            <span>Division Excel</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-3 py-2">
            <Download className="h-3.5 w-3.5 text-[#005B91]" />
            <span>Faculty Excel</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-3 py-2">
            <Building2 className="h-3.5 w-3.5 text-teal-700" />
            <span>Lab &amp; Batch</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[#dce8ef] bg-white px-3 py-2">
            <Layers className="h-3.5 w-3.5 text-purple-700" />
            <span>Master &amp; PDF</span>
          </div>
        </div>
      </div>
    </div>
  );
}
