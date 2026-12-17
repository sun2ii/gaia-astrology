/**
 * One small line icon per house, so a house reads as its area of life instead of a number.
 * Paths are drawn on a 24 x 24 grid, stroke only. Used in the legend, the step rows and
 * (through HOUSE_ICON) inside the chart wheel.
 */
export const HOUSE_ICON: Record<number, string> = {
  /* 1 Self: a person */
  1: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-4 3.6-7 8-7s8 3 8 7",
  /* 2 Money: a coin */
  2: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15 9.3c-.5-1.2-1.6-1.8-3-1.8-1.7 0-3 .9-3 2.3 0 3.2 6 1.6 6 4.8 0 1.5-1.3 2.4-3 2.4-1.5 0-2.7-.7-3.2-2 M12 5.5v13",
  /* 3 Learning: an open book */
  3: "M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z M12 6v13",
  /* 4 Home: a house */
  4: "M3 11.5 12 4l9 7.5 M5.5 10v10h13V10 M10 20v-6h4v6",
  /* 5 Play: a star */
  5: "M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z",
  /* 6 Routine: a ticked list */
  6: "M5 4h14v17H5z M9 2.5h6V5H9z M8.5 13l2.4 2.4 4.6-5",
  /* 7 Partners: two linked rings */
  7: "M9 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M15 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z",
  /* 8 Intimacy: a key */
  8: "M7.5 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M11.5 12H21 M17.5 12v3 M21 12v3.5",
  /* 9 Beliefs: a compass */
  9: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15.5 8.5l-2 5-5 2 2-5z",
  /* 10 Career: a briefcase */
  10: "M3 8h18v12H3z M9 8V5h6v3 M3 13.5h18",
  /* 11 Friends: three people joined */
  11: "M12 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z M10.8 8.7 7.7 15.2 M13.2 8.7l3.1 6.5 M9 17.5h6",
  /* 12 Inner life: a cloud */
  12: "M7 18.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6-1.2 4.6 4.6 0 0 1 .4 9.2z",
};

export function HouseIcon({ n, className }: { n: number; className?: string }) {
  return (
    <svg
      className={`hi${className ? ` ${className}` : ""}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={HOUSE_ICON[n]} />
    </svg>
  );
}
