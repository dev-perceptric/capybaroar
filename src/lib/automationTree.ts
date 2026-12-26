import type { Step } from "./automationRules";

// An automation's step tree, as in Omniscient's workflows: finding a step, the one after it, and editing without
// changing the original. A Branch holds two lists; what follows a list's last step is the step after its Branch.

export type PathName = "yes" | "no";
export const pathsOf = (s: Step): [PathName, Step[]][] => (s.kind === "branch" ? [["yes", s.yes], ["no", s.no]] : []);

export type Where = { step: Step; list: Step[]; index: number; parent: { step: Step; path: PathName } | null };

export function find(steps: Step[], id: string, parent: Where["parent"] = null): Where | null {
  for (const [index, step] of steps.entries()) {
    if (step.id === id) return { step, list: steps, index, parent };
    for (const [path, list] of pathsOf(step)) {
      const hit = find(list, id, { step, path });
      if (hit) return hit;
    }
  }
  return null;
}

/** Every step, depth first, with the branches above it. */
export function walk(steps: Step[], fn: (s: Step, above: { step: Step; path: PathName }[]) => void, above: { step: Step; path: PathName }[] = []): void {
  for (const s of steps) {
    fn(s, above);
    for (const [path, list] of pathsOf(s)) walk(list, fn, [...above, { step: s, path }]);
  }
}

/** The step to run after `id` finishes (a Branch: after its path ends). Null at the end. */
export function nextAfter(steps: Step[], id: string): string | null {
  const w = find(steps, id);
  if (!w) return null;
  return w.list[w.index + 1]?.id ?? (w.parent ? nextAfter(steps, w.parent.step.id) : null);
}

/** The first step on a Branch's path, or the step after the Branch when the path is empty. */
export const enterPath = (steps: Step[], branch: Step, path: PathName): string | null => pathsOf(branch).find(([p]) => p === path)?.[1][0]?.id ?? nextAfter(steps, branch.id);

/** Whether every way through these steps ends at a Stop, so nothing can follow. */
export function ends(steps: Step[]): boolean {
  const last = steps[steps.length - 1];
  return !!last && (last.kind === "stop" || (last.kind === "branch" && ends(last.yes) && ends(last.no)));
}

/** Where to put a step: a list (the top, or a Branch's path) and a place in it. */
export type At = { parent: string | null; path?: PathName; index: number };

export function insert(steps: Step[], at: At, step: Step): Step[] {
  const out = structuredClone(steps);
  const parent = at.parent ? find(out, at.parent)?.step : null;
  const list = at.parent ? parent && pathsOf(parent).find(([p]) => p === at.path)?.[1] : out;
  if (!list) return steps;
  list.splice(Math.max(0, Math.min(at.index, list.length)), 0, step);
  return out;
}

export function remove(steps: Step[], id: string): Step[] {
  const out = structuredClone(steps);
  const w = find(out, id);
  w?.list.splice(w.index, 1);
  return out;
}

export function update(steps: Step[], id: string, patch: Partial<Step>): Step[] {
  const out = structuredClone(steps);
  const w = find(out, id);
  if (w) w.list[w.index] = { ...w.step, ...patch, id: w.step.id, kind: w.step.kind } as Step;
  return out;
}

/** Moves a step one place up or down in its own list. */
export function nudge(steps: Step[], id: string, by: -1 | 1): Step[] {
  const out = structuredClone(steps);
  const w = find(out, id);
  if (!w || w.index + by < 0 || w.index + by >= w.list.length) return steps;
  const [s] = w.list.splice(w.index, 1);
  w.list.splice(w.index + by, 0, s);
  return out;
}

/** A copy of a step, and what's inside it, with new ids. */
export function copyStep(s: Step, newId: () => string): Step {
  const c = structuredClone(s);
  walk([c], (x) => void (x.id = newId()));
  return c;
}
