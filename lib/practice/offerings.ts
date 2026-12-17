/**
 * The readings Gaia offers, in one place: the homepage, /readings and the booking form read from here.
 *
 *   bookable: true  → shown with a "Book" button and selectable on the booking form
 *   bookable: false → shown as "Coming soon", never selectable
 *
 * Prices are introductory and in pesos. There is no scarcity or countdown anywhere: change a price
 * here, rebuild, and every page follows.
 */
export type OfferingId = "chart" | "relationship" | "places";

export type Offering = {
  id: OfferingId;
  name: string;
  price: number;
  minutes: number;
  line: string;
  includes: string[];
  bookable: boolean;
};

export const OFFERINGS: Offering[] = [
  {
    id: "chart",
    name: "Personal Birth Chart Reading",
    price: 750,
    minutes: 30,
    line: "Thirty minutes devoted to you and your chart.",
    includes: [
      "Your chart at a glance",
      "Your elements and houses",
      "What flows, blends and causes friction",
      "Your questions, answered",
    ],
    bookable: true,
  },
  {
    id: "relationship",
    name: "Relationship Reading",
    price: 1500,
    minutes: 45,
    line: "Two charts side by side: how you talk, care and differ.",
    includes: [
      "Both birth charts",
      "Communication and relationship themes",
      "Guided questions for both of you",
      "Shared summary, only with both people's consent",
    ],
    bookable: true,
  },
  {
    id: "places",
    name: "Astrocartography Reading",
    price: 1500,
    minutes: 45,
    line: "Your chart drawn across the world map, city by city.",
    includes: [
      "Your planetary lines on the map",
      "The cities you choose, explored together",
      "What each line traditionally stands for",
    ],
    bookable: true,
  },
];

export const offeringById = (id: string | null | undefined): Offering | null =>
  OFFERINGS.find((o) => o.id === id) ?? null;

export const BOOKABLE = OFFERINGS.filter((o) => o.bookable);

/**
 * Extras: added to a reading for a little more time and depth. The core 30-minute reading covers the
 * chart at a glance, elements, houses, flow / blend / friction, and the client's questions; these are
 * what Ben goes into when a client asks for more.
 */
export type ExtraId = "year" | "deep" | "chinese" | "places";

export type Extra = { id: ExtraId; name: string; line: string; price: number };

export const EXTRA_PRICE = 500;

export const EXTRAS: Extra[] = [
  {
    id: "year",
    name: "Year ahead",
    line: "What the sky is doing in your chart today, this week, this month and this year.",
    price: EXTRA_PRICE,
  },
  {
    id: "deep",
    name: "Planet & house deep-dive",
    line: "Every planet and every house in your chart, explained one by one.",
    price: EXTRA_PRICE,
  },
  {
    id: "chinese",
    name: "Chinese zodiac",
    line: "Your animal and element, and how they sit beside your chart.",
    price: EXTRA_PRICE,
  },
  {
    id: "places",
    name: "Places on Earth",
    line: "Where on the map your chart is strongest, city by city.",
    price: EXTRA_PRICE,
  },
];

export const extraById = (id: string): Extra | null =>
  EXTRAS.find((e) => e.id === id) ?? null;
