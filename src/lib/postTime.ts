/** A time a post can have: a real one, and at most 5 years ahead (a typo like 9999 would wait for ever). */
export function goodTime(v: string | Date, now = Date.now()): Date {
  const at = new Date(v);
  if (Number.isNaN(at.getTime())) throw new Error("Pick a date and time");
  if (at.getTime() > now + 5 * 366 * 86400000) throw new Error("Pick a time in the next 5 years");
  return at;
}
