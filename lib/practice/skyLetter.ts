/**
 * THE SKY THIS MONTH — one letter for everyone on the list, and the posts that bring new people in.
 *
 * Both come from the same calendar (findUpcomingEvents with no chart): New and Full Moons, the Sun
 * changing sign, planets turning backwards or forwards, and planets changing sign. Each event gets
 * one plain sentence for the letter and one ready-made post (a hook line and a caption).
 */
import { findUpcomingEvents, type SkyEvent } from "@/lib/astrology/events";
import { SIGN_MEANING } from "@/lib/astrology/interpretations";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import type { ZodiacSign } from "@/lib/astrology/types";
import { PRACTICE, formatPrice } from "./config";
import { SIGN_GLYPH } from "./glyphs";
import { PART } from "./sampleStory";

const DAY = 86_400_000;

export type SkyItem = {
  at: Date;
  glyph: string;
  title: string;
  meaning: string;
  hook: string;
  caption: string;
  tags: string;
};

const kw = (s: ZodiacSign, n = 2) =>
  SIGN_MEANING[s].keywords.split(", ").slice(0, n).join(" and ");
const tag = (s: string) => `#${s.toLowerCase().replace(/[^a-z]/g, "")}`;
const short = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "long", day: "numeric" });

function describe(e: SkyEvent): SkyItem | null {
  const when = short(e.date);
  const base = "#astrology #gaia #birthchart #astrologyph";
  if (e.kind === "lunation") {
    const s = e.sign;
    return e.phase === "new"
      ? {
          at: e.date,
          glyph: "●",
          title: `New Moon in ${s}`,
          meaning: `A fresh start. Set one small intention, in the ${s} style: ${kw(s)}.`,
          hook: `New Moon in ${s} ${SIGN_GLYPH[s]} on ${when}. What are you starting?`,
          caption: `New Moons are the start of the Moon's monthly cycle, a good moment to begin something. This one is in ${s}: ${kw(s)}. One small intention is enough. Want to know where it lands in your own chart? Link in bio.`,
          tags: `${base} #newmoon ${tag(s)}`,
        }
      : {
          at: e.date,
          glyph: "○",
          title: `Full Moon in ${s}`,
          meaning: `Things come to a head, and can be let go. Feelings run high around ${s} themes: ${kw(s)}.`,
          hook: `Full Moon in ${s} ${SIGN_GLYPH[s]} on ${when}. Feeling it already?`,
          caption: `A Full Moon is the peak of the Moon's cycle: what started two weeks ago comes to a head. In ${s}, it lights up ${kw(s)}. Notice what you're ready to let go of. Your birth chart shows where it hits you most. Link in bio.`,
          tags: `${base} #fullmoon ${tag(s)}`,
        };
  }
  if (e.kind === "ingress" && e.body === "sun") {
    const s = e.sign;
    return {
      at: e.date,
      glyph: SIGN_GLYPH[s],
      title: `${s} season begins`,
      meaning: `For about a month the whole world leans ${kw(s)}. Happy birthday to every ${s}.`,
      hook: `${s} season starts ${when} ${SIGN_GLYPH[s]}. Tag a ${s}.`,
      caption: `The Sun moves into ${s} on ${when}. For the next month, the mood leans ${kw(s, 3)}. ${s} people: this is your month. Want your full chart, not just your Sun sign? Link in bio.`,
      tags: `${base} ${tag(s)} ${tag(s)}season`,
    };
  }
  if (e.kind === "station") {
    const b = e.body;
    if (!["mercury", "venus", "mars", "jupiter", "saturn"].includes(b))
      return null;
    const name = BODY_INFO[b].name;
    const part = PART[b].noun;
    return e.toRetrograde
      ? {
          at: e.date,
          glyph: BODY_INFO[b].symbol,
          title: `${name} turns backwards (retrograde)`,
          meaning: `From here ${name} seems to move backwards for a while. A time to review your ${part}, not to rush it.`,
          hook:
            b === "mercury"
              ? `Mercury retrograde starts ${when}. Double-check everything.`
              : `${name} turns retrograde on ${when}.`,
          caption:
            b === "mercury"
              ? `From ${when}, Mercury appears to move backwards across the sky. Traditionally: messages go astray, plans need redoing, old contacts come back. Re-read, re-check, and don't sign in a hurry. Where it lands in your chart says which part of life to watch. Link in bio.`
              : `From ${when}, ${name} appears to move backwards. ${name} is your ${part}, so this is a time to look back at it rather than push forward. Link in bio for what it means in your chart.`,
          tags: `${base} #retrograde ${tag(name)}retrograde`,
        }
      : {
          at: e.date,
          glyph: BODY_INFO[b].symbol,
          title: `${name} turns forward again`,
          meaning: `${name} picks up speed again: your ${part} can move forward.`,
          hook: `${name} goes direct on ${when}. Green light.`,
          caption: `${name} stops moving backwards on ${when}. What stalled can start moving again. Link in bio to see what it means in your chart.`,
          tags: `${base} ${tag(name)}direct`,
        };
  }
  if (
    e.kind === "ingress" &&
    ["mercury", "venus", "mars", "jupiter", "saturn"].includes(e.body)
  ) {
    const name = BODY_INFO[e.body].name;
    const s = e.sign;
    return {
      at: e.date,
      glyph: BODY_INFO[e.body].symbol,
      title: `${name} enters ${s}`,
      meaning: `Your ${PART[e.body].noun} takes on ${/^[AEIOU]/.test(s) ? "an" : "a"} ${s} style: ${kw(s)}.`,
      hook: `${name} moves into ${s} ${SIGN_GLYPH[s]} on ${when}.`,
      caption: `${name} is your ${PART[e.body].noun}. From ${when} it moves through ${s}, so it gets more ${kw(s, 3)}. Link in bio to see which part of your life it's crossing.`,
      tags: `${base} ${tag(name)} ${tag(s)}`,
    };
  }
  return null;
}

/** Everything in the sky worth a sentence (and a post) between two dates. */
export function skyItems(from: Date, days: number): SkyItem[] {
  return findUpcomingEvents(from, days, null)
    .map(describe)
    .filter((x): x is SkyItem => x !== null)
    .sort((a, b) => a.at.getTime() - b.at.getTime());
}

export type SkyLetter = {
  label: string;
  subject: string;
  items: SkyItem[];
  text: string;
};

/** The monthly letter for the whole list. */
export function skyLetter(monthStart: Date): SkyLetter {
  const start = new Date(monthStart.getFullYear(), monthStart.getMonth(), 1);
  const end = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
  const items = skyItems(
    start,
    Math.round((end.getTime() - start.getTime()) / DAY),
  );
  const label = start.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const text = [
    "Hi,",
    "",
    `Here is the sky for ${label}, in plain words.`,
    "",
    ...items.map((i) => `${short(i.at)} · ${i.title}\n${i.meaning}`),
    "",
    "This is the sky for everyone. What it means for you depends on your own chart: where each of these lands.",
    `A reading with me is 30 minutes and ${formatPrice(PRACTICE.offering.price)}. Just reply to this email.`,
    "",
    "Warmly,",
    "Ben",
    "",
    "(Reply STOP and I'll take you off the list.)",
  ].join("\n");
  return { label, subject: `The sky this month: ${label}`, items, text };
}
