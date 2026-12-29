import type { Entry } from "../types";

const KEY = "reellog_entries";
const SETTINGS_KEY = "reellog_settings";

export function loadEntries(): Entry[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Entry[];
  } catch {
    return null;
  }
}

export function saveEntries(entries: Entry[]) {
  localStorage.setItem(KEY, JSON.stringify(entries));
}

export interface Settings {
  tmdbKey?: string;
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Settings;
  } catch {
    return {};
  }
}

export function saveSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}