"use client";

import { useState } from "react";
import { Clock, GitBranch, Plug, Tag, Text, Zap } from "lucide-react";
import { networkOf, type NetworkId } from "@/lib/networks";
import { LIMITS, TESTS, TRIGGERS, listensOn, onItem, splitKeywords, stepLabel, tightest, worksOn, type Body, type BranchTest, type Step, type Trigger, type TriggerKind, type WaitUnit } from "@/lib/automationRules";
import { Field, Input, TextArea } from "../ui";
import { MultiSelect, Select } from "../Select";
import { NetworkLogo } from "../NetworkLogo";
import { ENGAGEMENT_ICON, TRIGGER_ICON } from "./Flow";

// The settings of the trigger or of one step, in the side panel. They keep nothing themselves: every change goes to
// the draft. `typing` names the box, so a word typed is one undo.

export type Channel = { id: string; name: string; network: NetworkId; brand_id: string | null };
const small = (icon: React.ReactNode) => <span className="flex [&_svg]:size-3.5">{icon}</span>;
const Quiet = ({ children }: { children: React.ReactNode }) => <span className="text-[12px] text-muted tabular-nums">{children}</span>;

function Keywords({ value, optional = false, onChange }: { value: string[]; optional?: boolean; onChange: (v: string[]) => void }) {
  // The words as typed: "price, " keeps its comma while the next one is written.
  const [text, setText] = useState(value.join(", "));
  return (
    <Field label="Keywords" icon={<Tag />} aside={optional ? <Quiet>Optional</Quiet> : undefined}>
      <Input
        aria-label="Keywords"
        value={text}
        placeholder="price, how much"
        onChange={(e) => {
          setText(e.target.value);
          onChange(splitKeywords(e.target.value));
        }}
      />
    </Field>
  );
}

function Count({ label, icon, aside, value, max, onChange }: { label: string; icon: React.ReactNode; aside?: string; value: number; max: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  return (
    <Field label={label} icon={icon} aside={aside ? <Quiet>{aside}</Quiet> : undefined}>
      <Input
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        aria-label={label}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(Math.max(0, Math.min(max, Math.round(Number(e.target.value)) || 0)));
        }}
      />
    </Field>
  );
}

export function TriggerPanel({ trigger: t, channels, metaMessages, onChange }: { trigger: Trigger; channels: Channel[]; metaMessages: boolean; onChange: (t: Trigger, typing?: string) => void }) {
  const works = (kind: TriggerKind) => channels.filter((c) => listensOn(c.network, kind, metaMessages));
  const mine = works(t.kind);
  return (
    <>
      <Field label="Trigger" icon={<Zap />}>
        <Select<TriggerKind>
          ariaLabel="Trigger"
          value={t.kind}
          onChange={(kind) => onChange({ ...t, kind, channelIds: t.channelIds.filter((id) => works(kind).some((c) => c.id === id)) })}
          options={TRIGGERS.map((x) => ({ value: x.value, label: x.label, icon: small(TRIGGER_ICON[x.value]) }))}
        />
      </Field>
      <Field label="Channels" icon={<Plug />}>
        {mine.length ? (
          <MultiSelect<string> ariaLabel="Channels" noun={["channel", "channels"]} placeholder="Select channels" values={t.channelIds} onChange={(channelIds) => onChange({ ...t, channelIds })} options={mine.map((c) => ({ value: c.id, label: c.name, icon: <NetworkLogo id={c.network} size={14} /> }))} />
        ) : (
          <Quiet>No supported channels</Quiet>
        )}
      </Field>
      {onItem(t.kind) ? <Keywords optional value={t.keywords} onChange={(keywords) => onChange({ ...t, keywords }, "keywords")} /> : null}
      {t.kind === "engagement" ? <Count label="Engagements" icon={ENGAGEMENT_ICON} aside="Checked after 1 hour, 1, 7 and 30 days" value={t.count} max={LIMITS.count} onChange={(count) => onChange({ ...t, count }, "count")} /> : null}
    </>
  );
}

const UNITS: { value: WaitUnit; label: string }[] = [
  { value: "minutes", label: "Minutes" },
  { value: "hours", label: "Hours" },
  { value: "days", label: "Days" },
];

export function StepPanel({ step: s, body, networks, onChange }: { step: Step; body: Body; networks: NetworkId[]; onChange: (patch: Partial<Step>, typing?: string) => void }) {
  if (s.kind === "reply" || s.kind === "comment" || s.kind === "notify") {
    const label = s.kind === "reply" ? "Reply" : s.kind === "comment" ? "Comment" : "Message";
    const max = s.kind === "notify" ? null : (tightest(networks)?.limit ?? null);
    const used = [...s.text.trim()].length;
    return (
      <Field label={label} icon={<Text />} aside={max ? <span className={`text-[12px] tabular-nums ${used > max ? "text-danger" : "text-muted"}`}>{`${used.toLocaleString("en-US")} / ${max.toLocaleString("en-US")}`}</span> : undefined}>
        <TextArea aria-label={label} rows={6} maxLength={LIMITS.text} value={s.text} onChange={(e) => onChange({ text: e.target.value }, "text")} />
      </Field>
    );
  }
  if (s.kind === "wait")
    return (
      <>
        <Count label="Duration" icon={<Clock />} value={s.amount} max={1440} onChange={(amount) => onChange({ amount }, "amount")} />
        <Field label="Unit" icon={<Clock />}>
          <Select<WaitUnit> ariaLabel="Unit" value={s.unit} onChange={(unit) => onChange({ unit })} options={UNITS} />
        </Field>
      </>
    );
  if (s.kind === "branch")
    return (
      <>
        <Field label="Condition" icon={<GitBranch />}>
          <Select<BranchTest> ariaLabel="Condition" value={s.test} onChange={(test) => onChange({ test })} options={TESTS.filter((t) => t.fits(body.trigger.kind)).map((t) => ({ value: t.value, label: t.label }))} />
        </Field>
        {s.test === "keywords" ? <Keywords value={s.keywords} onChange={(keywords) => onChange({ keywords }, "keywords")} /> : null}
        {s.test === "engagement" ? <Count label="At least" icon={ENGAGEMENT_ICON} value={s.count} max={LIMITS.count} onChange={(count) => onChange({ count }, "count")} /> : null}
        {s.test === "network" ? (
          <Field label="Networks" icon={<Plug />}>
            {networks.length ? (
              <MultiSelect<string> ariaLabel="Networks" noun={["network", "networks"]} placeholder="Select networks" values={s.networks} onChange={(v) => onChange({ networks: v })} options={networks.map((n) => ({ value: n, label: networkOf(n).name, icon: <NetworkLogo id={n} size={14} /> }))} />
            ) : (
              <Quiet>Select channels in the trigger first</Quiet>
            )}
          </Field>
        ) : null}
      </>
    );
  const partly = s.kind === "like" || s.kind === "hide";
  return partly && networks.length ? (
    <>
      <Field label={stepLabel(s.kind)} icon={<Plug />}>
        <ul className="divide-y divide-line rounded-md shadow-card">
          {networks.map((n) => (
            <li key={n} className="flex min-h-10 items-center gap-2 px-3 text-[13px]">
              <NetworkLogo id={n} size={14} />
              <span className="min-w-0 flex-1">{networkOf(n).name}</span>
              <Quiet>{worksOn(n, s.kind) ? "Supported" : "Not supported"}</Quiet>
            </li>
          ))}
        </ul>
      </Field>
      {s.kind === "hide" && networks.some((n) => networkOf(n).inbox?.hideOnce) ? <p className="text-[12px] text-muted">YouTube removes hidden comments permanently.</p> : null}
    </>
  ) : null;
}
