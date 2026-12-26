"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Layers, Link2, ListPlus, Pencil, Plug, Plus, Rss, Trash2, Type, WandSparkles } from "lucide-react";
import { Button, CardHead, Chip, Field, Input, LinkButton, Panel, Row, RowIcon, Segmented, Switch, timeAgo } from "./ui";
import { Modal } from "./Overlay";
import { MenuButton, MenuItem } from "./Menu";
import { HoverTip } from "./Floating";
import { MultiSelect, Select } from "./Select";
import { ToolIntro } from "./ToolIntro";
import { Loader } from "./Loader";
import { NetworkLogo } from "./NetworkLogo";
import { askConfirm, tell } from "./Dialogs";
import { networkOf } from "@/lib/networks";
import type { Channel } from "@/lib/channels";
import type { FeedRow } from "@/lib/feeds";
import { createFeed, editFeed, removeFeed } from "@/app/(app)/channels/feeds/actions";

type Brand = { id: string; name: string };

export function FeedsView({ feeds, channels, brands, brandId }: { feeds: FeedRow[]; channels: Channel[]; brands: Brand[]; brandId: string | null }) {
  const [editing, setEditing] = useState<FeedRow | "new" | null>(null);
  const [, start] = useTransition();
  const router = useRouter();
  const byId = new Map(channels.map((c) => [c.id, c]));
  const toggle = (f: FeedRow, active: boolean) =>
    start(async () => {
      const r = await editFeed(f.id, { active });
      if (r.error) await tell("Unable to change the feed", r.error);
    });
  const del = async (f: FeedRow) => {
    if (!(await askConfirm(`Remove ${f.title || f.url}?`, { body: "Existing posts will remain on the calendar.", ok: "Remove", danger: true }))) return;
    start(async () => {
      const r = await removeFeed(f.id);
      if (r.error) await tell("Unable to remove the feed", r.error);
    });
  };
  const add = (size: "sm" | "md") => (
    <Button size={size} onClick={() => setEditing("new")} disabled={!channels.length}>
      <Plus /> Add feed
    </Button>
  );
  return (
    <div className="mx-auto w-full max-w-[1320px]">
      {feeds.length ? (
        <Panel className="overflow-hidden">
          <CardHead label="Feeds" count={feeds.length}>
            {add("sm")}
          </CardHead>
          <div className="divide-y divide-line">
            {feeds.map((f) => (
              <Row
                key={f.id}
                lead={
                  <RowIcon>
                    <Rss />
                  </RowIcon>
                }
                title={f.title || f.url}
                sub={
                  <>
                    <span className="block truncate">
                      {f.url}
                      {f.fetched_at ? `, ${timeAgo(f.fetched_at)}` : ""}
                    </span>
                    {f.error ? <span className="block truncate text-danger">{f.error}</span> : null}
                  </>
                }
              >
                <span className="mr-1 hidden items-center gap-1 sm:flex">
                  {f.channel_ids
                    .map((id) => byId.get(id))
                    .filter((c): c is Channel => !!c)
                    .slice(0, 5)
                    .map((c) => (
                      <span key={c.id} title={c.name} className="flex">
                        <NetworkLogo id={c.network} size={16} />
                      </span>
                    ))}
                </span>
                <span tabIndex={0} aria-label={f.mode === "queue" ? "New items added to the queue" : "New items saved as drafts"} className="mx-1 flex text-muted outline-none focus-visible:shadow-focus">
                  {f.mode === "queue" ? <ListPlus size={16} /> : <FileText size={16} />}
                  <HoverTip text={f.mode === "queue" ? "New items added to the queue" : "New items saved as drafts"} />
                </span>
                <span className="mx-1 flex">
                  <Switch on={f.active} label="Active" onChange={(v) => toggle(f, v)} />
                </span>
                <MenuButton label={`More for ${f.title || f.url}`}>
                  <MenuItem icon={<Pencil />} onClick={() => setEditing(f)}>
                    Edit
                  </MenuItem>
                  <MenuItem icon={<Trash2 />} danger onClick={() => void del(f)}>
                    Remove
                  </MenuItem>
                </MenuButton>
              </Row>
            ))}
          </div>
        </Panel>
      ) : (
        <ToolIntro figure="slow" title="RSS feeds" lead="New items from a blog or news feed, saved as drafts or queued posts every 30 minutes." action={channels.length ? add("md") : <LinkButton href="/channels">Connect a channel</LinkButton>} />
      )}
      {editing ? (
        <FeedDialog
          feed={editing === "new" ? null : editing}
          channels={channels}
          brands={brands}
          brandId={brandId}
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

function FeedDialog({ feed, channels, brands, brandId, onClose, onDone }: { feed: FeedRow | null; channels: Channel[]; brands: Brand[]; brandId: string | null; onClose: () => void; onDone: () => void }) {
  const [brand, setBrand] = useState(feed?.brand_id ?? brandId ?? brands[0]?.id ?? "");
  const [url, setUrl] = useState(feed?.url ?? "");
  const [picked, setPicked] = useState<string[]>(feed?.channel_ids ?? []);
  const [template, setTemplate] = useState(feed?.template ?? "{title} {link}");
  const [mode, setMode] = useState<"draft" | "queue">(feed?.mode ?? "draft");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const mine = channels.filter((c) => c.brand_id === brand && !networkOf(c.network).needsMedia);
  const save = () =>
    start(async () => {
      setError("");
      const channelIds = picked.filter((id) => mine.some((c) => c.id === id));
      const r = feed ? await editFeed(feed.id, { channelIds, template, mode }) : await createFeed(brand, { url, channelIds, template, mode });
      if (r.error) setError(r.error);
      else onDone();
    });
  return (
    <Modal
      title={feed ? "Edit feed" : "Add feed"}
      onClose={onClose}
      footer={
        <Button onClick={save} disabled={busy || (!feed && !url.trim())}>
          {busy ? <Loader /> : null}
          {feed ? "Save" : "Add feed"}
        </Button>
      }
    >
      {!feed && brands.length > 1 ? (
        <Field label="Brand" icon={<Layers />}>
          <Select value={brand} onChange={(v) => (setBrand(v), setPicked([]))} options={brands.map((b) => ({ value: b.id, label: b.name }))} />
        </Field>
      ) : null}
      <Field label="Feed URL" icon={<Link2 />}>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/feed" disabled={!!feed} autoFocus={!feed} inputMode="url" />
      </Field>
      <Field label="Channels" icon={<Plug />}>
        {mine.length ? (
          <MultiSelect<string> ariaLabel="Channels" noun={["channel", "channels"]} placeholder="Select channels" values={picked} onChange={setPicked} options={mine.map((c) => ({ value: c.id, label: c.name, icon: <NetworkLogo id={c.network} size={14} /> }))} />
        ) : (
          <span className="text-[12px] text-muted">No channels that accept text posts</span>
        )}
      </Field>
      <Field
        label="Template"
        icon={<Type />}
        aside={
          <span className="flex gap-1">
            {["{title}", "{link}", "{summary}"].map((t) => (
              <Chip key={t} size="sm" className="font-mono" onClick={() => setTemplate((v) => `${v}${v && !v.endsWith(" ") ? " " : ""}${t}`)}>
                {t}
              </Chip>
            ))}
          </span>
        }
      >
        <Input value={template} onChange={(e) => setTemplate(e.target.value)} />
      </Field>
      <Field label="New items" icon={<WandSparkles />}>
        <Segmented<"draft" | "queue">
          label="New items"
          value={mode}
          onChange={setMode}
          options={[
            { value: "draft", label: "Drafts", icon: <FileText /> },
            { value: "queue", label: "Add to queue", icon: <ListPlus /> },
          ]}
        />
      </Field>
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
    </Modal>
  );
}
