// Every database answer is either used with its error looked at, or goes through one of these (a test checks it:
// tests/db-errors.test.ts), so a failed read or save can't pass for "nothing there" or "done".

type Answer = { error: { message: string; code?: string } | null };

/** The database couldn't answer. The person sees a line they can act on; the cause is in the log. */
export class DbError extends Error {
  constructor(public reason: { message: string; code?: string }) {
    super("Something went wrong on our side. Try again in a moment.");
    this.name = "DbError";
    this.cause = reason.message;
  }
}

/** No such row (.single() found none), or an id that isn't one. Callers see null data and say "not found". */
const NONE = new Set(["PGRST116", "22P02"]);

/** The answer, or a throw when the database failed. */
export function must<T extends Answer>(r: T): T {
  if (!r.error || NONE.has(r.error.code ?? "")) return r;
  console.error("db:", r.error.code ?? "", r.error.message);
  throw new DbError(r.error);
}

/** For what may be missed without harm (a "last seen" time): a failure is logged with what it was, never hidden. */
export function soft<T extends Answer>(what: string, r: T): T {
  if (r.error) console.error(`${what}:`, r.error.code ?? "", r.error.message);
  return r;
}

/** A refusal raised by one of our own database functions is written for the person; anything else is a DbError. */
export function said(error: { message: string; code?: string }): Error {
  return error.code === "P0001" ? new Error(error.message) : new DbError(error);
}
