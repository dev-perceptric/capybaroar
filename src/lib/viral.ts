// "Go viral": a published post with made-up likes and capybara comments, just for fun. It lives in the browser of the
// person who turned it on: nothing here is saved to a post, an analytics page, a report, a client's view or the API.
// Pure, so tests/viral.test.ts runs it.
import type { TargetResult } from "./posts";
import type { NetworkComment } from "./published";

type Metrics = NonNullable<TargetResult["metrics"]>;

/** The same post always gets the same numbers. */
function seed(id: string) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Big numbers on top of the real ones: at least 1,000 likes. `grow` runs from 0 to 1 while they count up. */
export function viralNumbers(id: string, real: Metrics | null, grow = 1): Metrics {
  const s = seed(id);
  const likes = 1200 + (s % 8600);
  const add = (n: number | null | undefined, more: number) => (n ?? 0) + Math.round(more * grow);
  return {
    fetchedAt: real?.fetchedAt ?? "",
    views: add(real?.views ?? real?.impressions ?? real?.reach, likes * (28 + (s % 17))),
    reach: real?.reach ?? null,
    impressions: real?.impressions ?? null,
    likes: add(real?.likes, likes),
    comments: add(real?.comments, likes * 0.07),
    shares: add(real?.shares, likes * 0.11),
    saves: add(real?.saves, likes * 0.05),
    clicks: real?.clicks ?? null,
  };
}

// Capybaras, so nobody mistakes them for people.
const CAPYS: [name: string, handle: string, text: string][] = [
  ["Sir Capybara", "sircapybara", "I read this from the hot spring. Didn't move. Highest praise I can give."],
  ["Capy Barista", "capybarista", "Printed this out and ate it. Great post."],
  ["Chief Capybara Officer", "chiefcapy", "Forwarding this to the whole riverbank."],
  ["Capybarbara", "capybarbara", "My cousin the guinea pig is crying."],
  ["Capy Dave", "capydave", "An orange fell off my head. That's how good this is."],
  ["Capytain", "capytain", "The ducks sitting on me agree with every word."],
  ["Grandma Capybara", "grandmacapy", "So proud of you dear. What is a post?"],
];
export const isCapy = (id: string) => id.startsWith("capy-");

/** Four capybaras and what they think. */
export function capyComments(id: string, now: number): NetworkComment[] {
  const s = seed(id);
  return [0, 1, 2, 3].map((i) => {
    const [name, handle, text] = CAPYS[(s + i) % CAPYS.length];
    return { id: `capy-${i}`, targetId: id, threadId: `capy-${i}`, name, handle, avatar: null, text, at: new Date(now - (3 + i * 9) * 60000).toISOString(), mine: false, liked: false, url: null };
  });
}
