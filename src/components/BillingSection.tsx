"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { Badge, Button, CardHead, LinkButton, PaneHead, Panel, Segmented, StatCards, Switch } from "./ui";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { tell } from "./Dialogs";
import { fmtDate, fmtNum } from "@/lib/format";
import { saveAutoTopUp } from "@/app/(app)/settings/actions";

type PlanId = "free" | "solo" | "creator" | "pro" | "agency";

export type PlanCard = { id: PlanId; name: string; price: number; yearly: number; members: number | null; brands: number | null; channels: number; postsPerMonth: number | null; ai: boolean; aiCredits: number; approvals: boolean; brandLimits: boolean; reports: boolean; whiteLabel: boolean; bioBadgeOff: boolean };

export type BillingInfo = {
  plan: PlanId;
  effective: PlanId;
  status: string | null;
  interval: "month" | "year" | null;
  trialDays: number;
  periodEnd: string | null;
  paying: boolean;
  ready: boolean;
  canManage: boolean;
  plans: PlanCard[];
  usage: { channels: number; posts: number; members: number; brands: number };
  credits: { planTotal: number; planLeft: number; bought: number; left: number; refillAt: string | null } | null;
  packs: { credits: number; price: number }[];
  autoTopUp: { pack: number | null; max: number };
  history: { key: string; at: string; what: string; model: string | null; person: string | null; credits: number }[];
};

const limit = (n: number | null) => (n == null ? "Unlimited" : fmtNum(n));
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
  const cur = info.plans.find((p) => p.id === info.effective)!;
  const run = async (key: string, path: string, body?: object) => {
    setBusy(key);
    try {
      await go(path, body);
    } finally {
      setBusy(null);
    }
  };
  const usage = [
    { label: "Brands", used: info.usage.brands, max: cur.brands },
    { label: "Channels", used: info.usage.channels, max: cur.channels as number | null },
    { label: "Posts this month", used: info.usage.posts, max: cur.postsPerMonth },
    { label: "Members", used: info.usage.members, max: cur.members },
  ];
  const next = ORDER[ORDER.indexOf(info.plan) + 1];
  const paid = info.effective !== "free" && info.plan !== "free";
  return (
    <>
      <PaneHead title="Billing" line="Your plan, credits and what this workspace uses">
        {info.ready && info.canManage && info.paying ? (
          <Button variant="ghost" size="sm" disabled={!!busy} onClick={() => run("portal", "/api/stripe/portal")}>
            {busy === "portal" ? <Loader /> : null}
            Manage billing
          </Button>
        ) : null}
      </PaneHead>
      {(info.paying && info.interval) || info.trialDays > 0 || info.status === "past_due" || (info.paying && info.periodEnd) ? (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          {info.paying && info.interval ? <Badge>{info.interval === "year" ? "Yearly" : "Monthly"}</Badge> : null}
          {info.trialDays > 0 ? <Badge tone="yellow">{cur.name} trial, {info.trialDays} {info.trialDays === 1 ? "day" : "days"} left</Badge> : null}
          {info.status === "past_due" ? <Badge tone="red">Payment due</Badge> : null}
          {info.paying && info.periodEnd ? <span className="text-muted">Renews {fmtDate(info.periodEnd, { year: true })}</span> : null}
        </div>
      ) : null}
      <StatCards
        cards={usage.map((u) => ({
          label: u.label,
          value: fmtNum(u.used),
          note: u.max == null ? "Unlimited" : `of ${limit(u.max)}`,
          tone: u.max != null && u.used >= u.max ? ("red" as const) : undefined,
        }))}
      />

      {info.credits && cur.ai ? <Credits info={info} paid={paid} busy={busy} run={run} /> : null}

      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em]">Plans</h3>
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
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {info.plans.map((p) => {
          const current = p.id === info.plan && (info.paying || p.id === "free");
          const higher = ORDER.indexOf(p.id) > ORDER.indexOf(info.plan);
          const primary = !info.paying && p.id === "pro";
          const price = interval === "year" ? p.yearly : p.price;
          return (
            <div key={p.id} className={`flex flex-col gap-3 rounded-lg bg-panel p-5 ${current ? "shadow-hover" : "shadow-card"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold tracking-[-0.01em]">{p.name}</span>
                {current ? <Badge>Current</Badge> : null}
              </div>
              <div className="text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
                ${fmtNum(price)}
                <span className="text-[12px] font-normal tracking-normal text-muted"> / {interval === "year" ? "year" : "month"}</span>
              </div>
              <ul className="flex flex-col gap-1.5 text-[12.5px] text-muted">
                <li>
                  {p.members == null ? "Unlimited members" : `${fmtNum(p.members)} ${p.members === 1 ? "member" : "members"}`}
                </li>
                <li>{p.brands == null ? "Unlimited brands" : `${fmtNum(p.brands)} ${p.brands === 1 ? "brand" : "brands"}`}</li>
                <li>{limit(p.channels)} channels</li>
                <li>{p.postsPerMonth == null ? "Unlimited posts" : `${fmtNum(p.postsPerMonth)} posts a month`}</li>
                <li>{p.ai ? `${fmtNum(p.aiCredits)} credits a month` : "No AI"}</li>
                {p.approvals ? <li>Approvals</li> : null}
                {p.brandLimits ? <li>Credit limits for each brand</li> : null}
                <li>{p.whiteLabel ? "Reports with your logo" : p.reports ? "Reports" : "No reports"}</li>
                <li>{p.bioBadgeOff ? "Link in bio without our badge" : "Link in bio"}</li>
              </ul>
              {info.ready && info.canManage && p.id !== "free" && !current && !info.paying && higher ? (
                <Button variant={primary ? "primary" : "ghost"} className="mt-auto w-full" disabled={!!busy} onClick={() => run(p.id, "/api/stripe/checkout", { plan: p.id, interval })}>
                  {busy === p.id ? <Loader /> : null}
                  Upgrade
                </Button>
              ) : null}
              {/* Already paying: Stripe's billing page changes the plan they have, so nobody ends up with two. */}
              {info.ready && info.canManage && info.paying && higher ? (
                <Button variant={p.id === next ? "primary" : "ghost"} className="mt-auto w-full" disabled={!!busy} onClick={() => run(p.id, "/api/stripe/portal")}>
                  {busy === p.id ? <Loader /> : null}
                  Upgrade
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>

      {info.history.length ? <History rows={info.history} /> : null}
    </>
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
  const buy = paid && info.ready && info.canManage;
  return (
    <>
      <StatCards
        cards={[
          { label: "Credits left", value: fmtNum(c.left), tone: c.left <= 0 ? ("red" as const) : undefined, note: "" },
          { label: "Plan credits", value: fmtNum(c.planLeft), note: c.refillAt ? `of ${fmtNum(c.planTotal)}, refills ${fmtDate(c.refillAt)}` : `of ${fmtNum(c.planTotal)}` },
          { label: "Bought credits", value: fmtNum(c.bought), note: "" },
        ]}
      />
      {buy ? (
        <Panel>
          <CardHead label="Buy credits" />
          <div className="flex flex-wrap gap-2 px-4 py-3">
            {info.packs.map((p) => (
              <Button key={p.credits} variant="ghost" size="sm" disabled={!!busy} onClick={() => run(`pack${p.credits}`, "/api/stripe/credits", { credits: p.credits })}>
                {busy === `pack${p.credits}` ? <Loader /> : null}
                {fmtNum(p.credits)} for ${fmtNum(p.price)}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
            <Switch on={auto.pack != null} label="Automatic top-up" disabled={saving} onChange={(on) => save({ ...auto, pack: on ? (auto.pack ?? info.packs[0].credits) : null })} />
            <span className="text-[13px]">Automatic top-up</span>
            {auto.pack != null ? (
              <>
                <Select size="sm" ariaLabel="Pack" className="w-52 max-w-full" disabled={saving} value={auto.pack} onChange={(v) => save({ ...auto, pack: v })} options={info.packs.map((p) => ({ value: p.credits, label: `${fmtNum(p.credits)} for $${fmtNum(p.price)}` }))} />
                <Select
                  size="sm"
                  ariaLabel="Most a month"
                  lead="Most a month"
                  className="w-44 max-w-full"
                  disabled={saving}
                  value={auto.max}
                  onChange={(v) => save({ ...auto, max: v })}
                  options={Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: String(i + 1) }))}
                />
              </>
            ) : null}
            {saving ? <Loader /> : null}
          </div>
        </Panel>
      ) : null}
    </>
  );
}

const HEAD = "border-b border-line text-left text-[12px] text-muted";
const TH = "h-10 px-4 font-medium whitespace-nowrap";
const TD = "px-4 py-2.5";
const FIRST = 10;

/** Where credits went, newest first: the first 10, then the rest on Show more. */
function History({ rows }: { rows: BillingInfo["history"] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, FIRST);
  return (
    <Panel className="overflow-hidden">
      <CardHead label="Credit history">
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
