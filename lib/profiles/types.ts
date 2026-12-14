/**
 * Birth profiles: the people whose charts the app knows about.
 *
 *   BirthForm     what the user typed (strings, as entered)
 *   BirthProfile  one person: a label + their form
 *   BirthProfilesV2  the whole store, persisted under one localStorage key
 *
 * Everything stays in the browser. Nothing here is ever sent anywhere.
 */

/** What the birth form holds, exactly as entered. */
export type BirthForm = {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  timeKnown: boolean;
  timeZone: string;
  latitude: string;
  longitude: string;
  placeLabel: string;
};

export type BirthProfile = {
  id: string;
  /** "Me", "Partner", a name… */
  label: string;
  form: BirthForm;
  createdAt: number;
};

export type BirthProfilesV2 = {
  version: 2;
  profiles: BirthProfile[];
  /** The profile shown in the birth chart panel. Null only when there are no profiles. */
  activeId: string | null;
};
