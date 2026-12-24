// YouTube's rules for tags and caption files, and what counts as a playlist id. Pure: the composer counts with the
// same rules the server checks. From the YouTube Data API reference (videos: snippet.tags; captions.insert).

export const TAGS_MAX = 500;
/** Captions are kept with the post's settings, so they stay well under YouTube's own limit: about an hour of speech. */
export const CAPTIONS_MAX = 100_000;

export const tagList = (s: string | undefined) =>
  (s ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

/** How YouTube counts tags: one more between tags, and two more for a tag with a space (it's kept in quotes). */
export function tagsLength(s: string | undefined): number {
  const all = tagList(s);
  return all.reduce((n, t) => n + [...t].length + (/\s/.test(t) ? 2 : 0), Math.max(0, all.length - 1));
}

export function tagsProblem(s: string | undefined): string | null {
  if (tagsLength(s) > TAGS_MAX) return `YouTube tags are up to ${TAGS_MAX} characters together`;
  // YouTube drops these without saying so.
  if (tagList(s).some((t) => [...t].length > 100)) return "Each YouTube tag is up to 100 characters";
  return null;
}

const CUE = /^\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{3}\s*-->\s*(?:\d{1,3}:)?\d{1,2}:\d{2}[.,]\d{3}/gm;

/** How many timed lines an SRT or VTT file has. */
export const captionCues = (text: string): number => text.match(CUE)?.length ?? 0;

export function captionsProblem(text: string): string | null {
  if (text.length > CAPTIONS_MAX) return `Caption files are up to ${CAPTIONS_MAX.toLocaleString("en-US")} characters`;
  if (!captionCues(text)) return "Captions must be an SRT or VTT file with times";
  return null;
}

export const isPlaylistId = (s: string) => /^PL[\w-]{10,}$/.test(s);
