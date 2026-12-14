import { describe, expect, it } from "vitest";
import {
  LEGACY_KEY,
  PROFILES_KEY,
  activeProfile,
  addProfile,
  deleteProfile,
  emptyProfiles,
  loadProfiles,
  saveProfiles,
  setActiveProfile,
  updateProfile,
  type KeyValueStore,
} from "@/lib/profiles/storage";
import type { BirthForm } from "@/lib/profiles/types";

function memoryStore(init: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...init };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

const FORM: BirthForm = {
  date: "1990-03-05",
  time: "09:30",
  timeKnown: true,
  timeZone: "America/Los_Angeles",
  latitude: "38.58",
  longitude: "-121.49",
  placeLabel: "Sacramento, CA",
};

describe("profile migration v1 → v2", () => {
  it("wraps the single v1 form as profile 'Me', active, and persists v2", () => {
    const store = memoryStore({ [LEGACY_KEY]: JSON.stringify(FORM) });
    const state = loadProfiles(store);
    expect(state.version).toBe(2);
    expect(state.profiles).toHaveLength(1);
    expect(state.profiles[0].label).toBe("Me");
    expect(state.profiles[0].form).toEqual(FORM);
    expect(state.activeId).toBe(state.profiles[0].id);
    expect(JSON.parse(store.data[PROFILES_KEY])).toEqual(state);
    // Non-destructive: the v1 key is left alone.
    expect(store.data[LEGACY_KEY]).toBe(JSON.stringify(FORM));
  });

  it("prefers v2 over v1 once v2 exists (no re-migration)", () => {
    const store = memoryStore({ [LEGACY_KEY]: JSON.stringify(FORM) });
    const first = loadProfiles(store);
    const renamed = updateProfile(first, first.profiles[0].id, { label: "Ben" });
    saveProfiles(renamed, store);
    expect(loadProfiles(store).profiles[0].label).toBe("Ben");
  });

  it("v1 without placeLabel (older saves) still migrates", () => {
    const { placeLabel: _omit, ...old } = FORM;
    void _omit;
    const state = loadProfiles(memoryStore({ [LEGACY_KEY]: JSON.stringify(old) }));
    expect(state.profiles[0].form.placeLabel).toBe("");
  });

  it("corrupt data yields an empty store, not a crash", () => {
    expect(loadProfiles(memoryStore({ [PROFILES_KEY]: "{not json" }))).toEqual(emptyProfiles());
    expect(loadProfiles(memoryStore({ [LEGACY_KEY]: JSON.stringify({ date: 5 }) }))).toEqual(emptyProfiles());
    expect(loadProfiles(memoryStore())).toEqual(emptyProfiles());
    expect(loadProfiles(null)).toEqual(emptyProfiles());
  });

  it("repairs a dangling activeId", () => {
    const { state } = addProfile(emptyProfiles(), "Me", FORM);
    const store = memoryStore({ [PROFILES_KEY]: JSON.stringify({ ...state, activeId: "gone" }) });
    const loaded = loadProfiles(store);
    expect(loaded.activeId).toBe(state.profiles[0].id);
  });
});

describe("profile transitions", () => {
  it("add keeps the first as active; delete falls back to the next", () => {
    let s = emptyProfiles();
    const me = addProfile(s, "Me", FORM);
    s = me.state;
    const partner = addProfile(s, "Partner", { ...FORM, date: "1992-01-01" });
    s = partner.state;
    expect(activeProfile(s)?.label).toBe("Me");
    s = setActiveProfile(s, partner.profile.id);
    expect(activeProfile(s)?.label).toBe("Partner");
    s = deleteProfile(s, partner.profile.id);
    expect(activeProfile(s)?.label).toBe("Me");
    s = deleteProfile(s, me.profile.id);
    expect(s.activeId).toBeNull();
    expect(setActiveProfile(s, "nope")).toBe(s);
  });

  it("blank labels become 'Unnamed'", () => {
    expect(addProfile(emptyProfiles(), "   ", FORM).profile.label).toBe("Unnamed");
  });
});
