/**
 * LEARN · ATLAS — the /learn reference, as plain data.
 * Built at build time from the existing reference tables (planets, signs, houses, aspects,
 * elements, Chinese zodiac, concepts). One tab per kind of thing, one item in focus at a time.
 */
import { ASPECT_MEANING, HOUSE_MEANING } from "@/lib/astrology/interpretations";
import { MAJOR_ASPECTS } from "@/lib/astrology/aspects";
import { CONCEPTS } from "@/lib/learn/concepts";
import { placementSlug } from "@/lib/learn/compose";
import { PLANETS, PLANET_ORDER } from "@/lib/learn/planets";
import { ELEMENT_NOTE, MODE_NOTE, SIGNS, SIGN_ORDER } from "@/lib/learn/signs";
import {
  ANIMALS,
  ANIMAL_GLYPH,
  ANIMAL_MEANING,
  ELEMENT_MEANING,
  animalMatch,
} from "@/lib/practice/chineseZodiac";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { HOUSE_SHORT } from "@/lib/practice/sampleStory";
import { ASPECT_TEACHING, HOUSE_TEACHING } from "@/lib/practice/teaching";

export type AtlasLink = { href: string; label: string; glyph?: string };
export type AtlasItem = {
  id: string;
  name: string;
  /** A symbol, or "house:N" to draw the house icon. */
  glyph: string;
  /** CSS colour for the glyph. */
  color?: string;
  /** Small line under the name in the list. */
  sub: string;
  /** The one-line answer: what this is. */
  lead: string;
  facts?: Array<[string, string]>;
  chips?: string[];
  blocks: Array<{ h: string; body: string }>;
  questions?: string[];
  /** Links shown as glyph chips (to other items in the atlas, or full pages). */
  links?: { title: string; items: AtlasLink[] };
  more?: AtlasLink;
  /** Aspects only: the angle to draw. */
  angle?: number;
};
export type AtlasTab = {
  id: string;
  label: string;
  glyph: string;
  question: string;
  intro: string;
  items: AtlasItem[];
};

const first = (s: string) => s.split(/(?<=\.)\s/)[0];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const SCOPE: Record<string, string> = {
  personal: "Personal: moves fast, so it is very individual",
  social: "Social: moves slowly, shared by people born the same year or two",
  generational:
    "Generational: stays in a sign for years, shared by a whole generation",
};

const ELEMENT_COLOR: Record<string, string> = {
  Fire: "#ff8a6a",
  Earth: "#a6d68a",
  Air: "#f4f1ea",
  Water: "#79b8ff",
};

const ASPECT_FAMILY: Record<string, { word: string; color: string }> = {
  conjunction: { word: "fused", color: "#e9cb8e" },
  sextile: { word: "flow", color: "#7fb3ff" },
  trine: { word: "flow", color: "#7fb3ff" },
  square: { word: "pull", color: "#ff8a7a" },
  opposition: { word: "pull", color: "#ff8a7a" },
};

function planets(): AtlasTab {
  return {
    id: "planets",
    label: "Planets",
    glyph: "☉",
    question: "What part of you?",
    intro:
      "Each planet is one part of a person: the self, the feelings, the mind, love, drive.",
    items: PLANET_ORDER.map((id) => {
      const p = PLANETS[id];
      return {
        id,
        name: p.name,
        glyph: p.symbol,
        color: `var(--p-${id})`,
        sub: p.keywords.slice(0, 3).join(" · "),
        lead: first(p.represents),
        facts: [
          ["Moves", p.cycle],
          ["Reach", SCOPE[p.scope]],
        ],
        chips: p.keywords,
        blocks: [
          { h: "In a birth chart", body: p.inBirthChart },
          { h: "In today's sky", body: p.inTransit },
          { h: "Retrograde", body: p.retrograde },
        ],
        links: {
          title: `${p.name} in each sign`,
          items: SIGN_ORDER.map((s) => ({
            href: `/learn/placements/${placementSlug(id, s)}`,
            label: s,
            glyph: SIGN_GLYPH[s],
          })),
        },
        more: {
          href: `/learn/planets/${id}`,
          label: `The full ${p.name} page`,
        },
      };
    }),
  };
}

function signs(): AtlasTab {
  return {
    id: "signs",
    label: "Signs",
    glyph: "♈︎",
    question: "In what style?",
    intro:
      "Each sign is a style. A planet in a sign is that part of you, done in that style.",
    items: SIGN_ORDER.map((s) => {
      const e = SIGNS[s];
      return {
        id: s.toLowerCase(),
        name: s,
        glyph: SIGN_GLYPH[s],
        color: ELEMENT_COLOR[e.element],
        sub: `${e.element} · ${e.dates.replace("about ", "")}`,
        lead: first(e.essence),
        facts: [
          ["Image", cap(e.image)],
          ["Dates", cap(e.dates)],
          ["Element", e.element],
          ["Mode", e.mode],
          ["Ruler", e.ruler],
          ["Opposite", e.opposite],
        ],
        chips: e.keywords,
        blocks: [
          { h: "At its best", body: e.strengths },
          { h: "Watch for", body: e.challenges },
          { h: "As your Sun", body: e.asSun },
          { h: "As your Moon", body: e.asMoon },
          { h: "As your rising sign", body: e.asRising },
          { h: "In love", body: e.inLove },
          { h: "At work", body: e.atWork },
        ],
        links: {
          title: `Each planet in ${s}`,
          items: PLANET_ORDER.map((p) => ({
            href: `/learn/placements/${placementSlug(p, s)}`,
            label: PLANETS[p].name,
            glyph: PLANETS[p].symbol,
          })),
        },
        more: {
          href: `/learn/signs/${s.toLowerCase()}`,
          label: `The full ${s} page`,
        },
      };
    }),
  };
}

function houses(): AtlasTab {
  return {
    id: "houses",
    label: "Houses",
    glyph: "house:4",
    question: "Where in life?",
    intro:
      "The chart is cut into twelve houses, one for each area of life. They need the birth time.",
    items: Array.from({ length: 12 }, (_, i) => {
      const n = i + 1;
      const t = HOUSE_TEACHING[n];
      return {
        id: String(n),
        name: HOUSE_SHORT[n],
        glyph: `house:${n}`,
        sub: `House ${n} · ${HOUSE_MEANING[n].theme}`,
        lead: `${cap(HOUSE_MEANING[n].theme)}: ${HOUSE_MEANING[n].explain}.`,
        facts: [
          ["Number", `House ${n}`],
          ["Natural sign", SIGN_ORDER[i]],
          [
            "Opposite",
            `${HOUSE_SHORT[((n + 5) % 12) + 1]} (house ${((n + 5) % 12) + 1})`,
          ],
        ],
        blocks: [{ h: "Why it means this", body: t.derivation }],
        questions: t.questions,
        more: {
          href: `/learn/houses/${n}`,
          label: `Open house ${n} as a page`,
        },
      };
    }),
  };
}

function aspects(): AtlasTab {
  return {
    id: "aspects",
    label: "Aspects",
    glyph: "△",
    question: "How do two parts get along?",
    intro:
      "An aspect is an angle between two planets. Some angles flow, some pull, one fuses.",
    items: MAJOR_ASPECTS.map((a) => {
      const m = ASPECT_MEANING[a.name];
      const t = ASPECT_TEACHING[a.name];
      const f = ASPECT_FAMILY[a.name];
      return {
        id: a.name,
        name: cap(a.name),
        glyph: a.symbol,
        color: f.color,
        sub: `${a.angle}° · ${f.word}`,
        lead: `${cap(m.tone)}: ${m.explain}.`,
        facts: [
          ["Angle", `${a.angle}° apart`],
          ["Allowed gap", `within ${a.orb}°`],
          ["On the chart", `a ${f.word} line`],
        ],
        blocks: [
          { h: "Why it means this", body: t.derivation },
          { h: "How to say it to someone", body: t.clientLanguage },
        ],
        angle: a.angle,
        more: { href: "/learn/concepts/aspects", label: "How aspects work" },
      };
    }),
  };
}

function elements(): AtlasTab {
  const els = (["Fire", "Earth", "Air", "Water"] as const).map((el) => {
    const members = SIGN_ORDER.filter((s) => SIGNS[s].element === el);
    return {
      id: el.toLowerCase(),
      name: el,
      glyph: `el:${el.toLowerCase()}`,
      color: ELEMENT_COLOR[el],
      sub: members.join(" · "),
      lead: ELEMENT_NOTE[el].replace(/^[^)]*\)\s*/, ""),
      blocks: [],
      links: {
        title: `The ${el.toLowerCase()} signs`,
        items: members.map((s) => ({
          href: `#signs/${s.toLowerCase()}`,
          label: s,
          glyph: SIGN_GLYPH[s],
        })),
      },
    } satisfies AtlasItem;
  });
  const modes = (["Cardinal", "Fixed", "Mutable"] as const).map((md) => {
    const members = SIGN_ORDER.filter((s) => SIGNS[s].mode === md);
    return {
      id: md.toLowerCase(),
      name: md,
      glyph: { Cardinal: "▲", Fixed: "■", Mutable: "◆" }[md],
      sub: `Mode · ${members.join(" · ")}`,
      lead: MODE_NOTE[md].replace(/^[^)]*\)\s*/, "").replace(/^[—-]\s*/, ""),
      blocks: [],
      links: {
        title: `The ${md.toLowerCase()} signs`,
        items: members.map((s) => ({
          href: `#signs/${s.toLowerCase()}`,
          label: s,
          glyph: SIGN_GLYPH[s],
        })),
      },
    } satisfies AtlasItem;
  });
  return {
    id: "elements",
    label: "Elements",
    glyph: "el:water",
    question: "What drives each sign?",
    intro:
      "Every sign is one element (what it runs on) and one mode (how it moves).",
    items: [...els, ...modes],
  };
}

function chinese(): AtlasTab {
  return {
    id: "chinese",
    label: "Chinese zodiac",
    glyph: "龍",
    question: "Which year-animal?",
    intro:
      "Your animal comes from your birth year, counted from Lunar New Year, not 1 January.",
    items: ANIMALS.map((a) => {
      const m = ANIMAL_MEANING[a];
      const easy = ANIMALS.filter(
        (b) => b !== a && animalMatch(a, b).tone === "easy",
      );
      const hard = ANIMALS.filter((b) => animalMatch(a, b).tone === "friction");
      return {
        id: a.toLowerCase(),
        name: a,
        glyph: ANIMAL_GLYPH[a],
        sub: m.known.split(",")[0],
        lead: `${cap(m.known)}.`,
        facts: [
          ["Gift", cap(m.gift)],
          ["Watch for", cap(m.watch)],
          ["Gets along with", easy.join(", ")],
          ["Clashes with", hard.join(", ")],
        ],
        blocks: [
          {
            h: "The five elements",
            body: `Each year also has an element, so the same animal comes back in a new form every 12 years: ${Object.entries(
              ELEMENT_MEANING,
            )
              .map(([k, v]) => `${k} (${v})`)
              .join(", ")}.`,
          },
        ],
        questions: [m.ask],
      };
    }),
  };
}

function words(): AtlasTab {
  return {
    id: "words",
    label: "Words",
    glyph: "✦",
    question: "What does this word mean?",
    intro: "The vocabulary, one word at a time.",
    items: CONCEPTS.map((c) => ({
      id: c.slug,
      name: c.title,
      glyph: "✦",
      sub: c.summary,
      lead: c.summary,
      blocks: c.sections.map((s) => ({ h: s.heading, body: s.body })),
      more: { href: `/learn/concepts/${c.slug}`, label: "Open as a page" },
    })),
  };
}

export function buildAtlas(): AtlasTab[] {
  return [
    planets(),
    signs(),
    houses(),
    aspects(),
    elements(),
    chinese(),
    words(),
  ];
}
