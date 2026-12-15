/**
 * Chinese zodiac: the animal and element of the year someone was born in.
 *
 *   birth instant ──► its calendar date in China (UTC+8)
 *                 ──► before or after that year's Lunar New Year?
 *                 ──► the zodiac year ──► animal (12-year cycle) + element (10-year cycle)
 *
 * Lunar New Year is computed, not looked up: it starts the second lunar month after the one that
 * holds the December solstice (dates in China), and always lands between 21 January and 20 February.
 * Someone born within a day of it is flagged, because their animal flips at that line.
 */
import { SearchMoonPhase, Seasons } from "astronomy-engine";

export const ANIMALS = [
  "Rat",
  "Ox",
  "Tiger",
  "Rabbit",
  "Dragon",
  "Snake",
  "Horse",
  "Goat",
  "Monkey",
  "Rooster",
  "Dog",
  "Pig",
] as const;
export type Animal = (typeof ANIMALS)[number];
export type Element = "Wood" | "Fire" | "Earth" | "Metal" | "Water";
const ELEMENTS: Element[] = ["Wood", "Fire", "Earth", "Metal", "Water"];

export const ANIMAL_GLYPH: Record<Animal, string> = {
  Rat: "鼠",
  Ox: "牛",
  Tiger: "虎",
  Rabbit: "兔",
  Dragon: "龍",
  Snake: "蛇",
  Horse: "馬",
  Goat: "羊",
  Monkey: "猴",
  Rooster: "雞",
  Dog: "狗",
  Pig: "豬",
};

/** Plain-language traits: what the animal is known for, its gift, what to watch, a question to ask. */
export const ANIMAL_MEANING: Record<
  Animal,
  { known: string; gift: string; watch: string; ask: string }
> = {
  Rat: {
    known: "quick, resourceful and sharp with people",
    gift: "spotting opportunities first",
    watch: "restlessness and over-planning",
    ask: "Where do you see openings that other people miss?",
  },
  Ox: {
    known: "steady, patient and dependable",
    gift: "finishing what others start",
    watch: "stubbornness",
    ask: "What have you stuck with long after others gave up?",
  },
  Tiger: {
    known: "brave, intense and protective",
    gift: "courage when it counts",
    watch: "acting before thinking",
    ask: "When did you last take a risk you were proud of?",
  },
  Rabbit: {
    known: "gentle, tactful and refined",
    gift: "keeping the peace",
    watch: "avoiding hard conversations",
    ask: "What do you avoid saying to keep things calm?",
  },
  Dragon: {
    known: "bold, ambitious and magnetic",
    gift: "making big things happen",
    watch: "impatience with slower people",
    ask: "What would you build if you knew it would work?",
  },
  Snake: {
    known: "wise, private and intuitive",
    gift: "reading situations deeply",
    watch: "keeping too much to themselves",
    ask: "What do you know that you rarely say out loud?",
  },
  Horse: {
    known: "free, energetic and warm",
    gift: "getting people moving",
    watch: "starting more than they finish",
    ask: "Where do you feel most free?",
  },
  Goat: {
    known: "kind, creative and calm",
    gift: "making things beautiful",
    watch: "worrying and needing reassurance",
    ask: "What helps you feel secure enough to create?",
  },
  Monkey: {
    known: "clever, playful and inventive",
    gift: "solving problems in new ways",
    watch: "getting bored once it's solved",
    ask: "What problem are you itching to solve right now?",
  },
  Rooster: {
    known: "precise, honest and hardworking",
    gift: "high standards",
    watch: "being hard on themselves and others",
    ask: "Whose standards are you trying to meet?",
  },
  Dog: {
    known: "loyal, fair and protective",
    gift: "standing by people",
    watch: "anxiety about what could go wrong",
    ask: "Who do you protect, and who protects you?",
  },
  Pig: {
    known: "generous, sincere and easygoing",
    gift: "making people feel welcome",
    watch: "trusting too easily",
    ask: "What makes you feel truly at ease?",
  },
};

export const ELEMENT_MEANING: Record<Element, string> = {
  Wood: "growing, generous and idea-driven",
  Fire: "passionate, bold and expressive",
  Earth: "grounded, practical and reliable",
  Metal: "determined, disciplined and principled",
  Water: "intuitive, adaptable and perceptive",
};

/** Four groups of three that traditionally get along, and six opposite pairs that clash. */
const TRINES: Animal[][] = [
  ["Rat", "Dragon", "Monkey"],
  ["Ox", "Snake", "Rooster"],
  ["Tiger", "Horse", "Dog"],
  ["Rabbit", "Goat", "Pig"],
];

export function animalMatch(
  a: Animal,
  b: Animal,
): { tone: "easy" | "friction" | "neutral"; text: string } {
  if (a === b)
    return {
      tone: "neutral",
      text: `Both ${a}s: you understand each other's habits, including the difficult ones.`,
    };
  if (TRINES.some((g) => g.includes(a) && g.includes(b)))
    return {
      tone: "easy",
      text: `${a} and ${b} are in the same group of three, traditionally a natural fit.`,
    };
  const ia = ANIMALS.indexOf(a);
  const ib = ANIMALS.indexOf(b);
  if (Math.abs(ia - ib) === 6)
    return {
      tone: "friction",
      text: `${a} and ${b} sit opposite each other on the wheel: traditionally the pairing that needs the most patience.`,
    };
  return {
    tone: "neutral",
    text: `${a} and ${b} are neither a natural group nor opposites: it depends on the two people.`,
  };
}

/** "YYYY-MM-DD" of an instant as a calendar date in China (UTC+8, no daylight saving since 1991). */
function chinaDate(d: Date): string {
  return new Date(d.getTime() + 8 * 3600_000).toISOString().slice(0, 10);
}

const cache = new Map<number, string>();

/** Lunar New Year of a Gregorian year, as "YYYY-MM-DD" in China. */
export function lunarNewYear(year: number): string {
  const hit = cache.get(year);
  if (hit) return hit;
  // The month that contains the December solstice (by China date) is month 11; New Year starts month 1, two new moons later.
  const solstice = Seasons(year - 1).dec_solstice;
  const solsticeDay = chinaDate(solstice.date);
  const moons: string[] = [];
  let t = solstice.AddDays(-31);
  for (let i = 0; i < 5; i++) {
    const nm = SearchMoonPhase(0, t, 40);
    if (!nm) break;
    moons.push(chinaDate(nm.date));
    t = nm.AddDays(1);
  }
  let m11 = 0;
  moons.forEach((d, i) => {
    if (d <= solsticeDay) m11 = i;
  });
  // A leap month can sit between; New Year always falls 21 January – 20 February, so take the new moon in that window.
  const inRange = (s: string) => s >= `${year}-01-21` && s <= `${year}-02-20`;
  const pick =
    moons[m11 + 2] && inRange(moons[m11 + 2])
      ? moons[m11 + 2]
      : (moons.find(inRange) ?? moons[m11 + 2]);
  cache.set(year, pick);
  return pick;
}

export type ChineseSign = {
  animal: Animal;
  element: Element;
  polarity: "Yang" | "Yin";
  /** The zodiac year (may be the previous Gregorian year for a January or February birth). */
  year: number;
  newYear: string;
  /** Born within a day of Lunar New Year: the animal is a close call. */
  closeCall: boolean;
};

export function chineseSign(instant: Date): ChineseSign {
  const local = chinaDate(instant);
  const y = Number(local.slice(0, 4));
  const ny = lunarNewYear(y);
  const year = local >= ny ? y : y - 1;
  const days =
    Math.abs(
      new Date(`${local}T00:00:00Z`).getTime() -
        new Date(`${ny}T00:00:00Z`).getTime(),
    ) / 86_400_000;
  const k = (((year - 4) % 60) + 60) % 60;
  return {
    animal: ANIMALS[k % 12],
    element: ELEMENTS[Math.floor((k % 10) / 2)],
    polarity: k % 2 === 0 ? "Yang" : "Yin",
    year,
    newYear: lunarNewYear(year),
    closeCall: days <= 1,
  };
}
