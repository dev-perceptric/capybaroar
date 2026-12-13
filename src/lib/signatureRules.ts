// Signatures, the pure half (053_signatures.sql): what a signature may hold, which ones a post can use, and how the
// composer adds, swaps and removes one at the end of a post's text. No Supabase, so tests run it as it is, and the
// browser uses it too. Covered by tests/signatures.test.ts.

export type Signature = { id: string; brand_id: string | null; name: string; text: string; is_default: boolean };

export const MAX_SIGNATURE_NAME = 60;
export const MAX_SIGNATURE_TEXT = 500;
/** What goes between the post and its signature. */
export const SEPARATOR = "\n\n";

const len = (s: string) => [...s].length;

/** A signature's name and text as saved. Throws a message people can act on. */
export function cleanSignature(input: { name?: unknown; text?: unknown }): { name: string; text: string } {
  // Runs of spaces, tabs and line breaks in a name become one space: "Crumb   &\tCo" → "Crumb & Co"; "Crumb" is unchanged.
  // https://regex101.com/?flavor=javascript&regex=%5Cs%2B&flags=g&testString=Crumb%20%20%20%26%09Co%0ACrumb
  const name = typeof input.name === "string" ? input.name.replace(/\s+/g, " ").trim() : "";
  // Line breaks inside the text stay; spaces at the end of each line and blank lines around it go.
  const raw = typeof input.text === "string" ? input.text : "";
  // Windows and old Mac line breaks become "\n": "Thanks\r\nTeam" → "Thanks\nTeam"; "Thanks\nTeam" is unchanged.
  // https://regex101.com/?flavor=javascript&regex=%5Cr%5Cn%3F&flags=g&testString=Thanks%0D%0ATeam%0ATeam
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const text = lines
    .map((l) => l.trimEnd())
    .join("\n")
    .trim();
  if (!name) throw new Error("Name the signature");
  if (len(name) > MAX_SIGNATURE_NAME) throw new Error(`Names are up to ${MAX_SIGNATURE_NAME} characters`);
  if (!text) throw new Error("Write the signature");
  if (len(text) > MAX_SIGNATURE_TEXT) throw new Error(`Signatures are up to ${MAX_SIGNATURE_TEXT} characters`);
  return { name, text };
}

/** The signatures a post of this brand can use: the brand's own first, then the whole workspace's, each by name. */
export function signaturesFor(all: Signature[], brandId: string | null): Signature[] {
  const byName = (a: Signature, b: Signature) => a.name.localeCompare(b.name);
  return [...all.filter((s) => brandId && s.brand_id === brandId).sort(byName), ...all.filter((s) => !s.brand_id).sort(byName)];
}

/** The signature a new post of this brand starts with: the brand's default, else the workspace's, else none. */
export function defaultSignature(all: Signature[], brandId: string | null): Signature | null {
  return (brandId ? all.find((s) => s.is_default && s.brand_id === brandId) : undefined) ?? all.find((s) => s.is_default && !s.brand_id) ?? null;
}

/** Whether the text ends with this signature, on its own line (spaces after it are fine). */
export function endsWithSignature(text: string, sig: string): boolean {
  if (!sig) return false;
  const t = text.trimEnd();
  return t === sig || t.endsWith(`\n${sig}`);
}

/** Which of these signatures the text ends with, the longest when several match ("Thanks" and "Many thanks"). */
export function signatureIn(text: string, list: Signature[]): Signature | null {
  return list.filter((s) => endsWithSignature(text, s.text)).sort((a, b) => b.text.length - a.text.length)[0] ?? null;
}

/** The text with the signature at the end, after a blank line. Unchanged when it already ends with it. */
export function addSignature(text: string, sig: string): string {
  if (!sig || endsWithSignature(text, sig)) return text;
  return `${text.trimEnd()}${SEPARATOR}${sig}`;
}

/** The text without the signature at its end. Unchanged when it no longer ends with it (it was edited away). */
export function removeSignature(text: string, sig: string): string {
  if (!endsWithSignature(text, sig)) return text;
  const t = text.trimEnd();
  return t.slice(0, t.length - sig.length).trimEnd();
}

/**
 * Picking a signature in the composer: `from` is the one the text has now, `to` the one picked (null for None).
 * The old one is taken off when the text still ends with it, then the new one goes on.
 */
export function swapSignature(text: string, from: string | null, to: string | null): string {
  const base = from && from !== to ? removeSignature(text, from) : text;
  return to ? addSignature(base, to) : base;
}

/** The networks whose limit this text goes over, counting characters the way the composer's counter does. */
export function overLimits<T extends string>(text: string, limits: { id: T; limit: number }[]): T[] {
  const n = len(text);
  return limits.filter((l) => n > l.limit).map((l) => l.id);
}
