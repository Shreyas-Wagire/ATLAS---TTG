/**
 * sfx.js
 * Audio helper & persisted preferences for /public/sfx sound effects:
 * - click-sfx.mp3
 * - sucess-sfx.mp3
 * - danger-sfx-2.mp3
 * - final-tt-generation-sfx.mp3
 */

const STORAGE_KEY = "atlas_sfx_settings";

export const DEFAULT_SOUND_SETTINGS = {
    muted: false,
    volume: 0.55,
    enabled: {
        click: true,
        success: true,
        danger: true,
        generation: true,
    },
};

const SOUND_FILES = {
    click: { src: "/sfx/click-sfx.mp3", scale: 0.75, label: "Button Click" },
    success: { src: "/sfx/sucess-sfx.mp3", scale: 1.0, label: "Success Toast" },
    danger: { src: "/sfx/danger-sfx-2.mp3", scale: 1.0, label: "Error / Delete Warning" },
    generation: { src: "/sfx/final-tt-generation-sfx.mp3", scale: 1.0, label: "Final TT Generation" },
};

const audioCache = new Map();

export function getSoundSettings() {
    if (typeof window === "undefined") return DEFAULT_SOUND_SETTINGS;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_SOUND_SETTINGS;
        const parsed = JSON.parse(raw);
        return {
            muted: Boolean(parsed?.muted),
            volume: typeof parsed?.volume === "number" ? Math.min(1, Math.max(0, parsed.volume)) : 0.55,
            enabled: {
                click: parsed?.enabled?.click !== false,
                success: parsed?.enabled?.success !== false,
                danger: parsed?.enabled?.danger !== false,
                generation: parsed?.enabled?.generation !== false,
            },
        };
    } catch {
        return DEFAULT_SOUND_SETTINGS;
    }
}

export function saveSoundSettings(nextSettings) {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {
        // Ignore storage quota errors
    }
}

export function playSoundByKey(key, forcePlay = false) {
    if (typeof window === "undefined" || typeof Audio === "undefined") return;
    const entry = SOUND_FILES[key];
    if (!entry) return;

    const settings = getSoundSettings();
    if (!forcePlay && (settings.muted || settings.enabled?.[key] === false)) {
        return;
    }

    const finalVolume = Math.min(1, Math.max(0, (settings.volume ?? 0.55) * entry.scale));
    if (finalVolume <= 0 && !forcePlay) return;

    try {
        let audio = audioCache.get(entry.src);
        if (!audio) {
            audio = new Audio(entry.src);
            audioCache.set(entry.src, audio);
        }
        audio.volume = forcePlay && finalVolume === 0 ? 0.5 : finalVolume;
        audio.currentTime = 0;
        const promise = audio.play();
        if (promise && typeof promise.catch === "function") {
            promise.catch(() => {
                // Ignore browser autoplay restrictions
            });
        }
    } catch {
        // Ignore audio errors
    }
}

export function playClickSound() {
    playSoundByKey("click");
}

export function playSuccessSound() {
    playSoundByKey("success");
}

export function playDangerSound() {
    playSoundByKey("danger");
}

export function playGenerationSound() {
    playSoundByKey("generation");
}
