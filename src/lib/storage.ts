import { AppState, initialState } from "./domain";

export const STORAGE_KEY = "to-done-state-v1";

function isPersistedState(value: unknown): value is AppState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<AppState>;
  return (
    Array.isArray(candidate.receipts) &&
    Array.isArray(candidate.roadmap) &&
    typeof candidate.profile === "object" &&
    candidate.profile !== null &&
    typeof candidate.profile.timeZone === "string" &&
    typeof candidate.session === "object" &&
    candidate.session !== null &&
    typeof candidate.selectedArchiveDate === "string" &&
    typeof candidate.selectedRoadmapYear === "number"
  );
}

// Version-gated migrations land here as the schema evolves. Discarding a
// user's records is the last resort, never the default path.
function migrate(parsed: unknown): AppState | null {
  if (typeof parsed !== "object" || parsed === null) return null;
  const version = (parsed as { version?: unknown }).version;
  if (version === 1) {
    return isPersistedState(parsed) ? parsed : null;
  }
  return null;
}

export function loadState(): AppState {
  if (typeof window === "undefined") return initialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    return migrate(JSON.parse(raw)) ?? initialState();
  } catch {
    return initialState();
  }
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") return;
  const write = (value: AppState) => window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  try {
    write(state);
  } catch {
    // Quota exceeded — usually the profile photo. Retry once without it so
    // task records are never silently lost.
    try {
      write({ ...state, profile: { ...state.profile, photoDataUrl: undefined } });
    } catch {
      // Storage unavailable (private mode / disabled): keep running in memory.
    }
  }
}
