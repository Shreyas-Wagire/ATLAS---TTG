/**
 * tourDefinitions.js
 * Reusable Driver.js tour definitions for every major ATLAS module.
 */

export const MODULE_TOURS = [
    {
        id: "dashboard",
        title: "Dashboard & Workspaces",
        description: "Overview, main navigation, workspace creation, and .atlas.json backups.",
        targetView: "semesters",
        steps: [
            {
                element: '[data-tour="nav-view-switcher"]',
                popover: {
                    title: "Main Navigation",
                    description: "Switch between the Home overview and your Semesters Dashboard anytime.",
                    side: "bottom",
                    align: "center",
                },
            },
            {
                element: '[data-tour="nav-help-tour"]',
                popover: {
                    title: "Help & Guided Tour",
                    description: "Open this menu anytime to launch the full tour, replay module tours, or open the step-by-step guide.",
                    side: "bottom",
                    align: "end",
                },
            },
            {
                element: '[data-tour="semesters-new-btn"]',
                popover: {
                    title: "Create a New Workspace",
                    description: "Start a fresh Academic Year workspace (e.g., Odd 2026–27) to keep each semester's workbook and schedule isolated.",
                    side: "bottom",
                    align: "end",
                },
            },
            {
                element: '[data-tour="semesters-import-backup"]',
                popover: {
                    title: "Import Workspace Backup",
                    description: "Restore a previously exported .atlas.json workspace snapshot on any device.",
                    side: "bottom",
                    align: "end",
                },
            },
            {
                element: '[data-tour="semesters-filters"]',
                popover: {
                    title: "Filter & Search Semesters",
                    description: "Filter workspaces by Active, Draft, or Archived status to stay organized across academic years.",
                    side: "bottom",
                    align: "start",
                },
            },
        ],
    },
    {
        id: "data-import",
        title: "Data Import & Manual TT",
        description: "Upload course-load Excel files, download the official template, or import an existing manual timetable.",
        targetView: "studio",
        targetStep: 1,
        steps: [
            {
                element: '[data-tour="stage1-dropzone"]',
                popover: {
                    title: "Upload Course Workbook (.xlsx)",
                    description: "Drag and drop your multi-sheet Excel workbook (Load, Location, Fixed, Global). ATLAS automatically cleans formatting typos on upload.",
                    side: "bottom",
                    align: "center",
                },
            },
            {
                element: '[data-tour="stage1-manual-import"]',
                popover: {
                    title: "Import Manual Timetable (.xlsx)",
                    description: "Already have a manually created timetable? Import it directly here to detect clashes, inspect workload, and edit slots live.",
                    side: "top",
                    align: "center",
                },
            },
        ],
    },
    {
        id: "load-management",
        title: "Load Management",
        description: "Inspect parsed courses, L-T-P hours, faculty assignments, divisions, and batch allocations.",
        targetView: "studio",
        targetStep: 2,
        targetConfigTab: "courses",
        requiresData: true,
        steps: [
            {
                element: '[data-tour="stage2-tabs"]',
                fallbackElement: '[data-tour="stage-step-2"]',
                popover: {
                    title: "Configuration Sub-Tabs",
                    description: "Switch between Course Load, Global Constraints, External Courses, Sync Rules, and Faculty Availability.",
                    side: "bottom",
                    align: "end",
                },
            },
            {
                element: '[data-tour="stage2-content"]',
                fallbackElement: '[data-tour="stage-step-2"]',
                popover: {
                    title: "Year-Wise Course Load",
                    description: "Verify Lecture (L), Tutorial (T), and Practical (P) hours along with division and batch-wise faculty assignments.",
                    side: "top",
                    align: "center",
                },
            },
        ],
    },
    {
        id: "constraints",
        title: "Global & Fixed Constraints",
        description: "Manage common sessions, soft fairness preferences, PE sync rules, and faculty availability.",
        targetView: "studio",
        targetStep: 2,
        targetConfigTab: "constraints",
        requiresData: true,
        steps: [
            {
                element: '[data-tour="stage2-tabs"]',
                fallbackElement: '[data-tour="stage-step-2"]',
                popover: {
                    title: "Constraint & Rule Categories",
                    description: "Use these tabs to manage Global/Fixed locks, External Courses, PE Sync Rules, and Faculty Availability blackouts.",
                    side: "bottom",
                    align: "end",
                },
            },
            {
                element: '[data-tour="stage2-content"]',
                fallbackElement: '[data-tour="stage-step-2"]',
                popover: {
                    title: "Global, Fixed & Soft Preferences",
                    description: "Lock common/fixed slots and toggle soft preferences like avoiding 9:15/3:15 slots or limiting consecutive teaching hours.",
                    side: "top",
                    align: "center",
                },
            },
        ],
    },
    {
        id: "generation",
        title: "Timetable Generation",
        description: "Review pre-flight engine diagnostics and launch the constraint-solving scheduler.",
        targetView: "studio",
        targetStep: 3,
        requiresData: true,
        steps: [
            {
                element: '[data-tour="stage3-checklist"]',
                fallbackElement: '[data-tour="stage-step-3"]',
                popover: {
                    title: "Pre-Generation Checklist",
                    description: "Confirm all course rows, department workspaces, and faculty assignments are ready with zero blocking errors.",
                    side: "bottom",
                    align: "center",
                },
            },
            {
                element: '[data-tour="header-generate-btn"]',
                fallbackElement: '[data-tour="stage-step-3"]',
                popover: {
                    title: "Generate Timetable Engine",
                    description: "Click here to run the scarcity-ranked solver in a background Web Worker across all divisions and years.",
                    side: "bottom",
                    align: "end",
                },
            },
        ],
    },
    {
        id: "location-management",
        title: "Location Management",
        description: "Inspect classroom, tutorial room, and laboratory schedules across all slots.",
        targetView: "studio",
        targetStep: 4,
        targetStudioTab: "location",
        requiresTimetable: true,
        steps: [
            {
                element: '[data-tour="stage4-tabs"]',
                fallbackElement: '[data-tour="stage-step-4"]',
                popover: {
                    title: "Location / Labs View",
                    description: "Select Location / Labs to inspect occupancy across every classroom, tutorial room, and laboratory.",
                    side: "bottom",
                    align: "end",
                },
            },
            {
                element: '[data-tour="stage4-content"]',
                fallbackElement: '[data-tour="stage-step-4"]',
                popover: {
                    title: "Room & Lab Occupancy Grid",
                    description: "Verify that no two divisions or batches double-book the same classroom or lab at the same time.",
                    side: "top",
                    align: "center",
                },
            },
        ],
    },
    {
        id: "results",
        title: "Timetable Results & Analytics",
        description: "Edit slots with drag-and-drop, find proxy faculty, inspect conflicts, heatmaps, and unallocated sessions.",
        targetView: "studio",
        targetStep: 4,
        targetStudioTab: "division",
        requiresTimetable: true,
        steps: [
            {
                element: '[data-tour="stage4-tabs"]',
                fallbackElement: '[data-tour="stage-step-4"]',
                popover: {
                    title: "5 Synchronized Studio Views",
                    description: "Switch between Division View, Faculty View, Location/Labs, Batch View, and Proxy Finder.",
                    side: "bottom",
                    align: "end",
                },
            },
            {
                element: '[data-tour="stage4-content"]',
                fallbackElement: '[data-tour="stage-step-4"]',
                popover: {
                    title: "Interactive 2D Timetable Grid",
                    description: "Drag sessions to move or swap, or click any cell to open the Cell Inspector (pin/lock sessions or override rooms).",
                    side: "top",
                    align: "center",
                },
            },
            {
                element: '[data-tour="stage-step-5"]',
                popover: {
                    title: "Stage 5 · Review & Analytics",
                    description: "Open Stage 5 to inspect validation & fairness scores, faculty/resource conflicts, Daily Load Heatmap, unallocated sessions, and Slot Diff.",
                    side: "bottom",
                    align: "center",
                },
            },
        ],
    },
    {
        id: "export",
        title: "Export & Sharing",
        description: "Download formatted Division, Faculty, Lab, Master, Analytics, PDF, and Bulk ZIP exports.",
        targetView: "studio",
        targetStep: 6,
        requiresTimetable: true,
        steps: [
            {
                element: '[data-tour="stage6-export-station"]',
                fallbackElement: '[data-tour="stage-step-6"]',
                popover: {
                    title: "Export Station",
                    description: "Download institutional Excel workbooks, Print/PDF views with college logos, or Bulk Distribution ZIP packs with optional HOD/Director signatures.",
                    side: "top",
                    align: "center",
                },
            },
        ],
    },
];

export const FULL_TOUR_ID = "full-app";
