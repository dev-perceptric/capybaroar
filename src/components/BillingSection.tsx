"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, CalendarDays, ChartColumn, Check, ChevronDown, Coins, CreditCard, Download, FileText, Gauge, Image as Picture, Layers, Link2, MessageCircle, RefreshCw, Send, Users } from "lucide-react";
import { Badge, Button, CardHead, LinkButton, Panel, Row, RowIcon, Segmented, Switch } from "./ui";
import { PixelField } from "./PixelField";
import { Hairline } from "./Hairline";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { NetworkLogo } from "./NetworkLogo";
import { tell } from "./Dialogs";
import { Amounts, Makes, Stepper, toStripe } from "./TopUp";
import { AUTO_PACKS, FIRST_PACK, PACKS, TRIAL_CREDITS } from "@/lib/creditRules";
import { readPick } from "@/lib/planPick";
import type { NetworkId } from "@/lib/networks";
import { fmtDate, fmtNum } from "@/lib/format";
import { sizeText } from "@/lib/storageRules";
import { saveAutoTopUp } from "@/app/(app)/settings/actions";

type PlanId = "free" | "solo" | "creator" | "pro" | "agency";

export type PlanCard = { id: PlanId; name: string; sold: boolean; price: number; yearly: number; members: number | null; brands: number | null; channels: number; xAccounts: number; xPosts: number; postsPerMonth: number | null; ai: boolean; aiCredits: number; approvals: boolean; brandLimits: boolean; reports: boolean; whiteLabel: boolean; storageGb: number | null; bioBadgeOff: boolean };

export type BillingInfo = {
  plan: PlanId;
  /** The plan whose limits apply now (a trial is Pro). */
  own: PlanCard;
  /** The lifetime plan from AppSumo, and how much of what they have is used. */
  lifetime: { name: string; used: { channels: number; x: number; brands: number; people: number; bytes: number } } | null;
  status: string | null;
  interval: "month" | "year" | null;
  trialDays: number;
  /** When a plan picked now is first charged, while trial days are left. */
  firstCharge: string | null;
  periodEnd: string | null;
  paying: boolean;
  ready: boolean;
  canManage: boolean;
  plans: PlanCard[];
  credits: { planTotal: number; planLeft: number; bought: number; left: number; waiting: number; refillAt: string | null } | null;
  /** How many AI models the credits work with. */
  engines: number;
  autoTopUp: { pack: number | null; max: number };
  history: { key: string; at: string; what: string; model: string | null; person: string | null; credits: number }[];
};

const FIGURE: Record<PlanId, React.ComponentProps<typeof Hairline>["name"]> = { free: "loupe", solo: "phone", creator: "laptop", pro: "hub", agency: "lockers" };
const many = (n: number | null, one: string, more: string) => (n == null ? `Unlimited ${more}` : `${fmtNum(n)} ${n === 1 ? one : more}`);
const ORDER: PlanId[] = ["free", "solo", "creator", "pro", "agency"];

export function BillingSection({ info }: { info: BillingInfo }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [interval, setBillingInterval] = useState<"month" | "year">(info.interval ?? "month");
  // Credits to add to the plan's first bill, and the plan that stands out: what they picked on the site, when they did.
  const [extra, setExtra] = useState(0);
  const [picked, setPicked] = useState<PlanId>("pro");
  useEffect(() => {
    const p = readPick();
    if (!p) return;
    // Read after the first draw, so the server's page and the browser's match.
    /* eslint-disable react-hooks/set-state-in-effect */
    setPicked(p.plan);
    setExtra(p.credits);
    if (!info.interval) setBillingInterval(p.interval);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [info.interval]);
  const cur = info.own;
  // The trial is over and no plan was picked.
  const ended = cur.id === "free" && !cur.channels;
  const life = info.lifetime;
  const run = async (key: string, path: string, body?: object) => {
    setBusy(key);
    try {
      await toStripe(path, body);
    } catch {
      await tell("Couldn't open Stripe", "Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };
  const paid = info.plan !== "free" || !!life;
  const credits = info.credits && (cur.ai || ended || info.credits.waiting) ? <Credits info={info} paid={paid} busy={busy} run={run} /> : null;
  // Someone who pays comes here for credits; everyone else for a plan.
  return (
    <div className="flex flex-col gap-10">
      <Hero info={info} ended={ended} busy={busy} manage={() => run("portal", "/api/stripe/portal")} />
      {life ? <Lifetime plan={cur} used={life.used} /> : null}
      {paid ? credits : null}
      {/* A lifetime plan moves up on AppSumo. Our own plans are for people without one, or who pay for one too. */}
      {life && !info.paying ? null : <section aria-labelledby="plans-title" id="plans" className="flex scroll-mt-6 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="plans-title" className="text-[27px] leading-tight">
            {paid ? "Plans" : "Pick your plan"}
          </h3>
          <div className="flex items-center gap-2.5">
            <Badge tone="brand">Save 20% yearly</Badge>
            <Segmented
              size="sm"
              label="Billing period"
              value={interval}
              onChange={setBillingInterval}
              options={[
                { value: "month", label: "Monthly" },
                { value: "year", label: "Yearly" },
              ]}
            />
          </div>
        </div>
        <div className={`grid gap-px overflow-hidden rounded-lg bg-line shadow-card ${info.plans.length > 3 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
          {info.plans.map((p, i) => (
            <PlanBox key={p.id} info={info} p={p} below={info.plans[i - 1]} star={!info.paying && p.id === picked} interval={interval} extra={extra} setExtra={setExtra} busy={busy} run={run} />
          ))}
        </div>
      </section>}
      {paid ? null : credits}
      {info.history.length ? <History rows={info.history} /> : null}
    </div>
  );
}

/** Where they stand, in a few words: the plan or the trial, when it renews, and the way to change the card. */
function Hero({ info, ended, busy, manage }: { info: BillingInfo; ended: boolean; busy: string | null; manage: () => void }) {
  const days = `${info.trialDays} ${info.trialDays === 1 ? "day" : "days"}`;
  const [lead, rest] = ended ? ["Your trial has ended.", "Pick a plan to keep posting."] : info.trialDays > 0 ? [`${days} left`, `on your ${info.own.name} trial.`] : ["You're on", `${info.own.name}.`];
  return (
    <header data-field="" className="rise relative flex flex-col items-center gap-x-8 overflow-hidden rounded-lg bg-panel px-6 py-6 shadow-card sm:flex-row sm:py-3 sm:pr-6 sm:pl-9 [&>*]:relative">
      <span aria-hidden="true" className="absolute! inset-0 max-sm:hidden">
        <PixelField />
      </span>
      <div className="min-w-0 flex-1 max-sm:order-2 max-sm:text-center">
        {info.status === "past_due" ? (
          <div className="mb-3 flex max-sm:justify-center">
            <Badge tone="red">Payment due</Badge>
          </div>
        ) : null}
        <h2 className="text-[38px] leading-[1.1] text-balance">
          {info.paying ? <span className="text-muted">{lead}</span> : lead} {info.paying ? rest : <span className="text-muted">{rest}</span>}
        </h2>
        {info.paying && info.periodEnd ? (
          <p className="mt-2.5 text-[14px] text-muted">
            {info.interval === "year" ? "Yearly" : "Monthly"}, {info.status === "trialing" ? "free until" : "renews"} {fmtDate(info.periodEnd, { year: true })}
          </p>
        ) : null}
        {info.lifetime && !info.paying ? <p className="mt-2.5 text-[14px] text-muted">Yours for life</p> : null}
        {info.ready && info.canManage && info.paying ? (
          <Button variant="ghost" className="mt-5" disabled={!!busy} onClick={manage}>
            {busy === "portal" ? <Loader /> : <CreditCard />}
            Card and invoices
          </Button>
        ) : null}
      </div>
      <Hairline name={FIGURE[info.own.id]} walk="once" className="max-w-[170px] shrink-0 sm:max-w-[220px]" />
    </header>
  );
}

/** What a lifetime plan allows and how much is used, with the way to change it: on AppSumo, where it was bought. */
function Lifetime({ plan, used }: { plan: PlanCard; used: NonNullable<BillingInfo["lifetime"]>["used"] }) {
  const of = (n: number, max: number | null) => (max == null ? `${fmtNum(n)}, no limit` : `${fmtNum(n)} of ${fmtNum(max)}`);
  const rows = [
    { icon: <Send />, name: "Channels", value: of(used.channels, plan.channels) },
    ...(plan.xAccounts ? [{ icon: <NetworkLogo id="x" size={14} />, name: "X accounts", value: of(used.x, plan.xAccounts) }, { icon: <CalendarDays />, name: "X posts a month", value: fmtNum(plan.xPosts) }] : []),
    { icon: <Layers />, name: "Brands", value: of(used.brands, plan.brands) },
    { icon: <Users />, name: "People", value: of(used.people, plan.members) },
    { icon: <Picture />, name: "Storage", value: plan.storageGb == null ? sizeText(used.bytes) : `${sizeText(used.bytes)} of ${plan.storageGb} GB` },
  ];
  return (
    <section aria-labelledby="life-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="life-title" className="text-[27px] leading-tight">
          Your plan
        </h3>
        <LinkButton href="https://appsumo.com/account/products/" variant="ghost">
          Change on AppSumo
        </LinkButton>
      </div>
      <Panel className="overflow-hidden">
        {rows.map((r) => (
          <Row key={r.name} className="border-b border-line px-5 py-3 last:border-b-0" lead={<RowIcon>{r.icon}</RowIcon>} title={r.name}>
            <span className="font-mono text-[13px] text-body tabular-nums">{r.value}</span>
          </Row>
        ))}
      </Panel>
    </section>
  );
}

/** Where an AI app can post, for the logos on the first card. */
const NETWORKS: NetworkId[] = ["instagram", "tiktok", "facebook", "linkedin", "x", "threads", "pinterest", "bluesky", "discord", "telegram", "wordpress"];

/** What a plan has, as rows: the first card lists it all, and each one after it only what it adds. */
function has(p: PlanCard) {
  return [
    { key: "post", icon: <Send />, text: "Your AI posts everywhere", nets: true, on: p.ai },
    { key: "answer", icon: <MessageCircle />, text: "Answers your DMs and comments", on: p.ai },
    { key: "plan", icon: <CalendarDays />, text: "Unlimited posts", on: p.postsPerMonth == null },
    { key: "stats", icon: <ChartColumn />, text: "Analytics for your networks", on: true },
    { key: "bio", icon: <Link2 />, text: "Link in bio without our badge", on: p.bioBadgeOff },
    { key: "ok", icon: <BadgeCheck />, text: "Client approvals", on: p.approvals },
    { key: "reports", icon: <FileText />, text: "Reports by link, PDF and email", on: p.reports },
    { key: "logo", icon: <Picture />, text: "Your logo on reports", on: p.whiteLabel },
    { key: "limits", icon: <Gauge />, text: "A credit limit for each brand", on: p.brandLimits },
  ].filter((r) => r.on);
}

/** One plan: its price, the button, the accounts, the credits to add with minus and plus, and what comes with it. */
function PlanBox({ info, p, below, star, interval, extra, setExtra, busy, run }: { info: BillingInfo; p: PlanCard; below?: PlanCard; star: boolean; interval: "month" | "year"; extra: number; setExtra: (credits: number) => void; busy: string | null; run: (key: string, path: string, body?: object) => Promise<void> }) {
  const current = p.id === info.plan && info.paying;
  const higher = ORDER.indexOf(p.id) > ORDER.indexOf(info.plan);
  const get = info.ready && info.canManage && !current && higher;
  const before = new Set(below ? has(below).map((x) => x.key) : []);
  const at = PACKS.findIndex((x) => x.credits === extra);
  const pack = PACKS[at];
  const year = interval === "year";
  // Adding credits is part of picking a plan; people who pay already add them above.
  const adds = get && !info.paying;
  return (
    <div className={`flex flex-col bg-panel p-6 ${star ? "dash-l" : ""}`}>
      <div className="flex min-h-5 items-center justify-between gap-2">
        <span className="text-[15px]">{p.name}</span>
        {current ? <Badge>Current</Badge> : star ? <Badge tone="brand">{p.id === "pro" ? "Recommended" : "Your pick"}</Badge> : null}
      </div>
      <div className="mt-3 text-[46px] leading-none font-serif font-light tracking-[-0.03em] tabular-nums">
        ${fmtNum(year ? p.yearly / 12 : p.price)}
        <span className="font-sans text-[14px] font-normal tracking-normal text-muted"> / month</span>
      </div>
      <p className="mt-2 font-mono text-[12px] text-muted">
        {year ? `$${fmtNum(p.yearly)} billed yearly` : "Billed monthly"}
        {adds && pack ? <span className="font-medium text-ink"> + ${pack.price} once</span> : null}
      </p>
      {/* Already paying: Stripe's billing page changes the plan they have, so nobody ends up with two. */}
      {get ? (
        <Button
          variant={star ? "primary" : "ghost"}
          className="mt-4 w-full"
          disabled={!!busy}
          onClick={() => (info.paying ? run(p.id, "/api/stripe/portal") : run(p.id, "/api/stripe/checkout", { plan: p.id, interval, ...(pack ? { credits: pack.credits } : {}) }))}
        >
          {busy === p.id ? <Loader /> : null}
          {info.paying ? "Upgrade" : `Get ${p.name}`}
        </Button>
      ) : null}
      {get && !info.paying && info.firstCharge ? (
        <p className="mt-2 text-[13px] text-muted">
          You won&apos;t be charged {pack ? "for the plan " : ""}until {fmtDate(info.firstCharge, { year: true })}.{pack ? " Credits are charged today." : ""}
        </p>
      ) : null}
      <p className="mt-5">
        <span className="font-serif text-[21px] font-light tracking-[-0.02em]">{many(p.channels, "channel", "channels")}</span>
      </p>
      {adds ? (
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <span className="min-w-0 text-[14px] font-medium" aria-live="polite">
            {pack ? `${fmtNum(pack.credits)} AI credits` : "Add AI credits"}
            <span className="block text-[13px] font-normal text-muted">{pack ? `$${pack.price} once, rolls over` : "Pay as you go"}</span>
          </span>
          <Stepper label="credits" down={at < 0 || busy ? undefined : () => setExtra(PACKS[at - 1]?.credits ?? 0)} up={at >= PACKS.length - 1 || busy ? undefined : () => setExtra(PACKS[at + 1].credits)} />
        </div>
      ) : null}
      <p className="mt-4 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 border-y border-line py-3 text-[14px] text-body [&_svg]:size-3.5 [&_svg]:text-muted">
        <span className="flex items-center gap-1.5">
          <Users />
          {p.members === 1 ? "Just you" : many(p.members, "person", "people")}
        </span>
        <span className="flex items-center gap-1.5">
          <Layers />
          {many(p.brands, "brand", "brands")}
        </span>
      </p>
      {below ? <p className="mt-4 text-[14px]">Everything in {below.name}, plus:</p> : null}
      <ul className="mt-4 flex flex-col gap-3 text-[14px] text-body">
        {p.aiCredits ? (
          <Has icon={<Coins />}>{fmtNum(p.aiCredits)} credits/month</Has>
        ) : null}
        <Has icon={<NetworkLogo id="x" size={14} />}>
          {many(p.xAccounts, "X account", "X accounts")}, {fmtNum(p.xPosts)} X posts a month
        </Has>
        {has(p)
          .filter((x) => !before.has(x.key))
          .map((x) => (
            <Has key={x.key} icon={x.icon}>
              {x.text}
              {x.nets ? (
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {NETWORKS.map((n) => (
                    <NetworkLogo key={n} id={n} size={14} />
                  ))}
                </span>
              ) : null}
            </Has>
          ))}
      </ul>
    </div>
  );
}

/** One thing a plan has: its icon, a few words and a check. */
function Has({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[14px_minmax(0,1fr)_14px] gap-2.5 [&>svg]:mt-[3px] [&>svg]:size-3.5 [&>svg]:text-muted">
      {icon}
      <span className="min-w-0">{children}</span>
      <Check className="text-ink!" />
    </li>
  );
}

function Credits({ info, paid, busy, run }: { info: BillingInfo; paid: boolean; busy: string | null; run: (key: string, path: string, body?: object) => Promise<void> }) {
  const c = info.credits!;
  const router = useRouter();
  const [auto, setAuto] = useState(info.autoTopUp);
  const [saving, setSaving] = useState(false);
  const save = async (next: { pack: number | null; max: number }) => {
    const before = auto;
    setAuto(next);
    setSaving(true);
    const r = await saveAutoTopUp(next.pack, next.max);
    setSaving(false);
    if (r.error) {
      setAuto(before);
      await tell(r.error);
    } else router.refresh();
  };
  const trial = info.trialDays > 0;
  const buy = (paid || trial) && info.ready && info.canManage;
  const [pick, setPick] = useState<number>(FIRST_PACK.credits);
  const chosen = PACKS.find((p) => p.credits === pick) ?? FIRST_PACK;
  return (
    <section aria-labelledby="credits-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h3 id="credits-title" className="text-[27px] leading-tight">
            Credits for pictures, videos and voices
          </h3>
          <p className="mt-1 text-[14px] text-muted">FLUX, Kling, Veo, ElevenLabs and more: {info.engines} AI engines. Pay as you go, and unused credits roll over.</p>
        </div>
        {paid || trial || c.waiting ? (
          <p className="text-[14px] text-muted">
            <span className={`mr-1.5 text-[32px] leading-none font-serif font-light tracking-[-0.03em] tabular-nums ${c.left + c.waiting > 0 ? "text-ink" : "text-danger"}`}>{fmtNum(c.waiting || c.left)}</span>
            credits {c.waiting ? "waiting for you" : "left"}
            {c.refillAt ? `, refills ${fmtDate(c.refillAt)}` : ""}
          </p>
        ) : null}
      </div>
      <Panel className="overflow-hidden">
        <div className="grid items-center gap-x-8 gap-y-5 p-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Amounts name="pack" value={pick} onChange={setPick} disabled={!buy || !!busy} />
          <div className="flex flex-col gap-3">
            <p className="text-[38px] leading-none font-serif font-light tracking-[-0.03em] tabular-nums">
              {fmtNum(chosen.credits)}
              <span className="font-sans text-[14px] font-normal tracking-normal text-muted"> credits</span>
            </p>
            <Makes credits={chosen.credits} />
            {buy ? (
              <Button variant={trial ? "ghost" : "primary"} className="w-full" disabled={!!busy} onClick={() => void run("pack", "/api/stripe/credits", { credits: chosen.credits })}>
                {busy === "pack" ? <Loader /> : null}
                Buy {fmtNum(chosen.credits)} for ${fmtNum(chosen.price)}
              </Button>
            ) : null}
          </div>
        </div>
        <p className="px-5 pb-5 text-[13px] text-muted">{!buy ? (c.waiting ? "Pick a plan to use your credits." : "You can buy credits once you're on a plan.") : trial ? `Your trial comes with ${TRIAL_CREDITS} free. Credits you buy roll over each month, for up to 12 months, and need a plan after your trial.` : "Unused credits roll over to next month, for up to 12 months."}</p>
        {buy && paid ? (
          <Row
            className="border-t border-line px-5 py-3"
            lead={
              <RowIcon>
                <RefreshCw />
              </RowIcon>
            }
            title="Automatic top-up"
            sub="Buys more when you run low"
          >
            {saving ? <Loader /> : null}
            <span className="ml-1 flex">
              <Switch on={auto.pack != null} label="Automatic top-up" disabled={saving} onChange={(on) => save({ ...auto, pack: on ? (auto.pack ?? FIRST_PACK.credits) : null })} />
            </span>
          </Row>
        ) : null}
        {buy && paid && auto.pack != null ? (
          <div className="flex flex-wrap gap-2 px-5 pb-4 sm:pl-16">
            <Select size="sm" ariaLabel="Amount" className="w-44 max-sm:grow" disabled={saving} value={auto.pack} onChange={(v) => save({ ...auto, pack: v })} options={AUTO_PACKS.map((p) => ({ value: p.credits, label: `${fmtNum(p.credits)} for $${fmtNum(p.price)}` }))} />
            <Select
              size="sm"
              ariaLabel="Most a month"
              lead="Most a month"
              className="w-40 max-sm:grow"
              disabled={saving}
              value={auto.max}
              onChange={(v) => save({ ...auto, max: v })}
              options={Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))}
            />
          </div>
        ) : null}
      </Panel>
    </section>
  );
}

const HEAD = "border-b border-line text-left text-[13px] text-muted";
const TH = "h-10 px-4 font-medium whitespace-nowrap";
const TD = "px-4 py-2.5";
const FIRST = 10;

/** Where credits went, folded until someone asks: newest first, the first 10, then the rest on Show more. */
function History({ rows }: { rows: BillingInfo["history"] }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(false);
  const shown = all ? rows : rows.slice(0, FIRST);
  if (!open)
    return (
      <Button variant="plain" size="sm" className="self-center" aria-expanded={false} onClick={() => setOpen(true)}>
        Credit history
        <ChevronDown />
      </Button>
    );
  return (
    <Panel className="overflow-hidden">
      <CardHead label="Credit history" icon={<Coins />}>
        <LinkButton href="/api/credits/usage" variant="ghost" size="sm" aria-label="Download CSV">
          <Download size={14} />
          CSV
        </LinkButton>
      </CardHead>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[600px] text-[14px]">
          <thead>
            <tr className={HEAD}>
              <th className={TH}>Date</th>
              <th className={TH}>What</th>
              <th className={TH}>Model</th>
              <th className={TH}>Person</th>
              <th className={`${TH} text-right`}>Credits</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((h) => (
              <tr key={h.key} className="border-b border-line last:border-b-0 hover:bg-hover">
                <td className={`${TD} whitespace-nowrap text-muted`}>{fmtDate(h.at, { year: true })}</td>
                <td className={`${TD} wrap-break-word`}>{h.what}</td>
                <td className={`${TD} text-muted`}>{h.model ?? ""}</td>
                <td className={`${TD} wrap-anywhere text-muted`}>{h.person ?? ""}</td>
                <td className={`${TD} text-right tabular-nums ${h.credits > 0 ? "text-success" : "text-body"}`}>
                  {h.credits > 0 ? "+" : ""}
                  {fmtNum(h.credits)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > FIRST && !all ? (
        <div className="flex justify-center border-t border-line px-4 py-2.5">
          <Button variant="plain" size="sm" onClick={() => setAll(true)}>
            Show more
          </Button>
        </div>
      ) : null}
    </Panel>
  );
}
