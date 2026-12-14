import type { BirthRecord } from "./types";

/**
 * The chart shown publicly as the sample: Ben's own. His birth time was never recorded; he
 * knows only that his rising sign is Virgo. In Jakarta on 14 March 1991 Virgo was rising from
 * 16:40 to 18:26 local time (WIB, UTC+7), so the chart uses the middle of that window. The Moon
 * crossed from Aquarius into Pisces at 17:11, inside the window. The sample page says both.
 */
export const SAMPLE_NAME = "Ben";

export const SAMPLE_BIRTH: BirthRecord = {
  date: "1991-03-14",
  time: "17:33",
  timeKnown: true,
  timeZone: "Asia/Jakarta",
  latitude: "-6.2088",
  longitude: "106.8456",
  placeLabel: "Jakarta, Indonesia",
  verified: true,
};
