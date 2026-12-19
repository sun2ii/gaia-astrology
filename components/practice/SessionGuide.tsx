"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getAstrologyState } from "@/lib/astrology/engine";
import { calculateChart } from "@/lib/practice/chart";
import { buildGuide, guideAsText } from "@/lib/practice/sessionGuide";
import type { Client, VaultData } from "@/lib/practice/types";
import { DegreeTable } from "./DegreeTable";
import { RulerTable } from "./RulerTable";
import { ChartGlance } from "./ChartGlance";
import { Readings } from "./Readings";
import { HouseBrowser, PlanetBrowser } from "./ChartBrowser";
import type { SolarSystemBodyId } from "@/lib/astronomy/solarSystem";
import { ChineseCard, PlacesCard } from "./GuideExtras";
import { clientHref } from "./StudioDashboard";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

type Ok = Extract<ReturnType<typeof calculateChart>, { ok: true }>;

/**
 * The guide itself: who this person is, where their life is weighted, what they wrestle with,
 * what this season is touching, and what to ask. Shown on the client's page and on its own
 * printable page. For the practitioner only; never sent to the client.
 */
export function SessionGuideBody({
  client,
  result,
  standalone = false,
}: {
  client: Client;
  result: Ok;
  standalone?: boolean;
}) {
  const [now] = useState(() => new Date());
  // One chapter on screen at a time; the planet / house picked inside the browsing chapters.
  const [page, setPage] = useState<PageId>("glance");
  const [body, setBody] = useState<SolarSystemBodyId>("sun");
  const [house, setHouse] = useState(1);
  const top = useRef<HTMLElement>(null);
  const extrasMenu = useRef<HTMLDetailsElement>(null);
  const openPlanet = (b: SolarSystemBodyId) => {
    setBody(b);
    go("planets");
  };
  const openHouse = (n: number) => {
    setHouse(n);
    go("house-meanings");
  };
  const [copied, setCopied] = useState(false);
  const today = useMemo(
    () => getAstrologyState(result.birth.location, now),
    [result, now],
  );
  const guide = useMemo(
    () =>
      buildGuide({
        chart: result.chart,
        today,
        name: client.name,
        moonCertain: result.moon.certain,
        moonSigns: result.moon.certain
          ? undefined
          : (result.moon.signs as [string, string]),
        verified: client.birth?.verified,
      }),
    [result, today, client.name, client.birth?.verified],
  );
  const moonSigns = result.moon.certain
    ? null
    : (result.moon.signs as [string, string]);
  const hasHouses = !!result.chart.houses;

  const hasPlaces = !!guide.places;
  // The core reading first; the extras are what a client can add on (paid).
  const pages = useMemo<{ id: PageId; label: string; extra?: boolean }[]>(
    () => [
      { id: "glance", label: "At a glance" },
      { id: "elements", label: "Elements" },
      ...(hasHouses ? [{ id: "houses" as const, label: "Houses" }] : []),
      { id: "lines", label: "Flow · Blend · Friction" },
      { id: "degrees", label: "Degrees" },
      { id: "rulers", label: "Rulers & contacts" },
      { id: "qa", label: "Questions & answers" },
      { id: "readings", label: "Readings", extra: true },
      { id: "planets", label: "Planet meanings", extra: true },
      ...(hasHouses
        ? [
            {
              id: "house-meanings" as const,
              label: "House meanings",
              extra: true,
            },
          ]
        : []),
      { id: "chinese", label: "Chinese zodiac", extra: true },
      ...(hasPlaces
        ? [{ id: "places" as const, label: "Places on Earth", extra: true }]
        : []),
    ],
    [hasHouses, hasPlaces],
  );

  const index = Math.max(
    0,
    pages.findIndex((p) => p.id === page),
  );
  const current = pages[index];
  // Back / Next and the arrow keys stay within one group: the core reading, or the extras.
  const seq = useMemo(
    () => pages.filter((p) => !!p.extra === !!current.extra),
    [pages, current.extra],
  );
  const at = seq.findIndex((p) => p.id === current.id);
  function go(id: PageId) {
    setPage(id);
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  // Each chapter gets exactly the room left on screen under the header, so the page never scrolls.
  useLayoutEffect(() => {
    const el = top.current;
    if (!el) return;
    const fit = () => {
      const page = el.querySelector<HTMLElement>(".sg-page");
      const pager = el.querySelector<HTMLElement>(".sg-pager");
      if (!page) return;
      const scroller =
        (el.closest(".pr.st") as HTMLElement | null) ??
        (document.scrollingElement as HTMLElement);
      const offset =
        page.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      const below = (pager?.offsetHeight ?? 0) + 24;
      let room = Math.max(440, window.innerHeight - offset - below);
      el.style.setProperty("--sg-room", `${room}px`);
      // Whatever still spills past the screen (padding below the guide) comes off the page.
      const over = scroller.scrollHeight - scroller.clientHeight;
      if (over > 0 && room - over >= 440) {
        room -= over;
        el.style.setProperty("--sg-room", `${room}px`);
      }
    };
    fit();
    window.addEventListener("resize", fit);
    const ro = new ResizeObserver(fit);
    const wrap = el.closest(".pr-wrap") ?? document.body;
    ro.observe(wrap);
    return () => {
      window.removeEventListener("resize", fit);
      ro.disconnect();
    };
  }, []);

  // ← → move between chapters (not while typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        /INPUT|TEXTAREA|SELECT/.test(t.tagName) ||
        t.isContentEditable
      )
        return;
      if (e.key === "ArrowRight" && at < seq.length - 1) {
        e.preventDefault();
        setPage(seq[at + 1].id);
        top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      } else if (e.key === "ArrowLeft" && at > 0) {
        e.preventDefault();
        setPage(seq[at - 1].id);
        top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, seq]);

  return (
    <article
      ref={top}
      className={`sg sg-first sg-paged${standalone ? "" : " inline"}`}
    >
      {standalone ? <h1 className="sg-title">{client.name}</h1> : null}

      <nav className="sg-chapters no-print" aria-label="Chapters">
        <ol>
          {pages
            .filter((p) => !p.extra)
            .map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={p.id === current.id ? "on" : ""}
                  aria-current={p.id === current.id ? "page" : undefined}
                  onClick={() => go(p.id)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {p.label}
                </button>
              </li>
            ))}
        </ol>
        <details className="sg-extras" ref={extrasMenu}>
          <summary className={current.extra ? "on" : ""}>
            Extras{current.extra ? ` · ${current.label}` : ""}
            <i aria-hidden="true">▾</i>
          </summary>
          <ul>
            {pages
              .filter((p) => p.extra)
              .map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    className={p.id === current.id ? "on" : ""}
                    onClick={() => {
                      extrasMenu.current?.removeAttribute("open");
                      go(p.id);
                    }}
                  >
                    {p.label}
                  </button>
                </li>
              ))}
          </ul>
        </details>
        <button
          type="button"
          className="pr-btn small"
          title="Copies the whole session guide as plain text"
          onClick={() =>
            copy(guideAsText(guide, client.name)).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2500);
            })
          }
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </nav>

      <section
        className={`sg-page${current.extra ? " is-extra" : ""}`}
        key={current.id}
      >
        <h2 className="sg-page-title">
          <span>{String(at + 1).padStart(2, "0")}</span> {current.label}
          {current.extra ? <em className="sg-extra-tag">Extra</em> : null}
        </h2>
        {current.extra ? (
          <p className="sg-extra-note">
            An extra, beyond the core reading. Offer it as an add-on rather than
            giving it all away in the first session.
          </p>
        ) : null}

        {current.id === "glance" ||
        current.id === "elements" ||
        current.id === "houses" ||
        current.id === "lines" ? (
          <ChartGlance
            chart={result.chart}
            voice="they"
            moonSigns={moonSigns}
            part={current.id}
            onPickBody={openPlanet}
            onPickHouse={openHouse}
          />
        ) : null}

        {current.id === "degrees" ? <DegreeTable chart={result.chart} /> : null}

        {current.id === "rulers" ? <RulerTable chart={result.chart} /> : null}

        {current.id === "readings" ? <Readings result={result} /> : null}

        {current.id === "planets" ? (
          <PlanetBrowser
            chart={result.chart}
            selected={body}
            onSelect={setBody}
            answers={guide.answers}
            onOpenAnswers={() => go("qa")}
            onOpenHouse={openHouse}
          />
        ) : null}

        {current.id === "house-meanings" ? (
          <HouseBrowser
            chart={result.chart}
            selected={house}
            onSelect={setHouse}
            onOpenPlanet={openPlanet}
          />
        ) : null}

        {current.id === "chinese" ? <ChineseCard c={guide.chinese} /> : null}

        {current.id === "places" && guide.places ? (
          <PlacesCard
            places={guide.places}
            birth={{
              lat: result.birth.location.latitude,
              lon: result.birth.location.longitude,
              label: client.birth?.placeLabel ?? "",
            }}
          />
        ) : null}

        {current.id === "qa" ? (
          <div className="sg-qa">
            <div>
              <h3>Getting to know you</h3>
              <ol className="sg-ask">
                {OPENERS.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ol>
            </div>
            <div>
              <h3>What would you like to ask?</h3>
              <ul className="sg-topics">
                {TOPICS.map((t) => (
                  <li key={t.topic}>
                    <span>{t.topic}</span>
                    {t.q}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </section>

      <div className="sg-pager no-print">
        {at > 0 ? (
          <button
            type="button"
            className="pr-btn small"
            onClick={() => go(seq[at - 1].id)}
          >
            ← {seq[at - 1].label}
          </button>
        ) : (
          <span />
        )}
        <span className="sg-pager-n">
          {at + 1} / {seq.length} · use ← → keys
        </span>
        {at < seq.length - 1 ? (
          <button
            type="button"
            className="pr-cta small"
            onClick={() => go(seq[at + 1].id)}
          >
            {seq[at + 1].label} →
          </button>
        ) : (
          <span />
        )}
      </div>
    </article>
  );
}

/** Client-facing: open questions to start the conversation. */
const OPENERS = [
  "What made you want a reading right now?",
  "What stood out to you as we went through your chart?",
  "Where in your life do you feel most like yourself?",
  "What is taking up most of your thoughts these days?",
  "What would you like more of in the year ahead?",
  "What would you like to understand better about yourself?",
];

/** Client-facing: whatever they want to ask about, with a way in for each. */
const TOPICS = [
  {
    topic: "Love & relationships",
    q: "What would you like to understand about the people close to you?",
  },
  {
    topic: "Work & purpose",
    q: "What kind of work makes you feel most alive?",
  },
  { topic: "Family & home", q: "What does home need to feel like for you?" },
  { topic: "Money & security", q: "What helps you feel steady and secure?" },
  { topic: "A decision", q: "Is there a choice in front of you right now?" },
  { topic: "This season", q: "What is changing in your life at the moment?" },
];

type PageId =
  | "glance"
  | "elements"
  | "houses"
  | "lines"
  | "degrees"
  | "rulers"
  | "readings"
  | "planets"
  | "house-meanings"
  | "chinese"
  | "places"
  | "qa";

/** The guide on its own page, for printing. */
export function SessionGuide({ data, id }: { data: VaultData; id: string }) {
  const client = data.clients.find((c) => c.id === id);
  const result = useMemo(
    () => calculateChart(client?.birth ?? null),
    [client?.birth],
  );

  if (!client) return <p className="pr-note">No such client.</p>;
  if (!result.ok)
    return (
      <div className="rep">
        <p className="pr-alert">
          The session guide needs complete birth data. Missing:{" "}
          {result.missing.join(", ")}.
        </p>
        <Link href={clientHref(client.id)} className="pr-btn small">
          Back
        </Link>
      </div>
    );

  return (
    <div className="pr">
      <div className="rep-toolbar no-print">
        <div className="st-inline">
          <Link href={clientHref(client.id)} className="pr-btn small">
            ← {client.name}
          </Link>
          <span className="st-badge">
            For you only · not sent to the client
          </span>
        </div>
      </div>
      <SessionGuideBody client={client} result={result} standalone />
    </div>
  );
}
