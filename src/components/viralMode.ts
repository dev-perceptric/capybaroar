"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// Whether "Go viral" is on, kept in this browser. `turn` counts the times it was switched on, so only a press (never
// opening a post) plays the count up.
const KEY = "cb_viral";
let turn = 0;
const heard = new Set<() => void>();
const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
const watch = (f: () => void) => {
  heard.add(f);
  window.addEventListener("storage", f);
  return () => {
    heard.delete(f);
    window.removeEventListener("storage", f);
  };
};

export const useViral = () => useSyncExternalStore(watch, read, () => false);

export function setViral(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {}
  if (on) turn++;
  heard.forEach((f) => f());
}

const MS = 1400;

/** 0 to 1 while the numbers count up after a press, else 1. `burst` is the press being played, for the hearts. */
export function useGrow() {
  const now = useSyncExternalStore(watch, () => turn, () => 0);
  const [opened] = useState(now);
  const [run, setRun] = useState({ turn: now, t: 1 });
  useEffect(() => {
    if (now === opened) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let from = 0;
    let frame = requestAnimationFrame(function step(at) {
      from ||= at;
      const t = still ? 1 : Math.min(1, (at - from) / MS);
      setRun({ turn: now, t: 1 - (1 - t) ** 3 });
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [now, opened]);
  return { grow: run.turn === now ? run.t : 0, burst: now === opened ? 0 : now };
}
