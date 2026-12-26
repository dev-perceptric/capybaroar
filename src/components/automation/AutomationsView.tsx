"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, Zap } from "lucide-react";
import { Badge, Button, LinkButton, Page, Row, RowIcon, Rows, Switch, timeAgo, type Tone } from "../ui";
import { MenuBox, MenuButton, MenuItem } from "../Menu";
import { ToolIntro } from "../ToolIntro";
import { Loader } from "../Loader";
import { NetworkLogo } from "../NetworkLogo";
import { askConfirm, tell } from "../Dialogs";
import { stepCount, triggerWords, type Automation, type Status } from "@/lib/automationRules";
import { newAutomation, removeAutomation, switchAutomation } from "@/app/(app)/automations/actions";
import { TRIGGER_ICON } from "./Flow";
import type { Channel } from "./Panels";

type Brand = { id: string; name: string };
export const STATUS: Record<Status, [string, Tone]> = { draft: ["Draft", "gray"], live: ["Live", "green"], paused: ["Paused", "amber"] };

/** Every automation of the brand; opening one, or making one, opens its canvas. `brandId` is null on all brands. */
export function AutomationsView({ automations, channels, brands, brandId }: { automations: Automation[]; channels: Channel[]; brands: Brand[]; brandId: string | null }) {
  const [busy, start] = useTransition();
  const router = useRouter();
  const byId = new Map(channels.map((c) => [c.id, c]));
  const run = (what: string, fn: () => Promise<{ id?: string; error?: string }>, then?: (id: string) => void) =>
    start(async () => {
      const r = await fn();
      if (r.error) await tell(what, r.error);
      else if (r.id) then?.(r.id);
    });
  const make = (brand: string) => run("Unable to create the automation", () => newAutomation(brand), (id) => router.push(`/automations/${id}`));
  const del = async (a: Automation) => {
    if (await askConfirm(`Delete ${a.name}?`, { body: "Its runs will be deleted too. Replies already sent will remain.", ok: "Delete", danger: true })) run("Unable to delete the automation", () => removeAutomation(a.id));
  };
  const add = (header: boolean) => <NewButton brands={brands} brandId={brandId} busy={busy} header={header} onPick={make} />;
  const several = !brandId && brands.length > 1;
  return (
    <Page icon={<Zap />} title="Automations" count={automations.length || undefined} actions={automations.length ? add(true) : undefined}>
      <div className="mx-auto w-full max-w-[1320px]">
        {automations.length ? (
          <Rows label="Automations">
            {automations.map((a) => {
              const shown = a.live ?? a.body;
              const steps = stepCount(shown.steps);
              const brand = several ? brands.find((b) => b.id === a.brand_id)?.name : null;
              return (
                <Row
                  key={a.id}
                  className="relative transition-colors hover:bg-hover"
                  lead={<RowIcon>{TRIGGER_ICON[shown.trigger.kind]}</RowIcon>}
                  title={
                    // The whole row opens it; the switch and the menu sit above.
                    <Link href={`/automations/${a.id}`} className="after:absolute after:inset-0 after:content-['']">
                      {a.name}
                    </Link>
                  }
                  sub={
                    <>
                      <span className="block truncate">{[brand, triggerWords(shown.trigger), `${steps} ${steps === 1 ? "step" : "steps"}`].filter(Boolean).join(", ")}</span>
                      {a.error ? <span className="block truncate text-danger">{a.error}</span> : null}
                    </>
                  }
                >
                  <span className="mr-1 hidden items-center gap-1 sm:flex">
                    {[...new Set(shown.trigger.channelIds.map((id) => byId.get(id)?.network).filter((n) => !!n))].slice(0, 6).map((n) => (
                      <NetworkLogo key={n} id={n!} size={16} />
                    ))}
                  </span>
                  {a.runs ? (
                    <span className="mx-1 hidden text-[12px] whitespace-nowrap text-muted tabular-nums md:inline">
                      {a.runs.toLocaleString("en-US")} {a.runs === 1 ? "run" : "runs"}
                      {a.last_run_at ? `, ${timeAgo(a.last_run_at)}` : ""}
                    </span>
                  ) : null}
                  <Badge tone={STATUS[a.status][1]}>{STATUS[a.status][0]}</Badge>
                  <span className="relative ml-1 flex items-center gap-1">
                    {a.live ? <Switch on={a.status === "live"} label={`${a.name} is live`} disabled={busy} onChange={(on) => run("Unable to change the automation", () => switchAutomation(a.id, on))} /> : null}
                    <MenuButton label={`More for ${a.name}`} disabled={busy}>
                      <MenuItem icon={<Pencil />} onClick={() => router.push(`/automations/${a.id}`)}>
                        Edit
                      </MenuItem>
                      <MenuItem icon={<Trash2 />} danger onClick={() => void del(a)}>
                        Delete
                      </MenuItem>
                    </MenuButton>
                  </span>
                </Row>
              );
            })}
          </Rows>
        ) : (
          <ToolIntro figure="relay" title="Automations" lead="Automatic replies, comment moderation and follow-up comments." action={channels.length ? add(false) : <LinkButton href="/channels">Connect a channel</LinkButton>} />
        )}
      </div>
    </Page>
  );
}

/** Makes one in the open brand; on all brands it asks which. */
function NewButton({ brands, brandId, busy, header, onPick }: { brands: Brand[]; brandId: string | null; busy: boolean; header: boolean; onPick: (brand: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const only = brandId ?? (brands.length === 1 ? brands[0].id : null);
  return (
    <>
      <Button ref={ref} disabled={busy} aria-haspopup={only ? undefined : "menu"} onClick={() => (only ? onPick(only) : setOpen((o) => !o))}>
        {busy ? <Loader /> : <Plus />} <span className={header ? "max-sm:sr-only" : undefined}>New automation</span>
      </Button>
      {open ? (
        <MenuBox anchor={ref} label="Brand" onClose={() => setOpen(false)}>
          {brands.map((b) => (
            <MenuItem key={b.id} onClick={() => onPick(b.id)}>
              {b.name}
            </MenuItem>
          ))}
        </MenuBox>
      ) : null}
    </>
  );
}
