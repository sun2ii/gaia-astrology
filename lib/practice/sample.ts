import type { BirthRecord } from "./types";

/**
 * The chart shown publicly as the sample: Ben's own. Born 14 March 1991, 9:00 am, Jakarta
 * (WIB, UTC+7): Pisces Sun, Aquarius Moon, Taurus rising.
 */
export const SAMPLE_NAME = "Ben";

export const SAMPLE_BIRTH: BirthRecord = {
  date: "1991-03-14",
  time: "09:00",
  timeKnown: true,
  timeZone: "Asia/Jakarta",
  latitude: "-6.2088",
  longitude: "106.8456",
  placeLabel: "Jakarta, Indonesia",
  verified: true,
};
