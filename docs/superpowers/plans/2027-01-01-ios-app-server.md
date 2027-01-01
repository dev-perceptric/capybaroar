# iPhone app, server part: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Everything the server needs before the first test build of the iPhone app: sign-in, client access, approvals, uploads and alerts.

**Architecture:** The app signs in through our own OAuth with a fixed client, and its token works on `/api/v1` for everyone except clients. What only the app may do lives under `/api/mobile`, where clients are welcome and no other token or key works. Alerts go in a small table of their own and out on their own loop, so they never touch publishing.

**Tech Stack:** Next.js route handlers, Supabase (Postgres), Expo's push service, `node:test`.

**Spec:** `docs/superpowers/specs/2027-01-01-ios-app-design.md`

## Global constraints

- REST (`/api/v1`) and MCP keep the same actions. Approve and reject are in neither: AI apps don't approve posts a person was asked to check.
- YouTube follows `src/lib/appOnly.ts`: its channels are never named, and a post that also goes to YouTube is approved on the web.
- Alerts never hold post text.
- `emit()` never throws and never waits on Expo.
- The migration is `065_phone_app.sql`, safe to run twice, with no transaction of its own.
- Running cost: $0 at Beta and Growth (our own server, Expo's free alerts, check).

## Review focus

1. A client's token on `/api/v1` or MCP: refused (403).
2. A Claude or ChatGPT token, or an API key, on `/api/mobile`: refused (403), approvals above all.
3. A client limited to one brand opens another brand's post by id: "Post not found".
4. Thirty posts sent for approval at once: one alert that says how many.
5. Someone signs out, leaves the workspace or loses a brand before an alert goes out: they don't get it.

## Tasks

### 1. Sign-in for the app

**Files:** `supabase/migrations/065_phone_app.sql`, `src/lib/oauth/rules.ts`, `src/lib/oauth/store.ts`, `src/lib/api/http.ts`, `src/lib/api/mcpRoute.ts`, `src/app/oauth/authorize/*`, `src/app/app/signed-in/page.tsx`, `src/app/.well-known/apple-app-site-association/route.ts`, `src/proxy.ts`. Tests: `tests/phone.test.ts`, `tests/db/phone.test.ts`.

**Produces:** `PHONE_CLIENT`, `PHONE_REDIRECT`, `isPhoneClient(id)`, `scopeOf(clientId): "app" | "mcp"`; `tokenCtx(token): Promise<TokenCtx>` (any role, `phone: boolean`), `oauthCtx(token)` (never a client; `via: "phone" | "oauth"`).

- [x] Tests: a registered app can't get the phone's scope; a client's phone token fails on `/api/v1` and works on `/api/mobile`; a phone token fails on MCP; hourly cleanup keeps the phone's client row after 7 days.
- [x] Migration: the client row, `prune_limits` that keeps it, `push_devices`, `push_alerts`, `schema_version()` 65.
- [x] Consent page lists client workspaces only for the phone, and says what the app can do.

### 2. Approvals

**Files:** `src/lib/mobile/http.ts`, `src/lib/mobile/posts.ts`, `src/app/api/mobile/{me,approvals,posts,posts/[id],posts/[id]/approve,posts/[id]/reject}/route.ts`, `CLAUDE.md`.

**Consumes:** `tokenCtx`. **Produces:** `mobileRoute(handler)`, `MobileCtx`, `MobilePost`.

- [x] Tests: approve schedules the post and records who did it; an editor can't approve; reject needs a note; approving twice fails kindly; a YouTube post is `web_only` and can't be approved here.

### 3. Uploads from a phone

**Files:** `src/app/api/mobile/uploads/route.ts`, `src/app/api/mobile/uploads/finish/route.ts`, `src/lib/mobile/uploads.ts`.

- [x] Uses `prepareUpload` and `finishUpload`, so every file check stays. Tests: clients are refused, another brand is refused, and the address holds the token.

### 4. Alerts

**Files:** `src/lib/mobile/alertRules.ts` (pure), `src/lib/mobile/alerts.ts`, `src/app/api/mobile/devices/route.ts`, `src/lib/webhooks.ts`, `src/lib/runner.ts`.

**Produces:** `queueAlert(workspaceId, type, data)`, `sendDueAlerts()`.

- [x] An event waits 30 seconds, and the same key waits once, so a burst is one alert. The same failure on the same channel stays silent for an hour.
- [x] People are chosen when it's sent: approvers for a post to approve, its author for changes, owners, admins and editors of the brand for failures and reconnects.
- [x] Tests: wording, keys, who gets it, Expo's "device gone" answer removes the device, a failed send is tried again.

### 5. Sign in with Apple

**Files:** `src/app/login/actions.ts`, `src/components/AuthForm.tsx`, the login and signup pages, `.env.example`.

- [x] The button stays hidden until `APPLE_SIGNIN=1`, like Google's.

### 6. Check it all

- [x] `npm run typecheck`, `npm test`, `npm run lint`, `npm run test:db`, `npm run build`.

## Left for later, on purpose

- Hide, report and block in the Inbox come with the Inbox step.
- Deleting an account opens the page Settings already has.
- Expo is a new company that handles customer data (brand and channel names in alerts), so it goes on the subprocessor list before testers get the app.
