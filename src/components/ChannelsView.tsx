"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Layers, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Badge, Button, ErrorNote, Field, Input, LinkButton, Row, Rows, Search } from "./ui";
import { MenuButton, MenuItem } from "./Menu";
import { Modal } from "./Overlay";
import { ChannelFace, NetworkLogo } from "./NetworkLogo";
import { askConfirm, tell } from "./Dialogs";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { OFFERED, networkOf, type NetworkId } from "@/lib/networks";
import type { Channel } from "@/lib/channels";
import type { ConnectGuide } from "@/lib/connectGuides";
import { connectWithForm, removeChannel, setChannelBrand } from "@/app/(app)/channels/actions";

type AskField = { key: string; label: string; placeholder?: string; secret?: boolean; optional?: boolean };

/**
 * How a network connects, the same dialog for every one: its steps, a button to the right page on the network, then
 * what it asks. "oauth" goes on to the network's sign-in with the fields; "form" connects here. `alt` is a form to use
 * instead of signing in (WordPress: an application password made by hand).
 */
export type Ask = { kind: "form" | "oauth"; fields: AskField[]; guide: ConnectGuide; alt?: AskField[] };

const connectHref = (n: NetworkId) => `/api/channels/${n}/connect`;

/** Connecting a network always opens its dialog. `start` opens one right away (?connect= from Welcome). */
function useConnect(asks: Record<string, Ask>, start: NetworkId | null = null) {
  const [asking, setAsking] = useState<NetworkId | null>(start && asks[start] ? start : null);
  const router = useRouter();
  const connect = (n: NetworkId) => {
    if (asks[n]) setAsking(n);
    else window.location.assign(connectHref(n));
  };
  const dialog =
    asking && asks[asking] ? (
      <AskDialog
        network={asking}
        ask={asks[asking]}
        onClose={() => setAsking(null)}
        onDone={() => {
          setAsking(null);
          router.refresh();
        }}
      />
    ) : null;
  return { connect, dialog };
}

/** Every offered network, the ones that can be connected now before the ones that are coming. */
const readyFirst = (ready: NetworkId[]) => [...OFFERED].sort((a, b) => Number(ready.includes(b.id)) - Number(ready.includes(a.id)));

/** The page's Add channel button: a dialog with every offered network and a search. */
export function AddChannel({ ready, asks }: { ready: NetworkId[]; asks: Record<string, Ask> }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const { connect, dialog } = useConnect(asks);
  const term = q.trim().toLowerCase();
  const all = readyFirst(ready);
  const shown = term ? all.filter((n) => n.name.toLowerCase().includes(term)) : all;
  const close = () => {
    setOpen(false);
    setQ("");
  };
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus /> <span className="max-sm:sr-only">Add channel</span>
      </Button>
      {open ? (
        <Modal title="Add channel" onClose={close}>
          <Search value={q} onChange={setQ} placeholder="Search" className="w-full" />
          {shown.length ? (
            <div className="-mx-5 -mb-5 max-h-[60vh] divide-y divide-line overflow-y-auto border-t border-line">
              {shown.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  aria-label={ready.includes(n.id) ? `Connect ${n.name}` : `${n.name}, soon`}
                  disabled={!ready.includes(n.id)}
                  onClick={() => {
                    close();
                    connect(n.id);
                  }}
                  className="group flex min-h-12 w-full items-center gap-3 px-5 py-2 text-left outline-none enabled:hover:bg-hover focus-visible:bg-hover"
                >
                  <NetworkLogo id={n.id} size={20} />
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{n.name}</span>
                  {ready.includes(n.id) ? <Plus size={16} className="text-muted group-hover:text-ink" /> : <Badge>Soon</Badge>}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[14px] text-muted">No matches</p>
          )}
        </Modal>
      ) : null}
      {dialog}
    </>
  );
}

export function ChannelsView({ channels, ready, asks, error, brands = [], start: open = null }: { channels: Channel[]; ready: NetworkId[]; asks: Record<string, Ask>; error: string | null; brands?: { id: string; name: string }[]; start?: NetworkId | null }) {
  const [brand, setBrand] = useState("all");
  const [moving, setMoving] = useState<Channel | null>(null);
  const [, start] = useTransition();
  const { connect, dialog } = useConnect(asks, open);
  // One brand picked in the sidebar leaves nothing to filter.
  const mixed = brands.length > 1 && new Set(channels.map((c) => c.brand_id)).size > 1;
  const brandName = (id: string | null) => brands.find((b) => b.id === id)?.name ?? "No brand";
  const del = async (c: Channel) => {
    if (!(await askConfirm(`Remove ${c.name}?`, { body: "Scheduled posts stop going to this channel.", ok: "Remove", danger: true }))) return;
    start(async () => {
      const r = await removeChannel(c.id);
      if (r.error) await tell("Couldn't remove the channel", r.error);
    });
  };
  const move = (c: Channel, brandId: string) =>
    start(async () => {
      const r = await setChannelBrand(c.id, brandId);
      if (r.error) await tell("Couldn't move the channel", r.error);
    });
  const shown = brand === "all" ? channels : brand === "none" ? channels.filter((c) => !c.brand_id) : channels.filter((c) => c.brand_id === brand);
  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col gap-8">
      {error ? <ErrorNote message={error} /> : null}
      {channels.length ? (
        <section className="flex flex-col gap-3">
          {mixed ? (
            <Select<string>
              rest="all"
              lead={<Layers />}
              ariaLabel="Brand"
              className="max-w-56"
              value={brand}
              onChange={setBrand}
              options={[{ value: "all", label: "All brands" }, ...brands.map((b) => ({ value: b.id, label: b.name })), { value: "none", label: "No brand" }]}
            />
          ) : null}
          {shown.length ? (
            <Rows label="Channels">
              {shown.map((c) => (
                <Row
                  key={c.id}
                  lead={<ChannelFace channel={c} size={32} badge={14} />}
                  title={
                    <>
                      {c.name}
                      <span className="sr-only">, {networkOf(c.network).name}</span>
                    </>
                  }
                  sub={<span className="block truncate">{c.username ? `@${c.username}` : networkOf(c.network).name}</span>}
                >
                  {mixed ? <span className="mr-2 hidden text-[13px] text-muted sm:block">{brandName(c.brand_id)}</span> : null}
                  {c.status === "reconnect" ? (
                    <Button variant="danger" size="sm" onClick={() => connect(c.network)}>
                      <RefreshCw /> Reconnect
                    </Button>
                  ) : null}
                  <MenuButton label={`More for ${c.name}`}>
                    {brands.length ? (
                      <MenuItem icon={<Layers />} onClick={() => setMoving(c)}>
                        Move to a brand
                      </MenuItem>
                    ) : null}
                    {c.status === "reconnect" ? null : (
                      <MenuItem icon={<RefreshCw />} onClick={() => connect(c.network)}>
                        Reconnect
                      </MenuItem>
                    )}
                    <MenuItem icon={<Trash2 />} danger onClick={() => void del(c)}>
                      Remove
                    </MenuItem>
                  </MenuButton>
                </Row>
              ))}
            </Rows>
          ) : (
            <p className="rounded-lg bg-panel px-4 py-6 text-center text-[14px] text-muted shadow-card">No matches</p>
          )}
        </section>
      ) : (
        <section className="flex flex-col items-start gap-5">
          <h2 className="text-[30px] leading-[1.15] text-balance">
            Connect a channel. <span className="text-muted">Post to it from the calendar.</span>
          </h2>
          <div className="w-full">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {readyFirst(ready).map((n) => {
                const on = ready.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    aria-label={on ? `Connect ${n.name}` : `${n.name}, soon`}
                    disabled={!on}
                    onClick={() => connect(n.id)}
                    className="group flex h-16 items-center gap-3 rounded-lg bg-panel px-4 text-left shadow-card transition-[box-shadow,scale] duration-[var(--duration-fast)] enabled:hover:shadow-hover enabled:active:scale-[0.98]"
                  >
                    <NetworkLogo id={n.id} size={22} />
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{n.name}</span>
                    {on ? <Plus size={16} className="text-muted group-hover:text-ink" /> : <Badge>Soon</Badge>}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}
      {moving ? (
        <Modal title={`Move ${moving.name}`} onClose={() => setMoving(null)}>
          <Field label="Brand" icon={<Layers />}>
            <Select
              ariaLabel="Brand"
              value={moving.brand_id ?? ""}
              placeholder="No brand"
              onChange={(v) => {
                move(moving, v);
                setMoving(null);
              }}
              options={brands.map((b) => ({ value: b.id, label: b.name }))}
            />
          </Field>
        </Modal>
      ) : null}
      {dialog}
    </div>
  );
}

function AskDialog({ network, ask, onClose, onDone }: { network: NetworkId; ask: Ask; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState("");
  const [manual, setManual] = useState(false);
  const [busy, start] = useTransition();
  const name = networkOf(network).name;
  const signIn = ask.kind === "oauth" && !manual;
  const fields = manual && ask.alt ? ask.alt : ask.fields;
  const submit = (form: FormData) => {
    const values = Object.fromEntries(fields.map((f) => [f.key, String(form.get(f.key) ?? "").trim()]));
    if (signIn) {
      window.location.assign(fields.length ? `${connectHref(network)}?${new URLSearchParams(values)}` : connectHref(network));
      return;
    }
    start(async () => {
      const r = await connectWithForm(network, values);
      if (r.error) setError(r.error);
      else onDone();
    });
  };
  return (
    <Modal title={`Connect ${name}`} onClose={onClose}>
      <form action={submit} className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <NetworkLogo id={network} size={28} />
          <ol className="flex min-w-0 flex-1 list-decimal flex-col gap-1.5 pl-4 text-[14px] text-body marker:text-muted">
            {(manual ? MANUAL_STEPS : ask.guide.steps).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
        {ask.guide.open && !signIn ? (
          <LinkButton href={ask.guide.open.href} external variant="ghost" size="sm" className="self-start">
            {ask.guide.open.label} <ExternalLink />
          </LinkButton>
        ) : null}
        {fields.map((f, i) => (
          <Field key={`${manual}-${f.key}`} label={f.label}>
            <Input name={f.key} type={f.secret ? "password" : "text"} placeholder={f.placeholder} required={!f.optional} autoComplete="off" autoFocus={i === 0} />
          </Field>
        ))}
        <ErrorNote message={error} />
        <div className="flex items-center justify-between gap-3">
          {ask.alt ? (
            <button type="button" className="text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline" onClick={() => setManual(!manual)}>
              {manual ? "Back to the easy way" : "Use an application password instead"}
            </button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={busy}>
            {busy ? <Loader /> : null}
            {signIn ? `Continue to ${name}` : "Connect"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** WordPress by hand, when its approval screen is off. */
const MANUAL_STEPS = ["In WordPress, open Users, Profile, Application Passwords.", "Type Capybaroar and click Add New Application Password.", "Paste it below with your site and username."];
