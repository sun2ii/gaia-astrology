"use client";
import { useEffect } from "react";

/**
 * Keyboard half of section snap: Arrow Down / Arrow Up step one section.
 * Also marks each section `data-seen` the first time it scrolls into view, so its content can
 * rise in (practice.css, `.pr[data-reveal]`). Without JS, or with reduced motion, nothing is hidden.
 * The snapping itself is pure CSS (practice.css, `.pr[data-snap="y"]`), on the
 * `.pr` scroller rather than <html>, because body is overflow:hidden for the sky app.
 */
export function SectionSnap() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "BUTTON" ||
          el.tagName === "SUMMARY" ||
          el.isContentEditable)
      )
        return;
      const scroller =
        document.querySelector<HTMLElement>('.pr[data-snap="y"]');
      if (!scroller) return;
      const offset =
        scroller.querySelector<HTMLElement>(".pr-nav")?.offsetHeight ?? 0;
      const sections = Array.from(
        scroller.querySelectorAll<HTMLElement>("[data-section]"),
      );
      let current = 0;
      let best = Infinity;
      sections.forEach((s, i) => {
        const d = Math.abs(s.getBoundingClientRect().top - offset);
        if (d < best) {
          best = d;
          current = i;
        }
      });
      const next = sections[current + (e.key === "ArrowDown" ? 1 : -1)];
      if (!next) return;
      e.preventDefault();
      next.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("keydown", onKey);

    // Reveal: a plain scroll check (not IntersectionObserver, which browsers may pause in a
    // background tab and would then leave a section invisible).
    const scroller = document.querySelector<HTMLElement>('.pr[data-snap="y"]');
    let pending = false;
    const markSeen = () => {
      pending = false;
      if (!scroller) return;
      const limit = window.innerHeight * 0.85;
      scroller
        .querySelectorAll<HTMLElement>("[data-section]:not([data-seen])")
        .forEach((s) => {
          const r = s.getBoundingClientRect();
          if (r.top < limit && r.bottom > 0) s.dataset.seen = "";
        });
    };
    const onScroll = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(markSeen);
    };
    const reveal =
      Boolean(scroller) &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (scroller && reveal) {
      markSeen(); // whatever is already on screen counts as seen, so nothing visible blinks out
      scroller.dataset.reveal = "";
      scroller.addEventListener("scroll", onScroll, { passive: true });
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      if (scroller && reveal) {
        scroller.removeEventListener("scroll", onScroll);
        delete scroller.dataset.reveal;
      }
    };
  }, []);
  return null;
}
