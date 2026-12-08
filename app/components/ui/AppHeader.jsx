'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Building2,
  Check,
  ClipboardCheck,
  Compass,
  Cpu,
  Download,
  Home,
  LayoutGrid,
  MonitorPlay,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Upload,
} from 'lucide-react';
import ShimmerButton from './ShimmerButton.jsx';
import { useProductTour } from '../ProductTourProvider.jsx';

const STAGES = [
  { id: 1, name: 'Stage 1', label: 'Import Data', icon: Upload },
  { id: 2, name: 'Stage 2', label: 'Configure Rules', icon: Settings },
  { id: 3, name: 'Stage 3', label: 'Diagnostics', icon: Cpu },
  { id: 4, name: 'Stage 4', label: 'Scheduler Studio', icon: MonitorPlay },
  { id: 5, name: 'Stage 5', label: 'Analytics', icon: ClipboardCheck },
  { id: 6, name: 'Stage 6', label: 'Export', icon: BarChart3 },
];

const interaction = {
  whileHover: { y: -1 },
  whileTap: { scale: 0.97 },
  transition: { type: 'spring', stiffness: 460, damping: 30 },
};

function ViewSwitcher({ activeView, onViewChange, compact = false, hero = false }) {
  return (
    <nav
      data-tour="nav-view-switcher"
      aria-label="Main navigation"
      className={`flex items-center gap-1 rounded-full border p-1 transition-colors ${
        hero
          ? 'border-white/25 bg-white/10 backdrop-blur-md'
          : 'border-[#dce6ee] bg-[#f2f6fa]'
      } ${compact ? 'w-full' : ''}`}
    >
      {[
        { id: 'home', label: 'Home', icon: Home },
        { id: 'semesters', label: 'Semesters', icon: LayoutGrid },
      ].map(({ id, label, icon: Icon }) => {
        const selected = activeView === id;
        return (
          <motion.button
            key={id}
            type="button"
            aria-current={selected ? 'page' : undefined}
            onClick={() => onViewChange?.(id)}
            {...interaction}
            className={`relative flex min-h-8 flex-1 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition-colors duration-200 ${
              selected
                ? hero
                  ? 'text-white'
                  : 'text-[#0D1C42]'
                : hero
                  ? 'text-white/75 hover:text-white'
                  : 'text-[#5b6b79] hover:text-[#17212B]'
            }`}
          >
            {selected && (
              <motion.span
                layoutId="header-view-active"
                className={`absolute inset-0 rounded-full border ${
                  hero
                    ? 'border-white/30 bg-white/20 shadow-[0_2px_10px_rgba(0,0,0,0.12)]'
                    : 'border-[#e2ecf4] bg-white shadow-[0_2px_8px_rgba(15,43,66,0.08)]'
                }`}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <Icon className="relative h-3.5 w-3.5" />
            <span className="relative">{label}</span>
          </motion.button>
        );
      })}
    </nav>
  );
}

export default function AppHeader({
  activeView = 'studio',
  onViewChange,
  activeStep = 1,
  maxUnlockedStep = 1,
  onStepClick,
  hasData = false,
  canGenerate = true,
  hasTimetable = false,
  stats = {},
  onReset,
  onGenerate,
  isGenerating = false,
  timetable = null,
  latestSemester = null,
  onCreateSemester,
  departments = [],
  selectedDepartment = '',
  onDepartmentChange,
}) {
  const [scrolled, setScrolled] = useState(false);
  const isStickyHeader = activeView === 'home';
  const headerScrolled = scrolled && isStickyHeader;
  const heroTop = activeView === 'home' && !headerScrolled;
  const { openTourMenu, isTourActive } = useProductTour();

  // Keep unused-prop references clean for callers passing studio telemetry
  void stats;
  void timetable;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const visibleStages = STAGES.filter((stage) => stage.id !== 1);

  return (
    <motion.header
      initial={false}
      animate={{
        paddingTop: headerScrolled ? 10 : 0,
        paddingLeft: headerScrolled ? 16 : 0,
        paddingRight: headerScrolled ? 16 : 0,
        marginBottom: headerScrolled ? -10 : 0,
      }}
      transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      className={`z-50 w-full ${isStickyHeader ? 'sticky top-0' : 'relative'}`}
    >
      <motion.div
        initial={false}
        animate={{
          maxWidth: headerScrolled ? 1480 : 1520,
          borderRadius: headerScrolled ? 24 : 0,
          scale: headerScrolled ? 0.994 : 1,
          y: headerScrolled ? 2 : 0,
          backgroundColor: heroTop ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,0.92)',
          borderColor: heroTop
            ? 'rgba(255,255,255,0)'
            : headerScrolled
              ? 'rgba(214,226,236,0.9)'
              : 'rgba(224,234,242,0.9)',
          boxShadow: headerScrolled
            ? '0 18px 44px -26px rgba(15,43,66,0.32)'
            : '0 1px 0 rgba(15,43,66,0.03)',
        }}
        transition={{ type: 'spring', stiffness: 270, damping: 30 }}
        className="relative mx-auto overflow-hidden border backdrop-blur-xl"
      >
        {/* Top Command Bar */}
        <div className="mx-auto grid min-h-[64px] max-w-[1520px] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2.5 px-4 py-2 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-6 lg:px-7">
          {/* Left: Brand Identity + Active Semester Pill */}
          <div className="flex min-w-0 items-center gap-3">
            <motion.button
              type="button"
              onClick={() => onViewChange?.('home')}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              aria-label="ATLAS Engine home"
              className="group flex shrink-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D1C42]/50 focus-visible:ring-offset-2"
            >
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-xl border transition-transform duration-200 group-hover:scale-105 ${
                  heroTop
                    ? 'border-white/30 bg-white/15'
                    : 'border-[#d6e4ef] bg-[#f4f8fc] shadow-xs'
                }`}
              >
                <Image
                  src="/fav-icon.png"
                  alt="ATLAS"
                  width={24}
                  height={24}
                  className="h-6 w-6 rounded-lg object-contain"
                />
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className={`whitespace-nowrap text-[14px] font-extrabold tracking-[-0.035em] sm:text-[15px] ${
                    heroTop ? 'text-white' : 'text-[#17212B]'
                  }`}
                >
                  ATLAS{' '}
                  <span
                    className={`hidden font-semibold tracking-[-0.02em] sm:inline ${
                      heroTop ? 'text-white/75' : 'text-[#64748b]'
                    }`}
                  >
                    Engine
                  </span>
                </span>
                <span
                  className={`hidden rounded-md border px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide sm:inline ${
                    heroTop
                      ? 'border-white/25 bg-white/15 text-white'
                      : 'border-[#dce6ee] bg-[#f4f8fc] text-[#0D1C42]'
                  }`}
                >
                  v9
                </span>
              </span>
            </motion.button>

            {latestSemester && (
              <>
                <span
                  aria-hidden="true"
                  className={`hidden h-5 w-px sm:block ${
                    heroTop ? 'bg-white/20' : 'bg-[#e2ebf2]'
                  }`}
                />
                <div
                  title={`${latestSemester.name || 'Timetable'}${
                    latestSemester.academicYear ? ` · AY ${latestSemester.academicYear}` : ''
                  }`}
                  className={`hidden min-w-0 items-center gap-2 rounded-full border px-3 py-1.5 sm:flex ${
                    heroTop
                      ? 'border-white/25 bg-white/12 text-white'
                      : 'border-[#dce6ee] bg-[#f7fafd] text-[#17212B]'
                  }`}
                >
                  <BookOpen
                    className={`h-3.5 w-3.5 shrink-0 ${
                      heroTop ? 'text-white/85' : 'text-[#0D1C42]'
                    }`}
                  />
                  <span className="max-w-[140px] truncate text-[11px] font-bold">
                    {latestSemester.name || 'Workspace'}
                  </span>
                  {latestSemester.academicYear && (
                    <span
                      className={`hidden rounded-md px-1.5 py-0.5 text-[9px] font-extrabold xl:inline ${
                        heroTop
                          ? 'bg-white/15 text-white'
                          : 'bg-[#e6f1f8] text-[#0D1C42]'
                      }`}
                    >
                      {latestSemester.academicYear}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Center: Segmented View Switcher */}
          <div className="hidden lg:block lg:w-[230px]">
            <ViewSwitcher activeView={activeView} onViewChange={onViewChange} hero={heroTop} />
          </div>

          {/* Right: Contextual Actions */}
          <div className="flex items-center justify-end gap-2 lg:justify-self-end">
            <motion.button
              type="button"
              data-tour="nav-help-tour"
              onClick={openTourMenu}
              title="Help & Guided Tour"
              aria-label="Help & Guided Tour"
              {...interaction}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
                heroTop
                  ? 'border-white/30 bg-white/12 text-white hover:bg-white/22'
                  : 'border-[#dce6ee] bg-[#f7fafd] text-[#0D1C42] hover:border-[#b9d2e6] hover:bg-[#edf5fc]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Help &amp; Tour</span>
            </motion.button>

            {activeView === 'semesters' && (
              <ShimmerButton
                data-tour="semesters-new-btn"
                onClick={onCreateSemester}
                variant="primary"
                className="h-9 px-3.5 text-xs font-bold sm:px-4"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create semester</span>
              </ShimmerButton>
            )}

            {activeView === 'studio' && (
              <>
                {hasData && (
                  <motion.button
                    type="button"
                    onClick={onReset}
                    title="Reset system state"
                    aria-label="Reset system state"
                    whileHover={{ y: -1, color: '#b42318', borderColor: '#fecaca' }}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#dce6ee] bg-white px-3 text-xs font-semibold text-[#475569] transition-colors duration-200 hover:bg-[#FEF2F2]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </motion.button>
                )}
                {hasData && canGenerate && (
                  <ShimmerButton
                    data-tour="header-generate-btn"
                    onClick={onGenerate}
                    disabled={isGenerating}
                    variant="primary"
                    className="h-9 px-3.5 text-xs font-extrabold sm:px-4"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {isGenerating ? 'Generating…' : 'Generate Engine'}
                    </span>
                    <span className="sm:hidden">Generate</span>
                  </ShimmerButton>
                )}
                {hasTimetable && (
                  <ShimmerButton
                    onClick={() => onStepClick?.(6)}
                    variant="success"
                    className="h-9 px-3.5 text-xs font-extrabold sm:px-4"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export</span>
                  </ShimmerButton>
                )}
              </>
            )}
          </div>

          {/* Mobile View Switcher */}
          <div className="col-span-2 lg:hidden">
            <ViewSwitcher activeView={activeView} onViewChange={onViewChange} compact hero={heroTop} />
          </div>
        </div>

        {/* Studio Secondary Ribbon: Department Switcher + Stage Stepper */}
        {activeView === 'studio' && (activeStep > 1 || isTourActive) && (
          <div className="border-t border-[#e4edf4] bg-[#f7fafc]/95">
            <div className="mx-auto flex max-w-[1520px] flex-col gap-2 px-4 py-2 sm:px-6 lg:flex-row lg:items-center lg:gap-4 lg:px-7">
              {departments.length > 0 && (
                <nav
                  aria-label="Department workspaces"
                  className="flex shrink-0 items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-[#e2ecf3] bg-white/80 p-1"
                >
                  <span className="hidden items-center gap-1.5 px-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-[#7c8c99] lg:flex">
                    <Building2 className="h-3 w-3 text-[#0D1C42]" /> Dept
                  </span>
                  {departments.map((department) => {
                    const selected = department === selectedDepartment;
                    return (
                      <motion.button
                        key={department}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onDepartmentChange?.(department)}
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.96 }}
                        className={`relative shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D1C42]/40 ${
                          selected ? 'text-[#0D1C42]' : 'text-[#64748b] hover:text-[#17212B]'
                        }`}
                      >
                        {selected && (
                          <motion.span
                            layoutId="active-department-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            className="absolute inset-0 rounded-lg border border-[#cfe0ed] bg-[#eef6fc] shadow-xs"
                          />
                        )}
                        <span className="relative">{department}</span>
                      </motion.button>
                    );
                  })}
                </nav>
              )}

              <nav
                aria-label="Timetable stages"
                className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar"
              >
                {visibleStages.map((stage, index) => {
                  const isCompleted = stage.id < activeStep;
                  const isActive = stage.id === activeStep;
                  const isUnlocked = stage.id <= maxUnlockedStep;
                  const StageIcon = stage.icon;
                  return (
                    <React.Fragment key={stage.id}>
                      <motion.button
                        type="button"
                        data-tour={`stage-step-${stage.id}`}
                        onClick={() => isUnlocked && onStepClick?.(stage.id)}
                        disabled={!isUnlocked}
                        aria-current={isActive ? 'step' : undefined}
                        whileHover={isUnlocked ? { y: -1 } : undefined}
                        whileTap={isUnlocked ? { scale: 0.97 } : undefined}
                        transition={{ type: 'spring', stiffness: 430, damping: 30 }}
                        className={`relative flex min-h-9 shrink-0 items-center gap-2 rounded-xl px-2.5 py-1 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D1C42]/40 ${
                          isActive
                            ? 'text-[#0D1C42]'
                            : isCompleted
                              ? 'text-[#17212B] hover:bg-white/80'
                              : 'text-[#94a3b8]'
                        } ${isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="active-stage-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            className="absolute inset-0 rounded-xl border border-[#d4e3ef] bg-white shadow-[0_2px_10px_rgba(15,43,66,0.08)]"
                          />
                        )}
                        <span
                          className={`relative grid h-6 w-6 shrink-0 place-items-center rounded-lg transition-colors duration-200 ${
                            isActive
                              ? 'bg-[#0D1C42] text-white shadow-xs'
                              : isCompleted
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-[#edf3f7] text-[#94a3b8]'
                          }`}
                        >
                          {isCompleted ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <StageIcon className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <span className="relative flex flex-col leading-tight">
                          <span className="text-[10px] font-extrabold">{stage.name}</span>
                          <span className="mt-0.5 whitespace-nowrap text-[10px] font-medium opacity-80">
                            {stage.label}
                          </span>
                        </span>
                      </motion.button>
                      {index < visibleStages.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={`h-px min-w-3 flex-1 ${
                            isCompleted ? 'bg-emerald-200' : 'bg-[#dce7f0]'
                          }`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            </div>
          </div>
        )}
      </motion.div>
    </motion.header>
  );
}
