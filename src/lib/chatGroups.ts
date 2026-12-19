// How the Agents chat panel sorts chats, like Claude's: Starred on top, then Recents by when each was last used.

export type ChatLike = { id: string; title: string; starred: boolean; updated_at: string };
export type ChatGroup<T extends ChatLike> = { label: string; chats: T[] };

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;
const MONTH_DAYS = 30;

/** Whole days between the start of `now`'s day and the start of `then`'s day, in the browser's time zone. */
function daysAgo(then: Date, now: Date): number {
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((start(now) - start(then)) / DAY_MS);
}

const AGES: { label: string; upTo: number }[] = [
  { label: "Today", upTo: 0 },
  { label: "Yesterday", upTo: 1 },
  { label: "Previous 7 days", upTo: WEEK_DAYS },
  { label: "Previous 30 days", upTo: MONTH_DAYS },
  { label: "Older", upTo: Number.POSITIVE_INFINITY },
];

/** Chats whose name holds every word of the search, any case. */
export function searchChats<T extends ChatLike>(chats: T[], q: string): T[] {
  const words = q.trim().toLowerCase().split(" ").filter(Boolean);
  if (!words.length) return chats;
  return chats.filter((c) => {
    const name = c.title.toLowerCase();
    return words.every((w) => name.includes(w));
  });
}

/** Starred first, then the rest by age. Empty groups are left out. Each group keeps the order it was given. */
export function groupChats<T extends ChatLike>(chats: T[], now = new Date()): ChatGroup<T>[] {
  const starred = chats.filter((c) => c.starred);
  const byAge = AGES.map((a) => ({ label: a.label, chats: [] as T[] }));
  chats
    .filter((c) => !c.starred)
    .forEach((c) => {
      const age = Math.max(0, daysAgo(new Date(c.updated_at), now));
      byAge[AGES.findIndex((a) => age <= a.upTo)].chats.push(c);
    });
  return [{ label: "Starred", chats: starred }, ...byAge].filter((g) => g.chats.length);
}
