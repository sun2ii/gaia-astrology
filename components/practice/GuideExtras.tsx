"use client";

import { useMemo, useState } from "react";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import { lineSentence } from "@/lib/astrocartography/interpret";
import { searchCities } from "@/lib/astrocartography/cities";
import { ANIMAL_GLYPH } from "@/lib/practice/chineseZodiac";
import { citiesNearLine, linesNear, themesOfLine } from "@/lib/practice/places";
import type { Guide } from "@/lib/practice/sessionGuide";
import { AstrocartographyMap, lineKey } from "../AstrocartographyMap";

/** Chinese zodiac: the animal, its element and the three lines worth saying out loud. */
export function ChineseCard({ c }: { c: Guide["chinese"] }) {
  return (
    <div className="sg-cz">
      <span className="sg-cz-glyph" aria-hidden="true">
        {ANIMAL_GLYPH[c.animal]}
      </span>
      <div>
        <p className="sg-sub" style={{ margin: 0 }}>
          {c.element} {c.animal}{" "}
          <small>{`${c.polarity} · zodiac year from ${new Date(`${c.newYear}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`}</small>
        </p>
        <ul className="sg-list">
          <li>Known for being {c.known}.</li>
          <li>
            Gift: {c.gift}. Watch for: {c.watch}.
          </li>
          <li>
            {c.element} makes it {c.elementMeans}.
          </li>
        </ul>
        {c.closeCall ? (
          <p className="pr-alert">
            Born within a day of Lunar New Year, so the animal is a close call.
            Check the exact birth time.
          </p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Astrocartography: pick a theme ("Places that ask more of you") or point at any line, and the
 * cities on it light up on the map. Click to keep it; hover to preview.
 */
export function PlacesCard({
  places,
  birth,
}: {
  places: NonNullable<Guide["places"]>;
  birth: { lat: number; lon: number; label: string };
}) {
  const [hoverTheme, setHoverTheme] = useState<string | null>(null);
  const [lockTheme, setLockTheme] = useState<string | null>(null);
  const [hoverLine, setHoverLine] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [city, setCity] = useState<{
    name: string;
    country: string;
    lat: number;
    lon: number;
  } | null>(null);

  const themeId = hoverTheme ?? lockTheme;
  const theme = places.themes.find((t) => t.id === themeId) ?? null;
  const unique = useMemo(() => {
    const shown = theme ? theme.lines : places.themes.flatMap((t) => t.lines);
    return [...new Map(shown.map((l) => [lineKey(l), l])).values()];
  }, [theme, places.themes]);

  // The line in focus: the one under the pointer, else the one clicked.
  const lineId = hoverLine ?? selected;
  const line = lineId
    ? (places.lines.find((l) => lineKey(l) === lineId) ?? null)
    : null;
  const lineCities = useMemo(() => (line ? citiesNearLine(line) : []), [line]);

  const near = useMemo(
    () => (city ? linesNear([city.lon, city.lat], places.lines) : []),
    [city, places.lines],
  );
  const matches = q.trim().length >= 2 ? searchCities(q, 5) : [];

  const hitMarkers = line
    ? lineCities.map((c) => ({
        at: [c.city.lon, c.city.lat] as [number, number],
        label: c.city.name,
        kind: "hit" as const,
      }))
    : theme
      ? theme.hits.map((h) => ({
          at: [h.city.lon, h.city.lat] as [number, number],
          label: h.city.name,
          kind: "hit" as const,
        }))
      : places.themes
          .flatMap((t) => t.hits.slice(0, 2))
          .map((h) => ({
            at: [h.city.lon, h.city.lat] as [number, number],
            label: h.city.name,
            kind: "hit" as const,
          }));
  const uniqueMarkers = [
    ...new Map(hitMarkers.map((m) => [m.label, m])).values(),
  ];

  return (
    <div className="sg-places pl">
      <div className="pl-layout">
        <ul className="pl-themes">
          <li className={themeId === null ? "on" : ""}>
            <button type="button" onClick={() => setLockTheme(null)}>
              <strong>All lines</strong>
              <span>every theme at once</span>
            </button>
          </li>
          {places.themes.map((t) => (
            <li
              key={t.id}
              className={`${themeId === t.id ? "on" : ""}${lockTheme === t.id ? " locked" : ""}`}
              onMouseEnter={() => setHoverTheme(t.id)}
              onMouseLeave={() => setHoverTheme(null)}
            >
              <button
                type="button"
                onClick={() => setLockTheme(lockTheme === t.id ? null : t.id)}
                aria-pressed={lockTheme === t.id}
              >
                <strong>{t.title}</strong>
                <span>
                  {t.hits.length
                    ? t.hits.map((h) => h.city.name).join(" · ")
                    : "None of the listed cities"}
                </span>
                <small>{t.why}</small>
              </button>
            </li>
          ))}
        </ul>

        <div className="pl-mapcol">
          <AstrocartographyMap
            lines={unique}
            selected={selected}
            onSelect={setSelected}
            onHover={setHoverLine}
            markers={[
              {
                at: [birth.lon, birth.lat],
                label: birth.label || "Born here",
                kind: "birth",
              },
              ...uniqueMarkers,
              ...(city
                ? [
                    {
                      at: [city.lon, city.lat] as [number, number],
                      label: city.name,
                      kind: "city" as const,
                    },
                  ]
                : []),
            ]}
          />
          <div className="pl-focus" aria-live="polite">
            {line ? (
              <>
                <p className="pl-focus-head">
                  <b style={{ color: `var(--p-${line.body})` }}>
                    {BODY_INFO[line.body].symbol}
                  </b>
                  {BODY_INFO[line.body].name} {ANGLE_NAME[line.angle]}
                  {themesOfLine(line).length ? (
                    <em>{themesOfLine(line).join(" · ")}</em>
                  ) : null}
                </p>
                <p className="pl-focus-text">
                  {lineSentence(line.body, line.angle)}
                </p>
                {lineCities.length ? (
                  <ul className="pl-cities">
                    {lineCities.map((c) => (
                      <li key={`${c.city.name}-${c.city.country}`}>
                        <strong>{c.city.name}</strong>
                        <span>{c.city.country}</span>
                        <small>{Math.round(c.km)} km</small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="pr-note">
                    No listed city within 500 km of this line (it may run over
                    the ocean).
                  </p>
                )}
              </>
            ) : theme ? (
              <>
                <p className="pl-focus-head">
                  {theme.title}
                  <em>{theme.why}</em>
                </p>
                {theme.hits.length ? (
                  <ul className="pl-cities">
                    {theme.hits.map((h) => (
                      <li key={`${h.city.name}-${h.city.country}`}>
                        <strong>{h.city.name}</strong>
                        <span>{h.city.country}</span>
                        <small>
                          {BODY_INFO[h.line.body].symbol} {h.line.angle} ·{" "}
                          {Math.round(h.km)} km
                        </small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="pr-note">
                    None of the listed cities sit on these lines.
                  </p>
                )}
              </>
            ) : (
              <p className="pr-note" style={{ margin: 0 }}>
                Point at a theme on the left, or at any line on the map, to see
                the cities on it. Click to keep it.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="sg-city">
        <label className="pr-field">
          <span>Check a city (where they live, or want to)</span>
          <input
            value={q}
            placeholder="Type a city"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        {matches.length ? (
          <ul className="pr-suggest">
            {matches.map((c) => (
              <li key={`${c.name}-${c.country}`}>
                <button
                  type="button"
                  onClick={() => {
                    setCity(c);
                    setQ("");
                  }}
                >
                  {c.name}, {c.country}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {city ? (
          <div className="sg-city-result">
            <strong>
              {city.name}, {city.country}
            </strong>
            {near.length ? (
              <ul className="sg-list">
                {near.slice(0, 3).map((n) => (
                  <li key={lineKey(n.line)}>
                    {BODY_INFO[n.line.body].symbol}{" "}
                    {lineSentence(n.line.body, n.line.angle)}{" "}
                    <small>{Math.round(n.km)} km from the line</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="pr-note">
                No line passes within 500 km: a neutral place for this chart.
              </p>
            )}
          </div>
        ) : null}
      </div>
      <p className="pr-note">
        The lines are real geometry from the birth moment; what they mean is
        tradition. Possibilities to talk about, not reasons to move.
      </p>
    </div>
  );
}

const ANGLE_NAME: Record<string, string> = {
  ASC: "rising",
  DSC: "setting",
  MC: "overhead",
  IC: "underfoot",
};
