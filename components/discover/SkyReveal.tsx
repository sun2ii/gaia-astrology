"use client";

/**
 * THE SIGNATURE REVEAL — the sky over the birthplace at the moment of birth.
 *
 *   rewind   the years count back while the stars turn (a calm stand-in for time passing)
 *   settle   the stars stop in their true positions for that instant and place
 *   planets  the bodies that were above the horizon appear; the ones below are listed, not drawn
 *   horizon  the horizon ring and compass points appear
 *   words    "On the day you were born, the sky looked like this."
 *
 * Only the final frame is a calculation: every star and planet position there is real
 * (astronomy-engine, J2000 catalogue, no refraction). With no birth time there is no horizon to
 * draw honestly, so the dome stays unlabelled and the words say why.
 *
 * Skip jumps to the end; Replay starts over; reduced motion shows the end at once.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createSkyFrame, toHorizontal } from "@/lib/astronomy/coordinates";
import { projectToDome, starDotRadius } from "@/lib/astronomy/projection";
import {
  BODY_INFO,
  getSolarSystemPositions,
  type SolarSystemBodyId,
} from "@/lib/astronomy/solarSystem";
import { BRIGHT_STARS, CONSTELLATIONS_WITH_FIGURES } from "@/lib/catalog/stars";

const R = 170;
const PHASES = ["rewind", "settle", "planets", "horizon", "words"] as const;
type Phase = (typeof PHASES)[number];
const TIMING: Record<Phase, number> = {
  rewind: 4200,
  settle: 1600,
  planets: 1500,
  horizon: 1300,
  words: 0,
};

type Props = {
  instant: Date;
  latitude: number;
  longitude: number;
  timeKnown: boolean;
  place: string;
  date: string;
  time: string | null;
  onDone?: () => void;
};

export function SkyReveal({
  instant,
  latitude,
  longitude,
  timeKnown,
  place,
  date,
  time,
  onDone,
}: Props) {
  const sky = useMemo(() => {
    const frame = createSkyFrame({ latitude, longitude }, instant);
    const pos = new Map<string, { x: number; y: number; alt: number }>();
    const stars = BRIGHT_STARS.map((s) => {
      const h = toHorizontal(s, frame);
      const p = projectToDome(h, R);
      pos.set(s.id, { ...p, alt: h.altitude });
      return {
        id: s.id,
        x: p.x,
        y: p.y,
        alt: h.altitude,
        r: starDotRadius(s.apparentMagnitude, R) * 0.9,
        mag: s.apparentMagnitude,
      };
    }).filter((s) => s.alt > 0);
    const lines: string[] = [];
    for (const c of CONSTELLATIONS_WITH_FIGURES)
      for (const poly of c.lines)
        for (let i = 1; i < poly.length; i++) {
          const a = pos.get(poly[i - 1]);
          const b = pos.get(poly[i]);
          if (a && b && a.alt > 0 && b.alt > 0)
            lines.push(
              `M${a.x.toFixed(1)},${a.y.toFixed(1)}L${b.x.toFixed(1)},${b.y.toFixed(1)}`,
            );
        }
    const bodies = getSolarSystemPositions({ latitude, longitude }, instant);
    const up = bodies.filter(
      (b) => b.horizontal.altitude > 0 && b.id !== "pluto",
    );
    const down = bodies.filter((b) => b.horizontal.altitude <= 0);
    const sun = bodies.find((b) => b.id === "sun")!.horizontal.altitude;
    return {
      stars,
      lines: lines.join(""),
      up: up.map((b) => ({
        id: b.id,
        ...projectToDome(b.horizontal, R),
        constellation: b.constellationName,
      })),
      down: down.map((b) => b.id),
      light: sun > 0 ? "day" : sun > -12 ? "twilight" : "night",
    } as const;
  }, [instant, latitude, longitude]);

  const [phase, setPhase] = useState<Phase>("rewind");
  const [run, setRun] = useState(0);
  const birthYear = instant.getUTCFullYear();
  const nowYear = new Date().getFullYear();
  const [year, setYear] = useState(nowYear);
  const raf = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduce) {
      const t = window.setTimeout(() => {
        setPhase("words");
        setYear(birthYear);
        onDone?.();
      }, 0);
      return () => clearTimeout(t);
    }
    const start = performance.now();
    raf.current = requestAnimationFrame(() => {
      setPhase("rewind");
      setYear(nowYear);
    });
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / TIMING.rewind);
      const eased = 1 - Math.pow(1 - k, 3);
      setYear(Math.round(nowYear - (nowYear - birthYear) * eased));
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    const timers: number[] = [];
    let at = 0;
    for (let i = 0; i < PHASES.length - 1; i++) {
      at += TIMING[PHASES[i]];
      const next = PHASES[i + 1];
      timers.push(
        window.setTimeout(() => {
          setPhase(next);
          if (next === "words") onDone?.();
        }, at),
      );
    }
    return () => {
      cancelAnimationFrame(raf.current);
      timers.forEach(clearTimeout);
    };
    // onDone is a notification; rerunning on its identity would restart the film.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, birthYear, nowYear]);

  const skip = () => {
    cancelAnimationFrame(raf.current);
    setYear(birthYear);
    setPhase("words");
    onDone?.();
  };
  const reached = (p: Phase) => PHASES.indexOf(phase) >= PHASES.indexOf(p);
  const showHorizon = timeKnown && reached("horizon");

  return (
    <figure
      className={`skr is-${phase} skr-${sky.light}${timeKnown ? "" : " skr-notime"}`}
      aria-label={`The sky over ${place} on ${date}${time ? ` at ${time}` : ""}`}
    >
      <div className="skr-stage">
        <svg viewBox="-200 -200 400 400" className="skr-dome" role="img">
          <title>{`The sky over ${place} on ${date}${time ? `, ${time}` : ""}`}</title>
          <defs>
            <radialGradient
              id="skr-glow"
              cx="0"
              cy="0"
              r={R}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor="#141a3a" />
              <stop offset="0.75" stopColor="#0a0d22" />
              <stop offset="1" stopColor="#05060f" />
            </radialGradient>
            <clipPath id="skr-clip">
              <circle r={R} />
            </clipPath>
          </defs>
          <circle r={R} className="skr-bg" fill="url(#skr-glow)" />
          <g clipPath="url(#skr-clip)">
            <g className="skr-turn" key={run}>
              <path d={sky.lines} className="skr-lines" />
              {sky.stars.map((s) => (
                <circle
                  key={s.id}
                  cx={s.x}
                  cy={s.y}
                  r={s.r}
                  className="skr-star"
                  style={{
                    opacity: Math.max(0.35, Math.min(1, 1.25 - s.mag * 0.17)),
                  }}
                />
              ))}
            </g>
            {timeKnown
              ? sky.up.map((b) => (
                  <g
                    key={b.id}
                    className={`skr-body skr-${b.id}`}
                    transform={`translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`}
                    style={
                      { "--pc": `var(--p-${b.id})` } as React.CSSProperties
                    }
                  >
                    <circle
                      r={b.id === "sun" ? 7 : b.id === "moon" ? 6 : 3.2}
                    />
                    <text y={-9}>
                      {BODY_INFO[b.id].symbol} {BODY_INFO[b.id].name}
                    </text>
                  </g>
                ))
              : null}
          </g>
          <circle r={R} className={`skr-rim${showHorizon ? " on" : ""}`} />
          {showHorizon ? (
            <g className="skr-compass">
              <text x={0} y={-R - 10}>
                N
              </text>
              <text x={0} y={R + 18}>
                S
              </text>
              <text x={-R - 12} y={4}>
                E
              </text>
              <text x={R + 12} y={4}>
                W
              </text>
            </g>
          ) : null}
        </svg>
        <div className="skr-year" aria-live="off">
          {reached("settle") ? null : year}
        </div>
      </div>

      <figcaption className="skr-caption">
        <p className="skr-where">
          <span>{place}</span>
          <span>{date}</span>
          {time ? <span>{time}</span> : null}
        </p>
        <p className="skr-words">
          On the day you were born,
          <br />
          <em>the sky looked like this.</em>
        </p>
        <ul className="skr-notes">
          {!timeKnown ? (
            <li>
              Without a birth time we can&apos;t place your horizon, so this
              shows the stars without saying which ones were overhead. The
              planets below are placed by date alone.
            </li>
          ) : (
            <>
              <li>
                Looking straight up: the centre is overhead, the edge is the
                horizon. East is on the left because you are looking up, not
                down at a map.
              </li>
              {sky.light === "day" ? (
                <li>
                  The Sun was up, so in daylight none of these stars could be
                  seen. They were there all the same.
                </li>
              ) : sky.light === "twilight" ? (
                <li>
                  It was twilight: only the brightest of these were visible.
                </li>
              ) : null}
              {sky.down.length ? (
                <li>
                  Below the horizon at that moment, so not drawn:{" "}
                  {sky.down
                    .map((d: SolarSystemBodyId) => BODY_INFO[d].name)
                    .join(", ")}
                  .
                </li>
              ) : null}
            </>
          )}
        </ul>
        <div className="skr-controls">
          {phase === "words" ? (
            <button
              type="button"
              className="pr-btn small"
              onClick={() => setRun((r) => r + 1)}
            >
              Replay
            </button>
          ) : (
            <button type="button" className="pr-btn small" onClick={skip}>
              Skip
            </button>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
