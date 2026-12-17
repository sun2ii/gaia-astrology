"use client";

/**
 * THE DAY YOU WERE BORN — Gaia's free, no-sign-up birth chart experience.
 *
 *   name → date → place → time (exact · approximate · unknown) → the sky reveal → the Big Three
 *
 * Everything is calculated in the browser. Nothing is sent anywhere and nothing goes in the URL.
 * By default nothing is saved either; the visitor can choose "Keep on this device", which writes
 * one localStorage entry they can delete with one button.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChartWheel } from "@/components/practice/ChartWheel";
import { wheelFromChart } from "@/components/practice/wheelProps";
import { searchCities, type City } from "@/lib/astrocartography/cities";
import { BODY_INFO } from "@/lib/astronomy/solarSystem";
import {
  checkBirthDate,
  checkTime,
  clockNote,
  dateLabel,
  instantOf,
  timeLabel,
  type BirthMoment,
  type TimeAnswer,
} from "@/lib/discover/birthMoment";
import { discover, type BigPoint } from "@/lib/discover/bigThree";
import { STANDS_FOR, swapVoice } from "@/lib/practice/glance";
import { SIGN_GLYPH } from "@/lib/practice/glyphs";
import { offeringById } from "@/lib/practice/offerings";
import { formatPrice } from "@/lib/practice/config";
import { BigThree, type Resonance } from "./BigThree";
import { SkyReveal } from "./SkyReveal";

const KEY = "gaia.mysky.v1";
type Saved = {
  moment: BirthMoment;
  answers: Partial<Record<BigPoint, Resonance>>;
};

function readSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

type Step = "name" | "date" | "place" | "time" | "sky";
const STEPS: Step[] = ["name", "date", "place", "time", "sky"];

export function DayYouWereBorn() {
  const [step, setStep] = useState<Step>("name");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState<City | null>(null);
  const [timeKind, setTimeKind] = useState<TimeAnswer["kind"] | null>(null);
  const [time, setTime] = useState("");
  const [plusMinus, setPlusMinus] = useState(60);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Partial<Record<BigPoint, Resonance>>>(
    {},
  );
  const [revealed, setRevealed] = useState(false);
  const [keep, setKeep] = useState(false);
  const [returning, setReturning] = useState<Saved | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Reading browser storage has to wait until after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReturning(readSaved());
  }, []);

  const moment: BirthMoment | null =
    city && date && timeKind
      ? {
          name: name.trim(),
          date,
          city,
          time:
            timeKind === "unknown"
              ? { kind: "unknown" }
              : timeKind === "exact"
                ? { kind: "exact", time }
                : { kind: "approximate", time, plusMinus },
        }
      : null;

  const found = useMemo(
    () => (step === "sky" && moment ? discover(moment) : null),
    // moment is rebuilt each render; its parts are the real dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step, name, date, city, timeKind, time, plusMinus],
  );

  // Keep on this device: written only when the visitor ticks the box.
  useEffect(() => {
    if (!keep || !moment || step !== "sky") return;
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ moment, answers } satisfies Saved),
      );
    } catch {
      /* private mode: nothing kept, nothing lost */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keep, answers, step]);

  const go = (s: Step) => {
    setError("");
    setStep(s);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const forget = () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing stored */
    }
    setKeep(false);
    setReturning(null);
    setAnswers({});
    setName("");
    setDate("");
    setQuery("");
    setCity(null);
    setTimeKind(null);
    setTime("");
    setRevealed(false);
    go("name");
  };

  const restore = (s: Saved) => {
    setName(s.moment.name);
    setDate(s.moment.date);
    setCity(s.moment.city);
    setQuery(`${s.moment.city.name}, ${s.moment.city.country}`);
    setTimeKind(s.moment.time.kind);
    if (s.moment.time.kind !== "unknown") setTime(s.moment.time.time);
    if (s.moment.time.kind === "approximate")
      setPlusMinus(s.moment.time.plusMinus);
    setAnswers(s.answers ?? {});
    setKeep(true);
    setReturning(null);
    go("sky");
  };

  const nextFromDate = () => {
    const e = checkBirthDate(date);
    if (e) return setError(e);
    go("place");
  };
  const nextFromPlace = () => {
    if (!city)
      return setError(
        "Choose your birthplace from the list, or the nearest town to it.",
      );
    go("time");
  };
  const nextFromTime = () => {
    if (!timeKind) return setError("Choose one of the three.");
    if (timeKind !== "unknown") {
      const e = checkTime(time);
      if (e) return setError(e);
    }
    setRevealed(false);
    go("sky");
  };

  const suggestions = city ? [] : searchCities(query, 6);
  const note =
    city?.tz && date && timeKind && timeKind !== "unknown" && !checkTime(time)
      ? clockNote(date, time, city.tz)
      : null;
  const index = STEPS.indexOf(step);
  const first = name.trim() ? name.trim() : null;

  return (
    <div className="dyb" ref={top}>
      {step !== "sky" ? (
        <ol className="dyb-progress" aria-label="Progress">
          {STEPS.slice(0, 4).map((s, i) => (
            <li
              key={s}
              className={i < index ? "done" : i === index ? "on" : ""}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {returning && step === "name" ? (
        <div className="dyb-back">
          <p>
            Welcome back
            {returning.moment.name ? `, ${returning.moment.name}` : ""}. Your
            sky is kept on this device.
          </p>
          <button
            type="button"
            className="pr-cta small"
            onClick={() => restore(returning)}
          >
            Show my sky
          </button>
          <button type="button" className="pr-btn small" onClick={forget}>
            Delete it
          </button>
        </div>
      ) : null}

      {step === "name" ? (
        <form
          className="dyb-step"
          onSubmit={(e) => (e.preventDefault(), go("date"))}
        >
          <p className="dyb-n">Step 01</p>
          <h2 className="dyb-q">What&apos;s your first name?</h2>
          <label className="dyb-field">
            <span>Or a nickname. Optional.</span>
            <input
              autoFocus
              value={name}
              maxLength={40}
              autoComplete="given-name"
              onChange={(e) => setName(e.target.value)}
              placeholder="You can leave this empty"
            />
          </label>
          <div className="dyb-actions">
            <button className="pr-cta" type="submit">
              Continue
            </button>
          </div>
        </form>
      ) : null}

      {step === "date" ? (
        <form
          className="dyb-step"
          onSubmit={(e) => (e.preventDefault(), nextFromDate())}
        >
          <p className="dyb-n">Step 02</p>
          <h2 className="dyb-q">When were you born?</h2>
          <label className="dyb-field">
            <span>Date of birth</span>
            <input
              autoFocus
              type="date"
              min="1900-01-01"
              max={new Date().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => (setDate(e.target.value), setError(""))}
              aria-invalid={!!error}
            />
          </label>
          {error ? (
            <p className="dyb-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="dyb-actions">
            <button type="button" className="pr-btn" onClick={() => go("name")}>
              Back
            </button>
            <button className="pr-cta" type="submit">
              Continue
            </button>
          </div>
        </form>
      ) : null}

      {step === "place" ? (
        <form
          className="dyb-step"
          onSubmit={(e) => (e.preventDefault(), nextFromPlace())}
        >
          <p className="dyb-n">Step 03</p>
          <h2 className="dyb-q">Where were you born?</h2>
          <label className="dyb-field">
            <span>Birth city or town</span>
            <input
              autoFocus
              value={query}
              autoComplete="off"
              placeholder="Start typing, e.g. Manila"
              onChange={(e) => {
                setQuery(e.target.value);
                setCity(null);
                setError("");
              }}
              role="combobox"
              aria-expanded={suggestions.length > 0}
              aria-controls="dyb-cities"
            />
          </label>
          {suggestions.length ? (
            <ul className="dyb-cities" id="dyb-cities" role="listbox">
              {suggestions.map((c) => (
                <li key={`${c.name}-${c.country}-${c.lat}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => {
                      setCity(c);
                      setQuery(`${c.name}, ${c.country}`);
                      setError("");
                    }}
                  >
                    {c.name} <small>{c.country}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {city ? (
            <p className="dyb-chosen">
              {city.name}, {city.country}{" "}
              <small>
                {Math.abs(city.lat).toFixed(2)}°{city.lat >= 0 ? "N" : "S"} ·{" "}
                {Math.abs(city.lon).toFixed(2)}°{city.lon >= 0 ? "E" : "W"}
              </small>
            </p>
          ) : query.trim().length > 2 && !suggestions.length ? (
            <p className="dyb-hint">
              Not on the list? Choose the nearest larger city. The planets
              won&apos;t change, though your rising sign can shift slightly with
              distance.
            </p>
          ) : null}
          {error ? (
            <p className="dyb-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="dyb-actions">
            <button type="button" className="pr-btn" onClick={() => go("date")}>
              Back
            </button>
            <button className="pr-cta" type="submit">
              Continue
            </button>
          </div>
        </form>
      ) : null}

      {step === "time" ? (
        <form
          className="dyb-step"
          onSubmit={(e) => (e.preventDefault(), nextFromTime())}
        >
          <p className="dyb-n">Step 04</p>
          <h2 className="dyb-q">Do you know the time you were born?</h2>
          <p className="dyb-why">
            The planets move slowly, so your date places most of them. But the
            sky turns once a day: your rising sign changes about every two
            hours. Please don&apos;t guess a time to fill the box; &ldquo;I
            don&apos;t know&rdquo; is a good answer.
          </p>
          <div className="dyb-choices" role="radiogroup">
            {(
              [
                [
                  "exact",
                  "I know the exact time",
                  "From a birth certificate or a record",
                ],
                [
                  "approximate",
                  "Roughly",
                  "A family memory, like 'early morning'",
                ],
                [
                  "unknown",
                  "I don't know",
                  "We'll show what the date alone can tell",
                ],
              ] as const
            ).map(([k, label, sub]) => (
              <label key={k} className={timeKind === k ? "on" : ""}>
                <input
                  type="radio"
                  name="timeKind"
                  checked={timeKind === k}
                  onChange={() => (setTimeKind(k), setError(""))}
                />
                <strong>{label}</strong>
                <small>{sub}</small>
              </label>
            ))}
          </div>
          {timeKind === "exact" || timeKind === "approximate" ? (
            <div className="dyb-row">
              <label className="dyb-field">
                <span>
                  {timeKind === "exact"
                    ? "Local time of birth"
                    : "Your best guess"}
                </span>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => (setTime(e.target.value), setError(""))}
                />
              </label>
              {timeKind === "approximate" ? (
                <label className="dyb-field">
                  <span>How sure?</span>
                  <select
                    value={plusMinus}
                    onChange={(e) => setPlusMinus(Number(e.target.value))}
                  >
                    <option value={30}>Within half an hour</option>
                    <option value={60}>Within an hour</option>
                    <option value={180}>Only the part of the day</option>
                  </select>
                </label>
              ) : null}
            </div>
          ) : null}
          {note ? <p className="dyb-hint">{note.note}</p> : null}
          {error ? (
            <p className="dyb-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="dyb-actions">
            <button
              type="button"
              className="pr-btn"
              onClick={() => go("place")}
            >
              Back
            </button>
            <button className="pr-cta" type="submit">
              Let&apos;s go back to the beginning
            </button>
          </div>
        </form>
      ) : null}

      {step === "sky" && moment && found ? (
        <div className="dyb-result">
          <SkyReveal
            key={`${moment.date}-${moment.city.name}-${time}-${timeKind}`}
            instant={instantOf(moment)!}
            latitude={moment.city.lat}
            longitude={moment.city.lon}
            timeKnown={moment.time.kind !== "unknown"}
            place={`${moment.city.name}, ${moment.city.country}`}
            date={dateLabel(moment.date)}
            time={timeLabel(moment.time)}
            onDone={() => setRevealed(true)}
          />

          <section
            className={`dyb-after${revealed ? " on" : ""}`}
            aria-hidden={!revealed}
          >
            <div className="dyb-bridge">
              <p className="pr-eyebrow">From the sky to the symbols</p>
              <h2 className="pr-h2">
                {first ? `${first}, this` : "This"} is your{" "}
                <em>astrological chart.</em>
              </h2>
              <p className="pr-lede">
                Above is what was physically overhead. Below, the same planets
                are placed on the tropical zodiac: twelve equal signs that
                follow the seasons, not the constellations behind them. That is
                why the Sun can sit in front of one constellation and in a
                different sign.
              </p>
            </div>
            <div className="dyb-chart">
              <ChartWheel
                {...wheelFromChart(found.chart)}
                links
                hideDegrees
                label="Astrological chart · tropical zodiac"
              />
              <ul className="dyb-planets">
                {found.chart.planets.map((p) => (
                  <li
                    key={p.body}
                    style={
                      { "--pc": `var(--p-${p.body})` } as React.CSSProperties
                    }
                  >
                    <b aria-hidden="true">{BODY_INFO[p.body].symbol}</b>
                    <span className="dyb-pn">{BODY_INFO[p.body].name}</span>
                    <span className="dyb-ps">
                      {SIGN_GLYPH[p.zodiac.sign]} {p.zodiac.sign}
                      {p.house ? (
                        <small> · house {p.house.number}</small>
                      ) : null}
                    </span>
                    <small className="dyb-pw">
                      {swapVoice(STANDS_FOR[p.body], "you")}
                    </small>
                  </li>
                ))}
              </ul>
            </div>
            {!found.timeKnown ? (
              <p className="dyb-hint">
                Without a birth time there are no houses and no rising sign, and
                the Moon may be in one of two signs. Everything else here is
                placed by date alone.
              </p>
            ) : null}

            <div className="dyb-meet">
              <p className="pr-eyebrow">Meet yourself</p>
              <h2 className="pr-h2">
                Your Big <em>Three.</em>
              </h2>
              <p className="pr-lede">
                Three placements most readings begin with. Take what fits and
                leave what doesn&apos;t: you never have to match your chart.
              </p>
              <BigThree
                cards={found.cards}
                answers={answers}
                onAnswer={(p, r) => setAnswers((a) => ({ ...a, [p]: r }))}
              />
            </div>

            <div className="dyb-next">
              <div className="pr-card featured">
                <p className="pr-eyebrow">Go further</p>
                <h3 className="pr-h3">A personal reading with Ben</h3>
                <p>
                  {offeringById("chart")!.minutes} minutes on your whole chart
                  and the questions you&apos;re carrying, with a written summary
                  to keep. {formatPrice(offeringById("chart")!.price)}.
                </p>
                <div className="pr-actions">
                  <Link href="/readings/book?service=chart" className="pr-cta">
                    Book a Personal Reading
                  </Link>
                  <Link href="/readings/sample" className="pr-btn">
                    See a sample reading
                  </Link>
                </div>
              </div>
              <div className="pr-card dyb-privacy">
                <p className="pr-eyebrow">Your details</p>
                <p>
                  Calculated here, in your browser. Nothing was sent to us and
                  nothing is in the web address.
                </p>
                <label className="dyb-keep">
                  <input
                    type="checkbox"
                    checked={keep}
                    onChange={(e) => {
                      setKeep(e.target.checked);
                      if (!e.target.checked) {
                        try {
                          localStorage.removeItem(KEY);
                        } catch {
                          /* nothing stored */
                        }
                      }
                    }}
                  />
                  Keep my sky on this device
                </label>
                <div className="pr-actions">
                  <button
                    type="button"
                    className="pr-btn small"
                    onClick={forget}
                  >
                    Delete and start again
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}
      {step === "sky" && moment && !found ? (
        <p className="dyb-error" role="alert">
          We couldn&apos;t calculate that moment. Please check the date and
          place.
        </p>
      ) : null}
    </div>
  );
}
