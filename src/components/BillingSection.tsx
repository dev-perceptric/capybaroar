"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ChevronDown, Coins, CreditCard, Download, FileText, Gauge, Image as Picture, Layers, Plug, RefreshCw, Users, Video } from "lucide-react";
import { Badge, Button, CardHead, LinkButton, Panel, Row, RowIcon, Segmented, Switch, late } from "./ui";
import { Hairline } from "./Hairline";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { tell } from "./Dialogs";
import { fmtDate, fmtNum } from "@/lib/format";
import { saveAutoTopUp } from "@/app/(app)/settings/actions";

type PlanId = "free" | "solo" | "creator" | "pro" | "agency";

export type PlanCard = { id: PlanId; name: string; sold: boolean; price: number; yearly: number; members: number | null; brands: number | null; channels: number; postsPerMonth: number | null; ai: boolean; aiCredits: number; approvals: boolean; brandLimits: boolean; reports: boolean; whiteLabel: boolean; bioBadgeOff: boolean };

export type BillingInfo = {
  plan: PlanId;
  /** The plan whose limits apply now (a trial is Pro). */
  own: PlanCard;
  status: string | null;
  interval: "month" | "year" | null;
  trialDays: number;
  periodEnd: string | null;
  paying: boolean;
  ready: boolean;
  canManage: boolean;
  plans: PlanCard[];
  credits: { planTotal: number; planLeft: number; bought: number; left: number; waiting: number; refillAt: string | null } | null;
  /** Each package, with about how many everyday pictures or short videos it makes. */
  packs: { credits: number; price: number; pictures: number; videos: number }[];
  /** How many AI models the credits work with. */
  engines: number;
  autoTopUp: { pack: number | null; max: number };
  history: { key: string; at: string; what: string; model: string | null; person: string | null; credits: number }[];
};

const FIGURE: Record<PlanId, React.ComponentProps<typeof Hairline>["name"]> = { free: "loupe", solo: "phone", creator: "laptop", pro: "hub", agency: "lockers" };
const many = (n: number | null, one: string, more: string) => (n == null ? `Unlimited ${more}` : `${fmtNum(n)} ${n === 1 ? one : more}`);
const ORDER: PlanId[] = ["free", "solo", "creator", "pro", "agency"];

async function go(path: string, body?: object) {
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (data.url) window.location.assign(data.url);
  else await tell(data.error ?? "Something went wrong");
}

export function BillingSection({ info }: { info: BillingInfo }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [interval, setBillingInterval] = useState<"month" | "year">(info.interval ?? "month");
  const cur = info.own;
  // The trial is over and no plan was picked.
  const ended = cur.id === "free" && !cur.channels;
  const run = async (key: string, path: string, body?: object) => {
    setBusy(key);
    try {
      await go(path, body);
    } finally {
      setBusy(null);
    }
  };
  const paid = cur.id !== "free" && info.plan !== "free";
  const credits = info.credits && (cur.ai || ended || info.credits.waiting) ? <Credits info={info} paid={paid} busy={busy} run={run} /> : null;
  // Someone who pays comes here for credits; everyone else for a plan.
  return (
    <div className="flex flex-col gap-10">
      <Hero info={info} ended={ended} busy={busy} manage={() => run("portal", "/api/stripe/portal")} />
      {paid ? credits : null}
      <section aria-labelledby="plans-title" id="plans" className="flex scroll-mt-6 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="plans-title" className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">
            {paid ? "Plans" : "Pick your plan"}
          </h3>
          <div className="flex items-center gap-2.5">
            <Badge tone="yellow">Save 20% yearly</Badge>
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
        <div className={`grid gap-4 ${info.plans.length > 3 ? "sm:grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3"}`}>
          {info.plans.map((p, i) => {
            const current = p.id === info.plan && info.paying;
            const higher = ORDER.indexOf(p.id) > ORDER.indexOf(info.plan);
            const star = !info.paying && p.id === "pro";
            return (
              <div key={p.id} style={late(i)} className={`rise flex flex-col rounded-2xl p-5 ${star ? "bg-signal-pale shadow-picked" : "bg-panel shadow-card"}`}>
                <Hairline name={FIGURE[p.id]} className="mx-auto max-w-[170px] max-sm:hidden" />
                <div className="flex min-h-5 items-center sm:mt-2 justify-between gap-2">
                  <span className="text-[16px] font-semibold tracking-[-0.01em]">{p.name}</span>
                  {current ? <Badge>Current</Badge> : star ? <Badge tone="yellow">Recommended</Badge> : null}
                </div>
                <div className="mt-3 text-[36px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
                  ${fmtNum(interval === "year" ? p.yearly : p.price)}
                  <span className="text-[13px] font-normal tracking-normal text-muted"> / {interval === "year" ? "year" : "month"}</span>
                </div>
                <ul className="mt-5 mb-6 flex flex-col gap-2.5 text-[13px] text-body">
                  <Has icon={<Plug />}>
                    <span className="font-semibold text-ink">{many(p.channels, "channel", "channels")}</span>
                  </Has>
                  <Has icon={<Layers />}>{many(p.brands, "brand", "brands")}</Has>
                  <Has icon={<Users />}>{p.members === 1 ? "Just you" : many(p.members, "person", "people")}</Has>
                  {p.aiCredits ? <Has icon={<Coins />}>{fmtNum(p.aiCredits)} credits/month</Has> : null}
                  {p.approvals ? <Has icon={<BadgeCheck />}>Client approvals</Has> : null}
                  {p.reports ? <Has icon={<FileText />}>{p.whiteLabel ? "Branded reports" : "Reports"}</Has> : null}
                  {p.brandLimits ? <Has icon={<Gauge />}>Brand credit limits</Has> : null}
                </ul>
                {/* Already paying: Stripe's billing page changes the plan they have, so nobody ends up with two. */}
                {info.ready && info.canManage && !current && higher ? (
                  <Button
                    variant={star ? "primary" : "ghost"}
                    className="mt-auto w-full"
                    disabled={!!busy}
                    onClick={() => (info.paying ? run(p.id, "/api/stripe/portal") : run(p.id, "/api/stripe/checkout", { plan: p.id, interval }))}
                  >
                    {busy === p.id ? <Loader /> : null}
                    {info.paying ? "Upgrade" : `Get ${p.name}`}
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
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
    <header className="rise flex flex-col items-center gap-x-8 rounded-2xl bg-panel px-6 py-6 shadow-card sm:flex-row sm:py-3 sm:pr-6 sm:pl-9">
      <div className="min-w-0 flex-1 max-sm:order-2 max-sm:text-center">
        {info.status === "past_due" ? (
          <div className="mb-3 flex max-sm:justify-center">
            <Badge tone="red">Payment due</Badge>
          </div>
        ) : null}
        <h2 className="text-[30px] leading-[1.1] font-medium tracking-[-0.03em] text-balance">
          {info.paying ? <span className="text-muted">{lead}</span> : lead} {info.paying ? rest : <span className="text-muted">{rest}</span>}
        </h2>
        {info.paying && info.periodEnd ? (
          <p className="mt-2.5 text-[13px] text-muted">
            {info.interval === "year" ? "Yearly" : "Monthly"}, renews {fmtDate(info.periodEnd, { year: true })}
          </p>
        ) : null}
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

/** One thing a plan has: its icon and a few words. */
function Has({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted">
      {icon}
      <span className="min-w-0">{children}</span>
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
  const [pick, setPick] = useState(info.packs[1]?.credits ?? info.packs[0].credits);
  const chosen = info.packs.find((p) => p.credits === pick) ?? info.packs[0];
  const rate = info.packs[0].price / info.packs[0].credits;
  return (
    <section aria-labelledby="credits-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h3 id="credits-title" className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">
            Credits for pictures, videos and voices
          </h3>
          <p className="mt-1 text-[13px] text-muted">FLUX, Kling, Veo, ElevenLabs and more: {info.engines} AI engines, pay as you go.</p>
        </div>
        {paid || trial || c.waiting ? (
          <p className="text-[13px] text-muted">
            <span className={`mr-1.5 text-[24px] leading-none font-semibold tracking-[-0.03em] tabular-nums ${c.left + c.waiting > 0 ? "text-ink" : "text-danger"}`}>{fmtNum(c.waiting || c.left)}</span>
            credits {c.waiting ? "waiting for you" : "left"}
            {c.refillAt ? `, refills ${fmtDate(c.refillAt)}` : ""}
          </p>
        ) : null}
      </div>
      <Panel className="overflow-hidden">
        <fieldset disabled={!buy || !!busy} className="grid gap-3 p-5 sm:grid-cols-3">
          <legend className="sr-only">Pick a package</legend>
          {info.packs.map((p) => {
            const on = buy && p.credits === chosen.credits;
            const save = Math.round(100 - (100 * p.price) / (p.credits * rate));
            return (
              <label
                key={p.credits}
                className={`relative flex flex-col rounded-xl p-5 transition-[background-color,box-shadow] duration-[var(--duration-fast)] has-focus-visible:shadow-focus ${on ? "bg-signal-soft text-on-signal shadow-picked" : `bg-panel shadow-card ${buy ? "cursor-pointer hover:shadow-hover" : ""}`}`}
              >
                <input type="radio" name="pack" className="sr-only" checked={on} onChange={() => setPick(p.credits)} />
                <span className="flex min-h-5 items-center justify-between gap-2 text-[13px] font-medium">
                  {fmtNum(p.credits)} credits
                  {save > 0 ? <Badge tone={on ? "gray" : "yellow"}>Save {save}%</Badge> : null}
                </span>
                <span className="mt-3 text-[36px] leading-none font-semibold tracking-[-0.04em] tabular-nums">${fmtNum(p.price)}</span>
                <span className={`mt-4 flex flex-col gap-1.5 text-[13px] [&_svg]:size-3.5 [&_svg]:shrink-0 ${on ? "" : "text-muted"}`}>
                  <span className="flex items-center gap-2">
                    <Picture />
                    About {fmtNum(p.pictures)} pictures
                  </span>
                  <span className="flex items-center gap-2">
                    <Video />
                    or {fmtNum(p.videos)} short videos
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5">
          <p className="text-[13px] text-muted">{!buy ? (c.waiting ? "Pick a plan to use your credits." : "You can buy credits once you're on a plan.") : trial ? "Credits last 12 months. After your trial, you need a plan to use them." : "Credits last 12 months. Use them on any engine."}</p>
          {buy ? (
            <Button variant={trial ? "ghost" : "primary"} className="max-sm:w-full" disabled={!!busy} onClick={() => void run("pack", "/api/stripe/credits", { credits: chosen.credits })}>
              {busy === "pack" ? <Loader /> : null}
              Buy {fmtNum(chosen.credits)} for ${fmtNum(chosen.price)}
            </Button>
          ) : null}
        </div>
        {buy && paid ? (
          <Row
            className="border-t border-line px-5 py-3"
            lead={
              <RowIcon>
                <RefreshCw />
              </RowIcon>
            }
            title="Automatic top-up"
            sub="Buys a package when you run low"
          >
            {saving ? <Loader /> : null}
            <span className="ml-1 flex">
              <Switch on={auto.pack != null} label="Automatic top-up" disabled={saving} onChange={(on) => save({ ...auto, pack: on ? (auto.pack ?? info.packs[0].credits) : null })} />
            </span>
          </Row>
        ) : null}
        {buy && paid && auto.pack != null ? (
          <div className="flex flex-wrap gap-2 px-5 pb-4 sm:pl-16">
            <Select size="sm" ariaLabel="Package" className="w-44 max-sm:grow" disabled={saving} value={auto.pack} onChange={(v) => save({ ...auto, pack: v })} options={info.packs.map((p) => ({ value: p.credits, label: `${fmtNum(p.credits)} for $${fmtNum(p.price)}` }))} />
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

const HEAD = "border-b border-line text-left text-[12px] text-muted";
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
        <table className="w-full min-w-[600px] text-[13px]">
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
