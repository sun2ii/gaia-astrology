"use client";

import { useMemo, useState } from "react";
import { BODY_COLORS } from "@/lib/astrocartography/map";
import { LINE_INFLUENCE_KM, lineSentence, lineTitle } from "@/lib/astrocartography/interpret";
import { nearestLines, searchCities, type City } from "@/lib/astrocartography/cities";
import type { AstrocartographyLine } from "@/lib/astrocartography/types";
import { lineKey } from "@/components/AstrocartographyMap";

type Props = {
  lines: AstrocartographyLine[];
  city: City | null;
  onCity: (c: City | null) => void;
  onSelectLine: (key: string) => void;
};

const fmtKm = (km: number) => `${Math.round(km).toLocaleString()} km`;

/** Search a city, then list the lines that pass near it. */
export function AstrocartographyCitySearch({ lines, city, onCity, onSelectLine }: Props) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchCities(query), [query]);
  const near = useMemo(() => (city ? nearestLines([city.lon, city.lat], lines, LINE_INFLUENCE_KM) : []), [city, lines]);

  return (
    <div className="acg-city">
      <div className="controls">
        <label>
          <span>Look up a city</span>
          <input
            type="search"
            value={query}
            placeholder="Lisbon, Tokyo, Austin…"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) {
                onCity(results[0]);
                setQuery("");
              }
            }}
          />
        </label>
      </div>
      {results.length > 0 ? (
        <ul className="member-list compact acg-results">
          {results.map((c) => (
            <li key={`${c.name}-${c.country}`}>
              <button
                type="button"
                className="member-row"
                onClick={() => {
                  onCity(c);
                  setQuery("");
                }}
              >
                <span>
                  {c.name} <small>{c.country}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : query.trim() ? (
        <p className="muted">No match in the city list. Try a nearby larger city.</p>
      ) : null}

      {city ? (
        <div className="acg-near">
          <p className="detail-designation">
            Near <strong>{city.name}</strong>, {city.country} ·{" "}
            <button type="button" className="link-button" onClick={() => onCity(null)}>
              clear
            </button>
          </p>
          {near.length === 0 ? (
            <p className="detail-note">No visible lines within {fmtKm(LINE_INFLUENCE_KM)}. Astrologers read such places as more neutral for you.</p>
          ) : (
            <ul className="member-list">
              {near.map(({ line, km }) => (
                <li key={lineKey(line)}>
                  <button type="button" className="member-row" onClick={() => onSelectLine(lineKey(line))}>
                    <span style={{ color: BODY_COLORS[line.body] }}>{lineTitle(line.body, line.angle)}</span>
                    <span className="member-where">{fmtKm(km)}</span>
                  </button>
                  <p className="acg-near-note">{lineSentence(line.body, line.angle)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
