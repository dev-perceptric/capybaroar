"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Backdrop, Button, LinkButton, Page } from "./ui";
import { Modal } from "./Overlay";
import { PixelField } from "./PixelField";
import { Hairline, PadlockMark } from "./Hairline";
import type { FigureName } from "./hairlineFigures";
import { perksLine, type LockedPerk, type PerkKey, type PlanAhead } from "@/lib/perks";
import type { PlanView } from "@/lib/billing";

// What the plans above this one add, shown locked. The layout gives every screen the same list (src/lib/perks.ts), so a
// lock chip can sit wherever the locked thing lives, and one click shows what it is without leaving the page. The
// server checks every limit itself; nothing here decides what someone may do.

const BILLING = "/settings?tab=billing";
export const MORE = "/more";

const FIGURE: Record<PerkKey, FigureName> = {
  ai: "settle",
  posts: "slow",
  badge: "phone",
  team: "hub",
  channels: "patch",
  credits: "stack",
  reports: "terrain",
  approvals: "loupe",
  brands: "lockers",
  whiteLabel: "laptop",
  brandLimits: "vault",
  allBrands: "cabinet",
};

type Perks = { plan: PlanView; canUpgrade: boolean; peek: (key: PerkKey) => void };
const NONE: Perks = { plan: { name: "", none: false, trial: false, ahead: [] }, canUpgrade: false, peek: () => {} };
const PerksContext = createContext<Perks>(NONE);

/** Gives every screen the locked list and draws the one peek dialog. `plan` is null when it couldn't be read: nothing
 *  shows as locked then, and the server still holds the limits. */
export function PerksProvider({ plan, canUpgrade, children }: { plan: PlanView | null; canUpgrade: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState<PerkKey | null>(null);
  const view = plan ?? NONE.plan;
  const perk = open ? find(view.ahead, open) : null;
  return (
    <PerksContext value={{ plan: view, canUpgrade, peek: setOpen }}>
      {children}
      {perk ? <Peek perk={perk} canUpgrade={canUpgrade} onClose={() => setOpen(null)} /> : null}
    </PerksContext>
  );
}

const find = (ahead: PlanAhead[], key: PerkKey) => ahead.flatMap((p) => p.perks).find((p) => p.key === key) ?? null;

export const usePerks = () => useContext(PerksContext);

/** The perk when this plan doesn't have it, else null; `peek` opens its dialog. */
export function useLock(key: PerkKey): { perk: LockedPerk; peek: () => void } | null {
  const { plan, peek } = usePerks();
  const perk = find(plan.ahead, key);
  return perk ? { perk, peek: () => peek(key) } : null;
}

/** A small lock with the plan's name, beside a locked thing. Opens its peek. Draws nothing when the plan has it. */
export function PlanLock({ perk: key }: { perk: PerkKey }) {
  const lock = useLock(key);
  if (!lock) return null;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`${lock.perk.title}, comes with ${lock.perk.planName}`}
      onClick={lock.peek}
      className="relative inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-panel pr-2.5 pl-2 text-[13px] leading-none font-medium text-ink shadow-chip transition-shadow duration-[var(--duration-fast)] hover:shadow-pill pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:content-['']"
    >
      <Lock size={12} className="text-muted" />
      {lock.perk.planName}
    </button>
  );
}

/** A locked setting's place in a form or a list: its name in gray, and the lock. */
export function LockedRow({ perk, label, className = "" }: { perk: PerkKey; label: string; className?: string }) {
  if (!useLock(perk)) return null;
  return (
    <div className={`flex min-h-12 items-center gap-3 px-4 py-2 text-[14px] ${className}`}>
      <span className="min-w-0 flex-1 text-muted">{label}</span>
      <PlanLock perk={perk} />
    </div>
  );
}

const priced = (p: { planName: string; price: number | null }) => (p.price == null ? `Comes with ${p.planName}` : `Comes with ${p.planName}, $${p.price} a month`);

function Peek({ perk, canUpgrade, onClose }: { perk: LockedPerk; canUpgrade: boolean; onClose: () => void }) {
  const router = useRouter();
  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  return (
    <Modal
      title={perk.title}
      onClose={onClose}
      footer={
        canUpgrade ? (
          <>
            <Button variant="plain" onClick={() => go(`${MORE}#${perk.plan}`)}>
              See all of {perk.planName}
            </Button>
            <Button onClick={() => go(BILLING)}>Upgrade</Button>
          </>
        ) : (
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        )
      }
    >
      <div className="relative overflow-hidden rounded-md bg-shell-deep">
        <PixelField kind="pan" />
        <Hairline name={FIGURE[perk.key]} className="relative mx-auto max-w-[320px]" />
      </div>
      <div>
        <p className="text-[14px] leading-relaxed text-body">{perk.lead}</p>
        <p className="mt-2 text-[13px] text-muted">{canUpgrade ? priced(perk) : `Comes with ${perk.planName}. An owner or admin can upgrade.`}</p>
      </div>
    </Modal>
  );
}

/** A whole tool the plan doesn't have: its figure, what it does and the way to it, where the tool would be. */
export function LockedTool({ perk, canUpgrade }: { perk: LockedPerk; canUpgrade: boolean }) {
  return (
    <section data-field="" className="relative flex min-h-[calc(100dvh-200px)] flex-col items-center justify-center px-6 py-12 text-center md:min-h-[calc(100dvh-117px)] [&>*]:relative">
      <Backdrop />
      <Hairline name={FIGURE[perk.key]} walk="loop" className="max-w-[380px]" />
      <h2 className="mt-4 max-w-md text-[33px] leading-[1.15] text-balance">{perk.title}</h2>
      <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-balance text-muted">{perk.lead}</p>
      {canUpgrade ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <LinkButton href={BILLING}>Upgrade</LinkButton>
          <LinkButton href={`${MORE}#${perk.plan}`} variant="ghost">
            See all of {perk.planName}
          </LinkButton>
        </div>
      ) : null}
      <p className="mt-4 flex items-center gap-1.5 text-[13px] text-muted">
        <Lock size={12} />
        {canUpgrade ? priced(perk) : `Comes with ${perk.planName}. An owner or admin can upgrade.`}
      </p>
    </section>
  );
}

/** The sidebar's way to More to try, for people who can change the plan. */
export function MoreCard() {
  const { plan, canUpgrade } = usePerks();
  if (!canUpgrade || !plan.ahead.length) return null;
  return (
    <Link href={MORE} className="group flex items-center gap-3 rounded-lg bg-panel py-2.5 pr-3 pl-3 shadow-outline transition-shadow duration-[var(--duration-fast)] hover:shadow-pill rail:hidden">
      <PadlockMark className="h-10 w-auto shrink-0" />
      <span className="min-w-0">
        <span className="block text-[14px] font-medium">More to try</span>
        <span className="block text-[12px] leading-snug text-pretty text-muted">{perksLine(plan.ahead)}</span>
      </span>
    </Link>
  );
}

/** More to try: every plan above this one with only what it adds, each thing drawn and locked. */
export function MoreView() {
  const { plan, canUpgrade } = usePerks();
  return (
    <Page title="More to try">
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-10 pb-10">
        <header data-field="" className="rise flex flex-col items-center gap-x-10 relative overflow-hidden rounded-lg bg-panel px-6 py-6 shadow-card sm:flex-row sm:py-2 sm:pr-4 sm:pl-10 [&>*]:relative">
            <span aria-hidden="true" className="absolute! inset-0 max-sm:hidden">
              <PixelField />
            </span>
          <div className="min-w-0 flex-1 max-sm:order-2 max-sm:text-center">
            <h2 className="text-[38px] leading-[1.1] text-balance">
              There&apos;s more here <span className="text-muted">when you&apos;re ready for it.</span>
            </h2>
            <p className="mt-3 max-w-md text-[14px] leading-relaxed text-muted max-sm:mx-auto">
              {plan.trial ? `Your trial includes everything in ${plan.name}. Here's what the plan above it adds.` : plan.none ? "Your trial has ended. Here's what each plan comes with, and your posts and channels are all still here." : `You're on ${plan.name}. Here's what each plan above it adds, and your posts and channels stay as they are when you move up.`}
            </p>
          </div>
          <Hairline name="padlock" className="max-w-[300px] shrink-0" />
        </header>
        {plan.ahead.map((p, i) => (
          <section key={p.id} id={p.id} aria-labelledby={`${p.id}-name`} className="scroll-mt-6">
            <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-3">
              <div className="min-w-0 flex-1">
                <h2 id={`${p.id}-name`} className="flex items-baseline gap-2 text-[27px] leading-tight">
                  {p.name}
                  {p.price == null ? null : <span className="font-sans text-[14px] font-normal tracking-normal text-muted tabular-nums">${p.price} a month</span>}
                </h2>
                <p className="mt-1 text-[14px] text-muted">{p.line}</p>
              </div>
              {canUpgrade ? (
                <LinkButton href={BILLING} variant={i === 0 ? "primary" : "ghost"}>
                  Upgrade to {p.name}
                </LinkButton>
              ) : null}
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {p.perks.map((k, j) => (
                <li key={k.key} className="rise relative flex flex-col overflow-hidden rounded-lg bg-panel shadow-card transition-shadow duration-[var(--duration-normal)] hover:shadow-hover" style={{ "--d": `${j * 40}ms` } as React.CSSProperties}>
                  <div className="relative overflow-hidden bg-shell-deep">
                    <PixelField kind="pan" />
                    <Hairline name={FIGURE[k.key]} className="relative mx-auto max-w-[280px]" />
                  </div>
                  <span className="absolute top-3.5 right-3.5 flex size-6 items-center justify-center rounded-[3px] bg-ink text-white">
                    <Lock size={12} aria-label="Locked" />
                  </span>
                  <div className="px-5 pt-4 pb-5">
                    <h3 className="text-[18px] leading-snug">{k.title}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-muted">{k.lead}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {canUpgrade ? null : <p className="text-center text-[14px] text-muted">An owner or admin can change the plan.</p>}
      </div>
    </Page>
  );
}
