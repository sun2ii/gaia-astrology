/**
 * Profile store.
 *
 *   load:   v2 key present?  ── yes ──► parse + sanitise
 *                │ no
 *                ▼
 *           v1 key present?  ── yes ──► wrap the single form as profile "Me"
 *                │ no
 *                ▼
 *           empty store
 *
 * State transitions (add / update / delete / setActive) are pure: they take a
 * store and return a new one. Persisting is a separate, explicit step, so the
 * UI decides when an edit becomes durable (on "Save", not on every keystroke).
 *
 * The v1 key is read but never deleted: migration is non-destructive.
 */
import type { BirthForm, BirthProfile, BirthProfilesV2 } from "./types";

export const PROFILES_KEY = "gaia.birth.profiles.v2";
export const LEGACY_KEY = "gaia.birth.v1";

/** The slice of Storage this module needs; tests pass an in-memory stand-in. */
export type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

export function emptyProfiles(): BirthProfilesV2 {
  return { version: 2, profiles: [], activeId: null };
}

function browserStore(): KeyValueStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isForm(x: unknown): x is BirthForm {
  if (!x || typeof x !== "object") return false;
  const f = x as Record<string, unknown>;
  return (
    typeof f.date === "string" &&
    typeof f.time === "string" &&
    typeof f.timeKnown === "boolean" &&
    typeof f.timeZone === "string" &&
    typeof f.latitude === "string" &&
    typeof f.longitude === "string"
  );
}

function sanitiseForm(f: BirthForm): BirthForm {
  return { ...f, placeLabel: typeof f.placeLabel === "string" ? f.placeLabel : "" };
}

/** Keeps only well-formed profiles and repairs a dangling activeId. */
function sanitise(raw: unknown): BirthProfilesV2 | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.version !== 2 || !Array.isArray(r.profiles)) return null;
  const profiles: BirthProfile[] = [];
  for (const p of r.profiles as unknown[]) {
    if (!p || typeof p !== "object") continue;
    const q = p as Record<string, unknown>;
    if (typeof q.id !== "string" || !isForm(q.form)) continue;
    profiles.push({
      id: q.id,
      label: typeof q.label === "string" && q.label.trim() ? q.label : "Unnamed",
      form: sanitiseForm(q.form),
      createdAt: typeof q.createdAt === "number" ? q.createdAt : 0,
    });
  }
  const activeId = profiles.some((p) => p.id === r.activeId) ? (r.activeId as string) : (profiles[0]?.id ?? null);
  return { version: 2, profiles, activeId };
}

export function loadProfiles(store: KeyValueStore | null = browserStore()): BirthProfilesV2 {
  if (!store) return emptyProfiles();
  try {
    const v2 = store.getItem(PROFILES_KEY);
    if (v2) {
      const parsed = sanitise(JSON.parse(v2));
      if (parsed) return parsed;
    }
    const v1 = store.getItem(LEGACY_KEY);
    if (v1) {
      const form = JSON.parse(v1);
      if (isForm(form)) {
        const migrated = addProfile(emptyProfiles(), "Me", sanitiseForm(form)).state;
        saveProfiles(migrated, store);
        return migrated;
      }
    }
  } catch {
    /* corrupt JSON: start clean rather than crash */
  }
  return emptyProfiles();
}

export function saveProfiles(state: BirthProfilesV2, store: KeyValueStore | null = browserStore()): void {
  if (!store) return;
  try {
    store.setItem(PROFILES_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: the session still works */
  }
}

/** Adds a profile. It becomes active only if nothing was active. */
export function addProfile(
  state: BirthProfilesV2,
  label: string,
  form: BirthForm,
  now: number = Date.now(),
): { state: BirthProfilesV2; profile: BirthProfile } {
  const profile: BirthProfile = { id: newId(), label: label.trim() || "Unnamed", form, createdAt: now };
  return {
    profile,
    state: { ...state, profiles: [...state.profiles, profile], activeId: state.activeId ?? profile.id },
  };
}

export function updateProfile(state: BirthProfilesV2, id: string, patch: Partial<Pick<BirthProfile, "label" | "form">>): BirthProfilesV2 {
  return { ...state, profiles: state.profiles.map((p) => (p.id === id ? { ...p, ...patch } : p)) };
}

/** Removes a profile. If it was active, the first remaining one becomes active. */
export function deleteProfile(state: BirthProfilesV2, id: string): BirthProfilesV2 {
  const profiles = state.profiles.filter((p) => p.id !== id);
  const activeId = state.activeId === id ? (profiles[0]?.id ?? null) : state.activeId;
  return { ...state, profiles, activeId };
}

export function setActiveProfile(state: BirthProfilesV2, id: string): BirthProfilesV2 {
  return state.profiles.some((p) => p.id === id) ? { ...state, activeId: id } : state;
}

export function activeProfile(state: BirthProfilesV2): BirthProfile | null {
  return state.profiles.find((p) => p.id === state.activeId) ?? null;
}
