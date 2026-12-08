/**
 * tourStore.js
 * Persists Product Tour onboarding state and module completion in localStorage.
 */

const TOUR_STORAGE_KEY = "atlas_product_tour_v1";

const DEFAULT_STATE = {
    dismissedWelcome: false,
    welcomeSeen: false,
    completedTours: [],
    lastSeenAt: null,
};

export function loadTourState() {
    if (typeof window === "undefined") return { ...DEFAULT_STATE };
    try {
        const raw = window.localStorage.getItem(TOUR_STORAGE_KEY);
        if (!raw) return { ...DEFAULT_STATE };
        const parsed = JSON.parse(raw);
        return {
            dismissedWelcome: Boolean(parsed?.dismissedWelcome),
            welcomeSeen: Boolean(parsed?.welcomeSeen),
            completedTours: Array.isArray(parsed?.completedTours) ? parsed.completedTours : [],
            lastSeenAt: parsed?.lastSeenAt || null,
        };
    } catch {
        return { ...DEFAULT_STATE };
    }
}

export function saveTourState(nextState) {
    if (typeof window === "undefined") return nextState;
    try {
        window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(nextState));
    } catch {
        // Ignore storage quota / privacy errors
    }
    return nextState;
}

export function markTourCompleted(tourId) {
    const current = loadTourState();
    const completed = current.completedTours.includes(tourId)
        ? current.completedTours
        : [...current.completedTours, tourId];
    return saveTourState({
        ...current,
        dismissedWelcome: true,
        completedTours: completed,
        lastSeenAt: Date.now(),
    });
}

export function dismissWelcomePrompt() {
    const current = loadTourState();
    return saveTourState({
        ...current,
        dismissedWelcome: true,
        welcomeSeen: true,
        lastSeenAt: Date.now(),
    });
}

export function resetAllTours() {
    return saveTourState({
        dismissedWelcome: false,
        welcomeSeen: false,
        completedTours: [],
        lastSeenAt: Date.now(),
    });
}
