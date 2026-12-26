"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AtSign, EyeOff, Heart, Layers, Mail, MessageCircle, MessageCircleReply, CheckCheck, Pencil, Plug, Plus, Play, Tag, Text, Trash2, Zap } from "lucide-react";
import { Button, ErrorNote, Field, Input, LinkButton, Page, Row, RowIcon, Rows, Switch, TextArea, timeAgo } from "./ui";
import { Modal } from "./Overlay";
import { MenuButton, MenuItem } from "./Menu";
import { MultiSelect, Select } from "./Select";
import { ToolIntro } from "./ToolIntro";
import { Loader } from "./Loader";
import { NetworkLogo } from "./NetworkLogo";
import { askConfirm, tell } from "./Dialogs";
import { networkOf, type NetworkId } from "@/lib/networks";
import { ACTION_LABEL, MAX_TEXT, TRIGGERS, actionText, actionsOf, hasText, splitKeywords, triggerText, worksOn, type Action, type Automation, type Trigger } from "@/lib/automationRules";
import { createAutomation, editAutomation, removeAutomation, toggleAutomation } from "@/app/(app)/automations/actions";

type Brand = { id: string; name: string };
type Channel = { id: string; name: string; network: NetworkId; brand_id: string | null };
type Props = { automations: Automation[]; channels: Channel[]; brands: Brand[]; brandId: string | null; metaMessages: boolean };

const TRIGGER_ICON: Record<Trigger, React.ReactNode> = { comment: <MessageCircle size={14} />, mention: <AtSign size={14} />, message: <Mail size={14} />, engagement: <Heart size={14} /> };
const ACTION_ICON: Record<Action, React.ReactNode> = { reply: <MessageCircleReply size={14} />, hide: <EyeOff size={14} />, done: <CheckCheck size={14} />, comment: <MessageCircle size={14} /> };

export function AutomationsView({ automations, channels, brands, brandId, metaMessages }: Props) {
  const [editing, setEditing] = useState<Automation | "new" | null>(null);
  const [busy, start] = useTransition();
  const router = useRouter();
  const byId = new Map(channels.map((c) => [c.id, c]));
  const run = (what: string, fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (r.error) await tell(what, r.error);
    });
  const del = async (a: Automation) => {
    if (await askConfirm("Delete this automation?", { body: "Replies already sent will remain.", ok: "Delete", danger: true })) run("Unable to delete the automation", () => removeAutomation(a.id));
  };
  const add = (header: boolean) => (
    <Button onClick={() => setEditing("new")}>
      <Plus /> <span className={header ? "max-sm:sr-only" : undefined}>New automation</span>
    </Button>
  );
  return (
    <Page icon={<Zap />} title="Automations" count={automations.length || undefined} actions={automations.length ? add(true) : undefined}>
      <div className="mx-auto w-full max-w-[1320px]">
        {automations.length ? (
          <Rows label="Automations">
            {automations.map((a) => (
              <Row
                key={a.id}
                lead={<RowIcon>{TRIGGER_ICON[a.trigger]}</RowIcon>}
                title={triggerText(a)}
                sub={
                  <>
                    <span className="block truncate">{actionText(a)}</span>
                    {a.error ? <span className="block truncate text-danger">{a.error}</span> : null}
                  </>
                }
              >
                <span className="mr-1 hidden items-center gap-1 sm:flex">
                  {a.channel_ids
                    .map((id) => byId.get(id))
                    .filter((c): c is Channel => !!c)
                    .slice(0, 5)
                    .map((c) => (
                      <span key={c.id} title={c.name} className="flex">
                        <NetworkLogo id={c.network} size={16} />
                      </span>
                    ))}
                </span>
                {a.runs ? (
                  <span className="mx-1 hidden text-[12px] whitespace-nowrap text-muted tabular-nums md:inline">
                    {a.runs.toLocaleString("en-US")} {a.runs === 1 ? "run" : "runs"}
                    {a.last_run_at ? `, ${timeAgo(a.last_run_at)}` : ""}
                  </span>
                ) : null}
                <span className="mx-1 flex">
                  <Switch on={a.active} label="Active" disabled={busy} onChange={(on) => run("Unable to change the automation", () => toggleAutomation(a.id, on))} />
                </span>
                <MenuButton label={`More for ${triggerText(a)}`} disabled={busy}>
                  <MenuItem icon={<Pencil />} onClick={() => setEditing(a)}>
                    Edit
                  </MenuItem>
                  <MenuItem icon={<Trash2 />} danger onClick={() => void del(a)}>
                    Delete
                  </MenuItem>
                </MenuButton>
              </Row>
            ))}
          </Rows>
        ) : (
          <ToolIntro figure="relay" title="Automations" lead="Automatic replies, comment moderation and follow-up comments." action={channels.length ? add(false) : <LinkButton href="/channels">Connect a channel</LinkButton>} />
        )}
      </div>
      {editing ? (
        <AutomationDialog
          automation={editing === "new" ? null : editing}
          channels={channels}
          brands={brands}
          brandId={brandId}
          metaMessages={metaMessages}
          onClose={() => setEditing(null)}
          onDone={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      ) : null}
    </Page>
  );
}

export function AutomationDialog({ automation: a, channels, brands, brandId, metaMessages, onClose, onDone }: Omit<Props, "automations"> & { automation: Automation | null; onClose: () => void; onDone: () => void }) {
  const [brand, setBrand] = useState(a?.brand_id ?? brandId ?? brands[0]?.id ?? "");
  const [trigger, setTrigger] = useState<Trigger>(a?.trigger ?? "comment");
  const [action, setAction] = useState<Action>(a?.action ?? "reply");
  const [keywords, setKeywords] = useState(a?.keywords.join(", ") ?? "");
  const [threshold, setThreshold] = useState(String(a?.threshold ?? 50));
  const [picked, setPicked] = useState<string[]>(a?.channel_ids ?? []);
  const [text, setText] = useState(a?.text ?? "");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const mine = channels.filter((c) => c.brand_id === brand && worksOn(c.network, trigger, action, metaMessages));
  const chosen = picked.filter((id) => mine.some((c) => c.id === id));
  const save = () =>
    start(async () => {
      setError("");
      const input = { trigger, action, keywords: splitKeywords(keywords), threshold: trigger === "engagement" ? Number(threshold) : null, channelIds: chosen, text };
      const r = a ? await editAutomation(a.id, input) : await createAutomation(brand, input);
      if (r.error) setError(r.error);
      else onDone();
    });
  return (
    <Modal
      title={a ? "Edit automation" : "New automation"}
      onClose={onClose}
      footer={
        <Button onClick={save} disabled={busy}>
          {busy ? <Loader /> : null}
          {a ? "Save" : "Create automation"}
        </Button>
      }
    >
      <ErrorNote message={error} />
      {!a && brands.length > 1 ? (
        <Field label="Brand" icon={<Layers />}>
          <Select ariaLabel="Brand" value={brand} onChange={setBrand} options={brands.map((b) => ({ value: b.id, label: b.name }))} />
        </Field>
      ) : null}
      <Field label="Trigger" icon={<Zap />}>
        <Select<Trigger>
          ariaLabel="Trigger"
          value={trigger}
          onChange={(t) => {
            setTrigger(t);
            if (!actionsOf(t).includes(action)) setAction(actionsOf(t)[0]);
          }}
          options={TRIGGERS.map((t) => ({ value: t.value, label: t.label, icon: TRIGGER_ICON[t.value] }))}
        />
      </Field>
      {trigger === "engagement" ? (
        <Field label="Engagements" icon={<Heart />} aside={<span className="text-[12px] text-muted">Checked after 1 hour, 1, 7 and 30 days</span>}>
          <Input type="number" inputMode="numeric" min={1} aria-label="Engagements" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
        </Field>
      ) : (
        <Field label="Keywords" icon={<Tag />} aside={action === "hide" ? undefined : <span className="text-[12px] text-muted">Optional</span>}>
          <Input aria-label="Keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder={action === "hide" ? "spam, scam" : "price, how much"} />
        </Field>
      )}
      <Field label="Action" icon={<Play />}>
        <Select<Action> ariaLabel="Action" value={action} onChange={setAction} options={actionsOf(trigger).map((x) => ({ value: x, label: ACTION_LABEL[x], icon: ACTION_ICON[x] }))} />
      </Field>
      <Field label="Channels" icon={<Plug />}>
        {mine.length ? (
          <MultiSelect<string> ariaLabel="Channels" noun={["channel", "channels"]} placeholder="Select channels" values={chosen} onChange={setPicked} options={mine.map((c) => ({ value: c.id, label: c.name, icon: <NetworkLogo id={c.network} size={14} /> }))} />
        ) : (
          <span className="text-[12px] text-muted">No supported channels</span>
        )}
      </Field>
      {action === "hide" && mine.some((c) => chosen.includes(c.id) && networkOf(c.network).inbox?.hideOnce) ? <p className="text-[12px] text-muted">YouTube removes hidden comments permanently.</p> : null}
      {hasText(action) ? (
        <Field label={action === "reply" ? "Reply" : "Comment"} icon={<Text />}>
          <TextArea aria-label={action === "reply" ? "Reply" : "Comment"} rows={3} maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      ) : null}
    </Modal>
  );
}
