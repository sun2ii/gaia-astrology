import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";

/** Which angle of the local sky the planet sits on along the line. */
export type AngleType = "MC" | "IC" | "ASC" | "DSC";

export const ANGLE_TYPES: AngleType[] = ["MC", "IC", "ASC", "DSC"];

/** A point on Earth: [longitude east, latitude north], degrees. GeoJSON order. */
export type LonLat = [number, number];

export type AstrocartographyLine = {
  body: SolarSystemBodyId;
  angle: AngleType;
  /**
   * The line as one or more polylines. A line is split wherever it crosses
   * the ±180° meridian, so each segment can be drawn without wrapping.
   */
  segments: LonLat[][];
};

/** The body's apparent geocentric equatorial position of date at the birth instant. */
export type BodyEquatorial = {
  body: SolarSystemBodyId;
  /** Right ascension, degrees [0, 360). */
  ra: number;
  /** Declination, degrees. */
  dec: number;
};
