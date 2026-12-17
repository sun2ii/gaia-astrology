"use client";

import { createContext, useContext } from "react";
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";

/**
 * Every sign, planet and house name can be a door to its own page.
 *
 *   <RefLink sign="Aries">♈ Aries</RefLink>   → /learn/signs/aries
 *   <RefLink planet="mars">Mars</RefLink>      → /learn/planets/mars
 *   <RefLink house={2}>House 2</RefLink>       → /learn/houses/2
 *
 * Inside the studio the page opens in a new tab (RefTarget "_blank"), so the studio stays open and
 * unlocked. On the public reference pages it opens in place.
 */
export const RefTarget = createContext<"_self" | "_blank">("_self");

export function refHref(r: {
  sign?: string;
  planet?: SolarSystemBodyId | "ascendant" | "midheaven";
  house?: number;
}): string {
  if (r.sign) return `/learn/signs/${r.sign.toLowerCase()}`;
  if (r.planet) return `/learn/planets/${r.planet}`;
  return `/learn/houses/${r.house}`;
}

export function refLabel(r: {
  sign?: string;
  planet?: string;
  house?: number;
}): string {
  if (r.sign) return `Open the ${r.sign} page`;
  if (r.planet)
    return `Open the ${r.planet[0].toUpperCase()}${r.planet.slice(1)} page`;
  return `Open the house ${r.house} page`;
}

export function RefLink({
  sign,
  planet,
  house,
  children,
  className,
  style,
  title,
}: {
  sign?: string;
  planet?: SolarSystemBodyId | "ascendant" | "midheaven";
  house?: number;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Hover text; defaults to "Open the page about …". */
  title?: string;
}) {
  const target = useContext(RefTarget);
  const r = { sign, planet, house };
  return (
    <a
      href={refHref(r)}
      target={target}
      rel={target === "_blank" ? "noreferrer" : undefined}
      className={`ref${className ? ` ${className}` : ""}`}
      title={title ?? refLabel(r)}
      style={style}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </a>
  );
}

export function useRefTarget() {
  return useContext(RefTarget);
}
