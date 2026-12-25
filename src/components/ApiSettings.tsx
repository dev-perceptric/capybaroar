"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AppWindow, Bell, BookOpen, Handshake, KeyRound, Link2, Plus, Send, Trash2, Webhook } from "lucide-react";
import { Badge, Button, CardHead, Checkbox, CopyField, Empty, Field, IconButton, Input, LinkButton, PaneHead, Panel, Row, RowIcon, Rows, Switch, timeAgo } from "./ui";
import { HoverTip } from "./Floating";
import { MenuButton, MenuItem } from "./Menu";
import { Modal } from "./Overlay";
import { askConfirm, askText, tell } from "./Dialogs";
import { fmtDate } from "@/lib/format";
import { addWebhook, newApiKey, removeApiKey, removeConnectedApp, removeWebhook, saveWebhookOn, sendTestWebhook } from "@/app/(app)/settings/actions";
import { EVENTS } from "@/lib/api/events";

type Hook = { id: string; url: string; events: string[]; enabled: boolean; failures: number; last_status: number | null; last_error: string | null; last_delivered_at: string | null };
type App = { id: string; name: string; created_at: string; last_used_at: string | null };
export type ApiInfo = { base: string; docs: string; keys: { id: string; name: string; prefix: string; kind?: "member" | "partner"; created_at: string; last_used_at: string | null }[]; apps: App[]; hooks: Hook[] | null };

const EVENT_LABEL: Record<string, string> = {
  "post.published": "A post went out",
  "post.failed": "A post failed",
  "post.in_review": "A post waits for approval",
  "post.approved": "A post was approved",
  "post.rejected": "A post was sent back",
  "channel.reconnect": "A channel needs reconnecting",
};

/** Keys for the REST API and the MCP server. A key acts as the person who made it. */
export function ApiSection({ api }: { api: ApiInfo }) {
  const [busy, start] = useTransition();
  const [made, setMade] = useState<{ key: string; kind: "member" | "partner" } | null>(null);
  const mcp = `${api.base}/api/mcp`;
  const add = async (kind: "member" | "partner") => {
    const name = await askText(kind === "partner" ? "New partner key" : "New API key", { placeholder: kind === "partner" ? "Morning Telos" : "Claude, Cursor, our website", ok: "Make key" });
    if (!name) return;
    start(async () => {
      const r = await newApiKey(name, kind);
      if (r.error) await tell("Couldn't make the key", r.error);
      else if (r.key) setMade({ key: r.key, kind });
    });
  };
  const del = async (k: ApiInfo["keys"][number]) => {
    if (!(await askConfirm(`Delete ${k.name}?`, { body: "Apps using this key stop working.", ok: "Delete", danger: true }))) return;
    start(async () => {
      const r = await removeApiKey(k.id);
      if (r.error) await tell("Couldn't delete the key", r.error);
    });
  };
  return (
    <>
      <PaneHead title="API and MCP">
        <LinkButton href={api.docs} external variant="ghost" size="sm">
          <BookOpen /> Docs
        </LinkButton>
      </PaneHead>
      <Rows label="Addresses">
        <CopyField label="MCP server" value={mcp} />
        <CopyField label="REST API" value={`${api.base}/api/v1`} />
      </Rows>
      <Panel className="overflow-hidden">
        <CardHead label="Keys" icon={<KeyRound />} count={api.keys.length}>
          <MenuButton label="Add key" text="Add" icon={<Plus />} disabled={busy}>
            <MenuItem icon={<KeyRound />} onClick={() => void add("member")}>
              API key
            </MenuItem>
            <MenuItem icon={<Handshake />} onClick={() => void add("partner")}>
              Partner key
            </MenuItem>
          </MenuButton>
        </CardHead>
        {api.keys.length ? (
          <div className="divide-y divide-line">
            {api.keys.map((k) => (
              <Row
                key={k.id}
                lead={
                  <RowIcon>{k.kind === "partner" ? <Handshake /> : <KeyRound />}</RowIcon>
                }
                title={
                  k.kind === "partner" ? (
                    <span className="flex items-center gap-2">
                      {k.name} <Badge>Partner</Badge>
                    </span>
                  ) : (
                    k.name
                  )
                }
                sub={
                  <span className="block truncate">
                    <span className="font-mono">{k.prefix}…</span> {k.last_used_at ? `used ${timeAgo(k.last_used_at)}` : "not used yet"}
                  </span>
                }
              >
                <IconButton label="Delete key" align="end" onClick={() => del(k)} disabled={busy}>
                  <Trash2 />
                </IconButton>
              </Row>
            ))}
          </div>
        ) : (
          <Empty small figure="lockers" title="No keys yet" />
        )}
      </Panel>
      {api.apps.length ? <ConnectedApps apps={api.apps} /> : null}
      {api.hooks ? <Webhooks hooks={api.hooks} /> : null}
      {made ? (
        <Modal title="Your new key" wide onClose={() => setMade(null)} footer={<Button onClick={() => setMade(null)}>Done</Button>}>
          <p className="text-[13px] text-muted">It shows only once. Keep it somewhere safe.</p>
          {made.kind === "partner" ? (
            <Rows>
              <CopyField label="Partner key" value={made.key} />
              <CopyField label="Partner API" value={`${api.base}/api/partner`} />
            </Rows>
          ) : (
            <Rows>
              <CopyField label="Key" value={made.key} />
              <CopyField label="MCP link" value={`${mcp}/${made.key}`} />
              <CopyField label="Claude Code" value={`claude mcp add --transport http capybaroar ${mcp} --header "Authorization: Bearer ${made.key}"`} />
            </Rows>
          )}
        </Modal>
      ) : null}
    </>
  );
}

/** Apps connected with a sign-in (OAuth), like Claude's Capybaroar connector. Removing one signs it out at once. */
function ConnectedApps({ apps }: { apps: App[] }) {
  const [busy, start] = useTransition();
  const del = async (a: App) => {
    if (!(await askConfirm(`Remove ${a.name}?`, { body: "It stops working right away. You can connect it again later.", ok: "Remove", danger: true }))) return;
    start(async () => {
      const r = await removeConnectedApp(a.id);
      if (r.error) await tell("Couldn't remove the app", r.error);
    });
  };
  return (
    <Panel className="overflow-hidden">
      <CardHead label="Connected apps" icon={<AppWindow />} count={apps.length} />
      <div className="divide-y divide-line">
        {apps.map((a) => (
          <Row
            key={a.id}
            lead={
              <RowIcon>
                <AppWindow />
              </RowIcon>
            }
            title={a.name}
            sub={a.last_used_at ? `Used ${timeAgo(a.last_used_at)}` : `Connected ${fmtDate(a.created_at)}`}
          >
            <IconButton label="Remove app" align="end" onClick={() => del(a)} disabled={busy}>
              <Trash2 />
            </IconButton>
          </Row>
        ))}
      </div>
    </Panel>
  );
}

/** Webhooks: URLs told when posts go out, fail or wait for approval, and when a channel needs reconnecting. */
function Webhooks({ hooks }: { hooks: Hook[] }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<string[]>(["post.published", "post.failed"]);
  const [error, setError] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string }>, failTitle: string, done?: string) =>
    start(async () => {
      const r = await fn();
      if (r.error) await tell(failTitle, r.error);
      else if (done) await tell(done);
      router.refresh();
    });
  const add = () =>
    start(async () => {
      const r = await addWebhook(url, events);
      if (r.error) return setError(r.error);
      setAdding(false);
      setUrl("");
      setError("");
      setSecret(r.secret ?? null);
    });
  const del = async (h: Hook) => {
    if (await askConfirm("Delete this webhook?", { body: h.url, ok: "Delete", danger: true })) run(() => removeWebhook(h.id), "Couldn't delete the webhook");
  };
  const last = (h: Hook) =>
    h.last_error ? h.last_error : h.last_delivered_at ? `Answered ${h.last_status ?? 200}, ${timeAgo(h.last_delivered_at)}` : "Nothing sent yet";
  return (
    <Panel className="overflow-hidden">
      <CardHead label="Webhooks" icon={<Webhook />} count={hooks.length}>
        <Button variant="ghost" size="sm" aria-label="Add webhook" onClick={() => setAdding(true)} disabled={busy}>
          <Plus /> Add
        </Button>
      </CardHead>
      {hooks.length ? (
        <div className="divide-y divide-line">
          {hooks.map((h) => (
            <Row
              key={h.id}
              lead={
                <RowIcon danger={!!h.last_error}>
                  <Webhook />
                </RowIcon>
              }
              title={<span className="font-mono text-[12px]">{h.url}</span>}
              sub={<span className={`block truncate ${h.last_error ? "text-danger" : ""}`}>{last(h)}</span>}
            >
              <span tabIndex={0} aria-label={`Events: ${h.events.map((e) => EVENT_LABEL[e] ?? e).join(", ")}`} className="mr-2 flex cursor-default items-center gap-1.5 rounded-xs text-[12px] text-muted tabular-nums outline-none focus-visible:shadow-focus">
                <Bell size={14} />
                {h.events.length}
                <HoverTip text={h.events.map((e) => EVENT_LABEL[e] ?? e).join(", ")} wrap />
              </span>
              <span className="mx-1 flex">
                <Switch on={h.enabled} label={h.enabled ? "Turn off" : "Turn on"} disabled={busy} onChange={(on) => run(() => saveWebhookOn(h.id, on), "Couldn't change the webhook")} />
              </span>
              <MenuButton label="More for this webhook" disabled={busy}>
                <MenuItem icon={<Send />} onClick={() => run(() => sendTestWebhook(h.id), "Couldn't send the test", "Test sent")}>
                  Send a test
                </MenuItem>
                <MenuItem icon={<Trash2 />} danger onClick={() => void del(h)}>
                  Delete
                </MenuItem>
              </MenuButton>
            </Row>
          ))}
        </div>
      ) : (
        <Empty small figure="relay" title="No webhooks yet" />
      )}
      {adding ? (
        <Modal
          title="Add webhook"
          onClose={() => setAdding(false)}
          footer={
            <>
              <Button variant="plain" onClick={() => setAdding(false)}>
                Cancel
              </Button>
              <Button onClick={add} disabled={busy || !url.trim() || !events.length}>
                Add
              </Button>
            </>
          }
        >
          <Field label="URL" icon={<Link2 />}>
            <Input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" inputMode="url" />
          </Field>
          <Field label="Events" icon={<Bell />}>
            <div className="flex flex-col rounded-lg bg-paper p-1 shadow-track">
              {EVENTS.map((e) => (
                <label key={e} className="flex h-9 cursor-pointer items-center gap-2 rounded-sm px-2.5 text-[13px] hover:bg-hover">
                  <Checkbox checked={events.includes(e)} onChange={(on) => setEvents((x) => (on ? [...x, e] : x.filter((y) => y !== e)))} />
                  <span className="flex-1">{EVENT_LABEL[e]}</span>
                  <code className="font-mono text-[11px] text-faint">{e}</code>
                </label>
              ))}
            </div>
          </Field>
          {error ? <p className="text-[12px] text-danger">{error}</p> : null}
        </Modal>
      ) : null}
      {secret ? (
        <Modal title="Webhook added" onClose={() => setSecret(null)} footer={<Button onClick={() => setSecret(null)}>Done</Button>}>
          <p className="text-[13px] text-muted">The signing secret shows only once.</p>
          <Rows>
            <CopyField label="Secret" value={secret} />
          </Rows>
        </Modal>
      ) : null}
    </Panel>
  );
}
