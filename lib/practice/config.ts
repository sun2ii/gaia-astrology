/**
 * PUBLIC practice configuration: everything the public /readings pages show.
 *
 * The site is a static export, so these values are baked in at build time.
 * Change them here (or through the NEXT_PUBLIC_* variables below) and
 * redeploy. Private settings (GCash details, message templates, report
 * footer) live in the encrypted studio vault instead, never in this file.
 */

/** Next inlines NEXT_PUBLIC_* only when written literally, so each is read as process.env.NAME below. */
const pick = (v: string | undefined, fallback: string) =>
  v && v.trim() ? v.trim() : fallback;

export const PRACTICE = {
  brand: "Gaia",
  tagline: "An exploration of the cosmos and the self.",
  founder: "Ben Basuni",
  /** Public email for questions and for the manual booking fallback. Empty = not shown. */
  contactEmail: pick(
    process.env.NEXT_PUBLIC_CONTACT_EMAIL,
    "admin@binary1702.com",
  ),
  /**
   * Where the booking form POSTs (JSON). Any form relay that accepts JSON and
   * forwards it to your inbox works (e.g. a Formspree form URL). Empty = the
   * manual fallback: the visitor copies their request and emails it.
   */
  intakeEndpoint: process.env.NEXT_PUBLIC_INTAKE_ENDPOINT?.trim() ?? "",
  /** Optional access key some relays require in the body (e.g. Web3Forms). */
  intakeAccessKey: process.env.NEXT_PUBLIC_INTAKE_ACCESS_KEY?.trim() ?? "",
  /** Practice time zone, used to describe availability. */
  timeZone: pick(process.env.NEXT_PUBLIC_PRACTICE_TIMEZONE, "Asia/Manila"),
  timeZoneLabel: pick(
    process.env.NEXT_PUBLIC_PRACTICE_TIMEZONE_LABEL,
    "Philippine time (UTC+8)",
  ),
  /** Plain-language availability shown on the landing page and the booking form. */
  availability: pick(
    process.env.NEXT_PUBLIC_PRACTICE_AVAILABILITY,
    "Weekday evenings and weekend afternoons, Philippine time",
  ),
  /** How soon Ben replies to a request. */
  replyWithin: pick(process.env.NEXT_PUBLIC_PRACTICE_REPLY_WITHIN, "two days"),

  offering: {
    name: "Personal Birth Chart Reading",
    durationMinutes: Number(
      pick(process.env.NEXT_PUBLIC_PRACTICE_DURATION_MIN, "30"),
    ),
    price: Number(pick(process.env.NEXT_PUBLIC_PRACTICE_PRICE, "750")),
    currencySymbol: "₱",
    currencyCode: "PHP",
    priceNote: "Introductory price while the practice is new",
    includes: [
      "A private one-to-one video call",
      "Your chart, calculated from your exact birth time and place",
      "A written report to keep, with your Chinese zodiac",
    ],
    /**
     * The readings to come back for. Every reading is the same length and the same price,
     * so there is one number to remember. `interest` preselects the topic on the booking form.
     */
    returns: [
      {
        glyph: "☉",
        name: "Birthday reading",
        line: "Your year ahead, from the sky on your birthday",
        interest: "Year ahead (birthday)",
      },
      {
        glyph: "♀",
        name: "Compatibility",
        line: "Your chart and someone else's, side by side",
        interest: "Compatibility",
      },
      {
        glyph: "⊕",
        name: "Places",
        line: "Where on Earth your chart is strongest",
        interest: "Places to live or travel",
      },
      {
        glyph: "☽",
        name: "Check-in",
        line: "What the sky is doing in your chart right now",
        interest: "Check-in",
      },
    ],
  },

  /**
   * The monthly plan: Ben as your personal astrologer. The first members keep the founding
   * price for as long as they stay; after that, the full price applies to new members.
   */
  membership: {
    name: "Your personal astrologer",
    price: 10000,
    foundingPrice: 8500,
    foundingSlots: 5,
    per: "month",
    includes: [
      "A daily email: what today's sky means for your chart",
      "Your month ahead in writing, before it starts",
      "A 30-minute call with Ben every month",
      "Message Ben any time; he replies within two days",
      "Every add-on included: year ahead, deep-dive, Chinese zodiac, places",
    ],
  },

  /**
   * Referrals: a client's friend gets their first reading for this price through the client's link.
   * The link is /readings/book?ref=CODE; each client's code is shown in the studio.
   */
  referral: {
    firstReadingPrice: 500,
  },

  founding: {
    /** Real number of complimentary practice readings Ben is offering. Not a countdown. */
    slots: 5,
    name: "Founding-client practice reading",
    summary:
      "Ben is offering five complimentary practice readings while he develops his practice. In return he asks for honest feedback on the experience. Places are given by application, in the order they make sense to schedule, not first come first served.",
  },
} as const;

export function formatPrice(amount: number): string {
  return `${PRACTICE.offering.currencySymbol}${amount.toLocaleString("en-PH")}`;
}

/** Shown wherever interpretation appears in the practice. */
export const PRACTICE_DISCLAIMER =
  "Astrology is a symbolic language for reflection, not a science. A reading is not a prediction and not medical, psychological, financial or legal advice. The planetary positions are real astronomical calculations; their meanings are a cultural tradition, and the interpretation is a conversation.";
