"use client";

import { useSyncExternalStore } from "react";

/**
 * The current time, ticking once a minute, and null during server rendering
 * and hydration. Pages are static HTML, so anything that depends on "now"
 * (the live sky, current transits) must only appear on the client.
 */
let now: Date | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer) {
    now = new Date();
    timer = setInterval(() => {
      now = new Date();
      listeners.forEach((f) => f());
    }, 60_000);
    queueMicrotask(() => listeners.forEach((f) => f()));
  }
  return () => {
    listeners.delete(l);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function useNow(): Date | null {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => null,
  );
}
