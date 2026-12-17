# Notification Bell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a bell button to the sidebar. It shows a count of problems that need the person, and it opens a panel that lists recent events with a fix button on each row.

**Architecture:** The event feed already exists (`src/lib/notifications.ts`, built from existing tables, no notifications table). This plan adds four things on top of it: a per-person "seen up to" time, a lasting history of channel disconnects (today a reconnect event vanishes once the channel is fixed), a pure grouping step that folds repeated failures into one row, and the bell UI. The badge counts groups, so 72 failures from one missing Pinterest board count as 1.

**Tech Stack:** Next.js 16 (read `node_modules/next/dist/docs/` before writing code), React 19, Supabase Postgres, Tailwind 4 tokens from `src/app/globals.css`, `node:test` through `tsx --test`.

**Spec:** This document. Why it exists: from Nov 22 to Dec 17, 2026 the Blazed Kitty workspace had 105 failed channel posts and the owner learned of them by chance. The production `alerts` table has 0 rows, so no failure or reconnect email was ever sent (`sendAlert` returns early when `SMTP_HOST` is unset). The only record was the API/MCP feed, which has no screen in the app.

## Global Constraints

- Follow `CLAUDE.md` "Look": tokens only, never a hex. Shared parts only (`IconButton`, `Badge`, `Empty`, `Floating`, `HoverTip`, `ChannelFace`/`NetworkLogo`). No emoji, no gradients.
- The unread count uses the same yellow pill as the inbox count (`Count` in `src/components/Sidebar.tsx`): `bg-signal text-on-signal`, "99+" above 99.
- Copy on working screens: labels, buttons and real errors only.
- The REST API and MCP run the same actions (`src/lib/api/ops.ts`). This plan changes the API in one place only: `channel.reconnect` events gain `resolved_at` (Task 2). Read state ("seen") is part of the app only. It goes in neither the API nor MCP.
- Every new server read is scoped by `workspace_id` and by `ctx.scope` (brands), the same as `listNotifications`.
- Next migration number is `056`. Migrations must be safe to run twice (`if not exists`, `create or replace`).
- Running cost (CLAUDE.md rule), stated in Task 6.

## Review Focus

1. **Many failures with one cause.** 72 failures with the same channel and reason must show as one row ("72 posts failed") with one Retry, and they count as 1 in the badge. Test in Task 3.
2. **A reason that changes only by "(retrying)" or a post-specific number.** `Pinterest board "Y2K Outfits" wasn't found` must group with itself across posts. Two different board names must stay two groups. Test in Task 3.
3. **A channel that gets fixed.** After a reconnect, the old disconnect stays in the list as resolved and stops counting as unread. Test in Tasks 2 and 3.
4. **A person in two workspaces, or switching brands.** Seen time is per person per workspace. Switching brands must not mark another brand's events as seen. Test in Task 4.
5. **A client (role `client`).** Clients see only approval events for their brands, never failures or reconnects. Test in Task 4.

---

## File Structure

- Create `supabase/migrations/056_notification_bell.sql`: the `notification_seen` table, the `channel_lost` table and its trigger.
- Create `src/lib/notificationGroups.ts`: pure. Groups events, counts unread, picks each group's action.
- Modify `src/lib/api/notifications.ts`: `resolved_at` on `ApiNotification`, `fromReconnect` reads `channel_lost` rows.
- Modify `src/lib/notifications.ts`: the reconnect read uses `channel_lost`. Add `bellFeed()` and `markSeen()`.
- Create `src/app/(app)/notifications/actions.ts`: server actions `loadBell`, `markBellSeen`, `retryGroup`.
- Create `src/components/NotificationBell.tsx`: the button, badge and panel.
- Modify `src/components/Sidebar.tsx` and `src/app/(app)/layout.tsx`: place the bell and stream its first count.
- Modify `src/components/CalendarView.tsx`: open a post from `?post=<id>`.
- Tests: `tests/notificationGroups.test.ts` (new), `tests/notifications.test.ts` and `tests/notifications.db.test.ts` (extend).

---

### Task 1: Migration for seen times and disconnect history

**Files:**
- Create: `supabase/migrations/056_notification_bell.sql`
- Test: `tests/notifications.db.test.ts` (extend; it already starts a real Postgres and applies migrations)

**Interfaces:**
- Produces:
  - `public.notification_seen (user_id uuid, workspace_id uuid, seen_at timestamptz not null default now(), primary key (user_id, workspace_id))`, both columns `on delete cascade`. RLS on, a person reads and writes only their own row (`user_id = auth.uid()` and `is_member(workspace_id)`).
  - `public.channel_lost (id uuid primary key default gen_random_uuid(), workspace_id uuid, channel_id uuid references channels on delete cascade, brand_id uuid null, lost_at timestamptz not null, resolved_at timestamptz null)`. Index `(workspace_id, lost_at desc)`. Partial unique index on `(channel_id) where resolved_at is null` so a channel has at most one open loss.
  - Trigger `channel_lost_track` after update of `status` on `channels`: on a change into `reconnect`, insert a row with `lost_at = new.reconnect_at`. On a change out of `reconnect`, set `resolved_at = now()` on the open row.
  - Backfill: one open row for each channel now in `reconnect`, `lost_at = reconnect_at`.

- [ ] **Step 1: Write the failing db tests** in `tests/notifications.db.test.ts`:
  - `test("a channel that needs a reconnect opens one loss, and fixing it closes the loss")`: set a channel to `reconnect`, assert 1 row with `resolved_at is null`. Set it to `reconnect` again, still 1 row. Set it to `active`, assert `resolved_at is not null`. Set it to `reconnect` again, assert 2 rows, 1 open.
  - `test("the migration backfills channels already waiting and runs twice without change")`: assert row count is the same after applying `056` a second time.
  - `test("seen rows are one per person per workspace")`: two upserts for the same pair leave 1 row with the later `seen_at`.
- [ ] **Step 2: Run** `npx tsx --test tests/notifications.db.test.ts`. Expected: the new tests FAIL (relation does not exist). They skip if Postgres binaries are missing, so install `postgresql` first if they skip.
- [ ] **Step 3: Write `056_notification_bell.sql`** with the tables, indexes, RLS policies, trigger and backfill above. Add a header comment in the style of `054_notifications.sql`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Add `channel_lost` and `notification_seen`** to `src/lib/exportRules.ts` table list (workspace scope), so data export and workspace delete cover them. Run `npx tsx --test tests/export.test.ts`. Expected: PASS.
- [ ] **Step 6: Commit** `git commit -m "Keep a history of channel disconnects and a seen time per person"`

### Task 2: Reconnect events read from the history

**Files:**
- Modify: `src/lib/api/notifications.ts`, `src/lib/notifications.ts`
- Test: `tests/notifications.test.ts`

**Interfaces:**
- Consumes: `channel_lost` from Task 1.
- Produces:
  - `ApiNotification` gains `resolved_at: string | null` (null on every type except a fixed `channel.reconnect`).
  - `type LostRow = { id: string; channel_id: string; brand_id: string | null; lost_at: string; resolved_at: string | null; channels: { name: string | null; network: string | null } | null | ... }`.
  - `fromReconnect(r: LostRow): ApiNotification` with `id: "reconnect:" + r.id` (the loss id, so each disconnect is its own event), `at: r.lost_at`, `resolved_at: r.resolved_at`.

- [ ] **Step 1: Write the failing test** `test("a fixed disconnect stays in the list with its fix time")`: `fromReconnect` of a row with `resolved_at` set returns that value and `id === "reconnect:<loss id>"`. Update the existing `fromReconnect` test to the new row shape.
- [ ] **Step 2: Run** `npx tsx --test tests/notifications.test.ts`. Expected: FAIL.
- [ ] **Step 3: Change `fromReconnect` and the `channel.reconnect` read** in `listNotifications` to select from `channel_lost` joined to `channels(name, network)`, ordered by `lost_at`. Add `resolved_at: null` to `base`.
- [ ] **Step 4: Update the MCP tool text** for `list_notifications` in `src/lib/api/mcp.ts` and the REST doc page if one lists fields: "channel.reconnect events stay after the fix, with resolved_at."
- [ ] **Step 5: Run** `npx tsx --test tests/notifications.test.ts tests/api.test.ts`. Expected: PASS.
- [ ] **Step 6: Commit** `git commit -m "Keep reconnect events after the channel is fixed"`

### Task 3: Grouping and unread rules (pure)

**Files:**
- Create: `src/lib/notificationGroups.ts`
- Test: `tests/notificationGroups.test.ts`

**Interfaces:**
- Consumes: `ApiNotification` (with `resolved_at`) from Task 2.
- Produces:
  ```ts
  export const ATTENTION: NotificationType[] = ["post.failed", "channel.reconnect", "post.in_review", "post.rejected"];
  export type BellAction = { kind: "retry"; postIds: string[]; channelId: string } | { kind: "reconnect" } | { kind: "open"; postId: string } | { kind: "link"; url: string } | null;
  export type BellGroup = { key: string; type: NotificationType; at: string; count: number; channel_id: string | null; channel_name: string | null; network: string | null; reason: string | null; text: string | null; post_ids: string[]; resolved: boolean; unread: boolean; action: BellAction };
  export function reasonKey(reason: string | null): string;
  export function groupEvents(events: ApiNotification[], seenAt: string | null): BellGroup[];
  export function unreadCount(groups: BellGroup[]): number;
  ```
- Rules the tests pin:
  - `reasonKey` lowercases, trims, removes a trailing ` (retrying)`, and folds runs of digits that are 6 or more long into `#` (post ids inside messages). It keeps quoted names, so two board names stay apart.
  - Group key for `post.failed`: `failed|<channel_id>|<reasonKey>`. For `channel.reconnect`: `reconnect|<event id>` (one row per disconnect). All other types: their own event id (no grouping).
  - A group's `at` is its newest event. Groups sort newest first. `post_ids` has no repeats.
  - `unread` is true when the group's `at` is after `seenAt` (or `seenAt` is null), its type is in `ATTENTION`, and it is not `resolved`.
  - `action`: failed → `retry` with all `post_ids`. Open reconnect → `reconnect`. Resolved reconnect → `null`. In review or rejected → `open` on the post. Published → `link` to its `url`.
  - `unreadCount` counts groups, not events.

- [ ] **Step 1: Write the failing tests** in `tests/notificationGroups.test.ts`:
  - `"72 failures with one channel and one reason are one group of 72 and count as 1"`, using reason `Pinterest board "Y2K Outfits" wasn't found`.
  - `"two board names on the same channel are two groups"`.
  - `"a reason with (retrying) groups with the same reason without it"`.
  - `"a fixed disconnect is shown, not unread, and has no action"`.
  - `"published events never count as unread"`.
  - `"events at or before the seen time are read"`, including an event exactly at `seenAt` (read).
  - `"groups are newest first and keep post ids once each"`.
- [ ] **Step 2: Run** `npx tsx --test tests/notificationGroups.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the four exports in `src/lib/notificationGroups.ts`. No imports beyond types from `./api/notifications`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Group repeated notifications and count unread groups"`

### Task 4: Bell feed and seen time on the server

**Files:**
- Modify: `src/lib/notifications.ts`
- Create: `src/app/(app)/notifications/actions.ts`
- Test: `tests/notifications.db.test.ts` (scoping), `tests/notificationGroups.test.ts` (client filter)

**Interfaces:**
- Consumes: `listNotifications`, `groupEvents`, `unreadCount`, `notification_seen`.
- Produces:
  ```ts
  // src/lib/notifications.ts
  export const BELL_EVENTS = 200;
  export function bellTypes(role: Role): NotificationType[] | null; // client: ["post.in_review","post.approved","post.rejected"]; others: null (all)
  export async function bellFeed(ctx: BrandCtx): Promise<{ groups: BellGroup[]; unread: number; seenAt: string | null }>;
  export async function markSeen(userId: string, workspaceId: string, at: string): Promise<void>; // upsert, never moves seen_at backward
  // src/app/(app)/notifications/actions.ts ("use server")
  export async function loadBell(): Promise<{ groups: BellGroup[]; unread: number }>;
  export async function markBellSeen(at: string): Promise<void>;
  export async function retryGroup(postIds: string[], channelId: string): Promise<{ done: number; failed: { postId: string; error: string }[] }>;
  ```
- `bellFeed` reads `BELL_EVENTS` newest events in `ctx.scope` with `bellTypes(ctx.role)`, reads the person's `seen_at` for this workspace, and returns `groupEvents` + `unreadCount`. It ignores events older than 30 days.
- `markSeen` is called with the newest group's `at` that the person saw, so an event that lands while the panel is open stays unread.
- `retryGroup` calls `retryPost(ctx.workspaceId, ctx.userId, id, [channelId], actor)` for each id in order, at most 100, and collects errors. Owner, admin and editor only. Clients get a 403-style error.

- [ ] **Step 1: Write the failing tests:**
  - `"a client's bell asks only for approval events"`: `bellTypes("client")` equals the three approval types. `bellTypes("owner")` is null.
  - db test `"seen time is per person per workspace and never goes back"`: `markSeen` with a later then an earlier time keeps the later one. A second workspace for the same person has its own row.
- [ ] **Step 2: Run** `npx tsx --test tests/notificationGroups.test.ts tests/notifications.db.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** `bellTypes`, `bellFeed`, `markSeen` and the three server actions. `markSeen` uses `greatest(seen_at, excluded.seen_at)` in the upsert. Write an audit log line for `retryGroup` with the same helper `retryPost`'s other callers use.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Run** `npm run typecheck`. Expected: no errors.
- [ ] **Step 6: Commit** `git commit -m "Serve the bell feed and remember what each person has seen"`

### Task 5: The bell in the sidebar

**Files:**
- Create: `src/components/NotificationBell.tsx`
- Modify: `src/components/Sidebar.tsx`, `src/app/(app)/layout.tsx`, `src/components/CalendarView.tsx`

**Interfaces:**
- Consumes: `loadBell`, `markBellSeen`, `retryGroup`, `BellGroup`.
- Produces: `export function NotificationBell({ initial }: { initial: Promise<{ groups: BellGroup[]; unread: number }> })`.

Layout and behavior:
- **Place:** a sidebar row directly above Settings, styled with the `item`/`itemOff` classes, icon `Bell` from `lucide-react`, label "Notifications", yellow count pill on the right (copy the `Count` look). In the collapsed rail it is an icon with the pill at the top right and a `HoverTip`. On phones it joins the scrolling row of links.
- **First count:** `layout.tsx` starts `bellFeed(ctx)` and passes the promise, the same way it streams `openCount`. Wrap it in `Suspense` so no page waits.
- **Panel:** `Floating` anchored to the row, `placement="right-start"` (on phones `bottom-start`), `role="dialog"`, `aria-label="Notifications"`, 380px wide, `max-h-[70dvh]` with its own scroll, `shadow-menu rounded-lg bg-panel`. Header: title "Notifications" and a text button "Mark all read".
- **Row:** `ChannelFace` (or a plain icon for approval events), a one-line title, the reason in `text-muted` (2 lines max), and the time (`fmtDateTime`). An unread row gets a 6px `bg-signal` dot on the left. A resolved reconnect gets `Badge tone="green"` "Fixed".
- **Titles (exact copy):**
  - failed, count 1: `Post to {channel} failed`. Count > 1: `{count} posts to {channel} failed`.
  - reconnect: `Reconnect {channel}`. Resolved: `{channel} was reconnected`.
  - in review: `Post waiting for approval`. Rejected: `Post sent back`. Approved: `Post approved`. Published: `Posted to {channel}`.
- **Row button:** `retry` → "Retry" (count > 1: "Retry all"), runs `retryGroup`, then reloads the feed; on errors, `tell("Some posts didn't retry", <first error>)`. `reconnect` → "Reconnect", links to `/channels`. `open` → "Open", links to `/calendar?post={id}`. The calendar has no such link yet: add it in `src/components/CalendarView.tsx` next to the existing `?new` check (`useSearchParams().get("post")` opens that post's drawer once, then removes the param with `router.replace`). `link` → "View".
- **Empty:** `Empty compact title="No notifications"`.
- **Seen:** opening the panel calls `markBellSeen(newest group at)` after the panel has been open for 1.5 seconds. The pill clears right away on the client.
- **Refresh:** call `loadBell()` when the panel opens, and every 120 seconds while `document.visibilityState === "visible"`. Stop the timer when hidden.
- **Keys:** Escape closes, focus returns to the bell row. Rows are reachable by Tab.

- [ ] **Step 1: Build the component** and wire it into `Sidebar` (new prop `bell`) and `layout.tsx`. Clients get the bell too (their feed is approvals only).
- [ ] **Step 2: Run** `npm run typecheck && npm run lint`. Expected: no errors.
- [ ] **Step 3: Check it in the browser** with `npm run dev` and a seeded workspace that has: 3 failures on one channel with one reason, 1 open reconnect, 1 fixed reconnect, 1 published post. Expected: badge shows 2. The panel shows 4 rows, the failure row reads "3 posts to … failed" with "Retry all". After 1.5 seconds open, the badge clears and stays clear after a reload. Check the collapsed rail and a 390px wide phone screen.
- [ ] **Step 4: Commit** `git commit -m "Add the notification bell to the sidebar"`

### Task 6: Running cost and docs

**Files:**
- Modify: the PR description and `docs/` page for notifications if one exists (search `docs/` for `list_notifications`).

- [ ] **Step 1: State the cost** in the PR: no new service. Database load is one `bellFeed` per page load plus one every 120 seconds per visible tab, each about 6 small indexed reads. Beta (50 teams): $0 added. Growth (500 teams): $0 added at the current Supabase plan, check compute use after launch.
- [ ] **Step 2: Run the full suite** `npm test`. Expected: all pass.
- [ ] **Step 3: Commit** `git commit -m "Document the bell and its cost"`

---

## Related fixes (separate plans, found while checking the Blazed Kitty workspace)

These are the reasons the problems went unseen. Each one ships on its own.

1. **Emails are off in production.** `alerts` has 0 rows against 105 failed channel posts. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` on Fly. When on, `sendAlert` sends one email per failed post, so 72 Pinterest failures would mean 72 emails. That needs a daily summary per channel and reason, using `reasonKey` from Task 3.
2. **Board names are checked only at publish time.** `pinterest.check` tests that the board is not empty. Add a board check when the post is saved (look up `boardId` once per save and cache board names per channel for 10 minutes), and turn the board field into a `Select` of the account's boards.
3. **The reconnect email is wrong.** It says "Scheduled posts to it wait until you reconnect," but `publishTarget` throws `AuthError`, which is final, so those posts fail. Either hold due posts while the channel is in `reconnect` and send them after the fix, or change the email to say they fail.
4. **No reconnect notice before Dec 17.** The disconnect on Dec 7 vanished from the feed once fixed. Task 2 fixes that.

## Running cost

No new service. Database load is one `bellFeed` per page load plus one every 120 seconds per visible tab, each about 6 small indexed reads. Beta (50 teams): $0 added. Growth (500 teams): $0 added at the current Supabase plan, check compute use after launch.
