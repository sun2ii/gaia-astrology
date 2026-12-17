"use client";

import { useState } from "react";

/** Slice a list into pages. Resets to the first page when the list shrinks under the current one. */
export function usePaged<T>(items: T[], size: number) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, pages - 1);
  return {
    rows: items.slice(current * size, current * size + size),
    page: current,
    pages,
    setPage,
    total: items.length,
    from: items.length ? current * size + 1 : 0,
    to: Math.min(items.length, current * size + size),
  };
}

/** "1–6 of 14   ‹ 1 2 3 ›" at the bottom of a panel. Hidden when everything fits on one page. */
export function Pager({
  page,
  pages,
  setPage,
  from,
  to,
  total,
}: {
  page: number;
  pages: number;
  setPage: (p: number) => void;
  from: number;
  to: number;
  total: number;
}) {
  if (pages <= 1) return null;
  return (
    <nav className="st-pager" aria-label="Pages">
      <span>
        {from}–{to} of {total}
      </span>
      <div>
        <button
          type="button"
          onClick={() => setPage(page - 1)}
          disabled={page === 0}
          aria-label="Previous page"
        >
          ‹
        </button>
        {Array.from({ length: pages }, (_, i) => (
          <button
            key={i}
            type="button"
            className={i === page ? "on" : ""}
            aria-current={i === page ? "page" : undefined}
            onClick={() => setPage(i)}
          >
            {i + 1}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPage(page + 1)}
          disabled={page >= pages - 1}
          aria-label="Next page"
        >
          ›
        </button>
      </div>
    </nav>
  );
}
