import { AppState, initialState } from "./domain";

const STORAGE_KEY = "to-done-state-v1";

export function loadState(): AppState {
  if (typeof window === "undefined") return initialState();
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return initialState();
  try {
    const parsed = JSON.parse(raw) as AppState;
    if (parsed.version !== 1) return initialState();
    return parsed;
  } catch {
    return initialState();
  }
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
