"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, KeyRound, Pencil, Plug, Plus, Sparkles, Trash2, X } from "lucide-react";
import { Button, CardHead, Field, IconButton, Input, LinkButton, Panel, Row, Switch, TextArea } from "./ui";
import { Modal } from "./Overlay";
import { MenuButton, MenuItem } from "./Menu";
import { Select } from "./Select";
import { ToolIntro } from "./ToolIntro";
import { Loader } from "./Loader";
import { ChannelFace, NetworkLogo } from "./NetworkLogo";
import { askConfirm, tell } from "./Dialogs";
import { creditGate } from "./creditGate";
import type { Channel } from "@/lib/channels";
import type { AutoReply } from "@/lib/autoReply";
import { MAX_FACTS, MAX_RULES, summaryOf } from "@/lib/autoReplyRules";
import { removeReplies, saveReplies, switchReplies } from "@/app/(app)/channels/replies/actions";

export function AutoRepliesView({ list, channels }: { list: AutoReply[]; channels: Channel[] }) {
  const [editing, setEditing] = useState<AutoReply | "new" | null>(null);
  const [, start] = useTransition();
  const router = useRouter();
  const byId = new Map(channels.map((c) => [c.id, c]));
  const rows = list.flatMap((r) => (byId.has(r.channelId) ? [{ r, c: byId.get(r.channelId)! }] : []));
  const free = channels.filter((c) => !list.some((r) => r.channelId === c.id));
  const toggle = (r: AutoReply, on: boolean) =>
    start(async () => {
      const done = await switchReplies(r.channelId, on);
      if (done.error) await tell("Couldn't change automatic replies", done.error);
    });
  const del = async (r: AutoReply, name: string) => {
    if (!(await askConfirm(`Remove automatic replies from ${name}?`, { body: "Replies it already sent stay.", ok: "Remove", danger: true }))) return;
    start(async () => {
      const done = await removeReplies(r.channelId);
      if (done.error) await tell("Couldn't remove automatic replies", done.error);
    });
  };
  return (
    <div className="mx-auto w-full max-w-[960px]">
      {rows.length ? (
        <Panel className="overflow-hidden">
          <CardHead label="Auto-replies" count={rows.length}>
            {free.length ? (
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus /> Add channel
              </Button>
            ) : null}
          </CardHead>
          <div className="divide-y divide-line">
            {rows.map(({ r, c }) => (
              <Row
                key={r.channelId}
                lead={<ChannelFace channel={c} />}
                title={c.name}
                sub={
                  <>
                    <span className="block truncate">{summaryOf(r)}</span>
                    {r.active && r.error ? <span className="block truncate text-danger">{r.error}</span> : null}
                  </>
                }
              >
                <span className="mx-1 flex">
                  <Switch on={r.active} label={`Automatic replies on ${c.name}`} onChange={(v) => toggle(r, v)} />
                </span>
                <MenuButton label={`More for ${c.name}`}>
                  <MenuItem icon={<Pencil />} onClick={() => setEditing(r)}>
                    Edit
                  </MenuItem>
                  <MenuItem icon={<Trash2 />} danger onClick={() => void del(r, c.name)}>
                    Remove
                  </MenuItem>
                </MenuButton>
              </Row>
            ))}
          </div>
        </Panel>
      ) : (
        <ToolIntro
          figure="relay"
          title="Answer comments automatically"
          lead="Your keywords or AI answer comments on Facebook, Instagram, Threads, Bluesky and Mastodon. Complaints and anything unclear wait for you in the Inbox."
          action={
            channels.length ? (
              <Button onClick={() => setEditing("new")}>
                <Plus /> Set up a channel
              </Button>
            ) : (
              <LinkButton href="/channels">Connect a channel</LinkButton>
            )
          }
        />
      )}
      {editing ? (
        <RepliesDialog
          current={editing === "new" ? null : editing}
          channels={editing === "new" ? free : channels.filter((c) => c.id === editing.channelId)}
          onClose={() => setEditing(null)}
          onDone={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      ) : null}
    </div>
  );
}

type Draft = { key: number; words: string; reply: string };

function RepliesDialog({ current, channels, onClose, onDone }: { current: AutoReply | null; channels: Channel[]; onClose: () => void; onDone: () => void }) {
  const [channel, setChannel] = useState(channels[0]?.id ?? "");
  const [rules, setRules] = useState<Draft[]>(() => (current ? current.rules.map((r, key) => ({ key, words: r.words.join(", "), reply: r.reply })) : [{ key: 0, words: "", reply: "" }]));
  const [ai, setAi] = useState(current?.ai ?? false);
  const [facts, setFacts] = useState(current?.facts ?? "");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const set = (key: number, p: Partial<Draft>) => setRules((all) => all.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const save = () =>
    start(async () => {
      setError("");
      const r = await saveReplies(channel, { rules: rules.map(({ words, reply }) => ({ words, reply })), ai, facts });
      if (!r.error) onDone();
      else if (!(await creditGate(r.error))) setError(r.error);
    });
  return (
    <Modal
      title={current ? `Automatic replies on ${channels[0]?.name ?? "this channel"}` : "Set up automatic replies"}
      onClose={onClose}
      footer={
        <Button onClick={save} disabled={busy || !channel}>
          {busy ? <Loader /> : null}
          {current ? "Save" : "Turn on"}
        </Button>
      }
    >
      {current ? null : (
        <Field label="Channel" icon={<Plug />}>
          <Select value={channel} onChange={setChannel} ariaLabel="Channel" options={channels.map((c) => ({ value: c.id, label: c.name, icon: <NetworkLogo id={c.network} size={14} /> }))} />
        </Field>
      )}
      <Field
        label="Keyword replies"
        icon={<KeyRound />}
        aside={
          rules.length < MAX_RULES ? (
            <Button variant="ghost" size="sm" onClick={() => setRules((all) => [...all, { key: Math.max(-1, ...all.map((r) => r.key)) + 1, words: "", reply: "" }])}>
              <Plus /> Add
            </Button>
          ) : null
        }
      >
        {rules.map((r, i) => (
          <div key={r.key} className={`flex flex-col gap-1.5 ${i ? "mt-3" : ""}`}>
            <div className="flex items-center gap-1">
              <Input value={r.words} onChange={(e) => set(r.key, { words: e.target.value })} placeholder="price, how much" aria-label={`Keywords ${i + 1}`} className="min-w-0 flex-1" />
              <IconButton label="Remove" align="end" onClick={() => setRules((all) => all.filter((x) => x.key !== r.key))}>
                <X size={16} />
              </IconButton>
            </div>
            <TextArea value={r.reply} onChange={(e) => set(r.key, { reply: e.target.value })} rows={2} placeholder="Plans start at $10 a month: example.com/pricing" aria-label={`Reply ${i + 1}`} />
          </div>
        ))}
      </Field>
      <Field label="AI answers" icon={<Sparkles />} aside={<Switch on={ai} label="AI answers" onChange={setAi} />}>
        {null}
      </Field>
      {ai ? (
        <Field label="Facts AI may use" icon={<BookOpen />}>
          <TextArea value={facts} onChange={(e) => setFacts(e.target.value)} rows={5} maxLength={MAX_FACTS} placeholder="Opening hours, prices, shipping, links" aria-label="Facts AI may use" />
        </Field>
      ) : null}
      {error ? (
        <p role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}
