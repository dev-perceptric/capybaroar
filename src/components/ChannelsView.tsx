"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Badge, Button, ErrorNote, Field, IconButton, Input, LinkButton } from "./ui";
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
const TH = "h-10 px-4 font-medium";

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
        <Plus /> Add channel
      </Button>
      {open ? (
        <Modal title="Add channel" onClose={close}>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search" autoFocus />
          {shown.length ? (
            <div className="-mx-5 -mb-5 max-h-[60vh] divide-y divide-line overflow-y-auto border-t border-line">
              {shown.map((n) => (
                <div key={n.id} className="flex min-h-12 items-center gap-3 px-5 py-2">
                  <NetworkLogo id={n.id} size={20} />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{n.name}</span>
                  {ready.includes(n.id) ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        close();
                        connect(n.id);
                      }}
                    >
                      Connect
                    </Button>
                  ) : (
                    <Badge>Soon</Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-muted">No matches</p>
          )}
        </Modal>
      ) : null}
      {dialog}
    </>
  );
}

export function ChannelsView({ channels, ready, asks, error, brands = [], start: open = null }: { channels: Channel[]; ready: NetworkId[]; asks: Record<string, Ask>; error: string | null; brands?: { id: string; name: string }[]; start?: NetworkId | null }) {
  const [brand, setBrand] = useState("all");
  const [, start] = useTransition();
  const { connect, dialog } = useConnect(asks, open);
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
          {brands.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <Select<string>
                size="sm"
                lead="Brand"
                ariaLabel="Brand"
                className="w-56 max-w-full"
                value={brand}
                onChange={setBrand}
                options={[{ value: "all", label: "All" }, ...brands.map((b) => ({ value: b.id, label: b.name })), { value: "none", label: "No brand" }]}
              />
            </div>
          ) : null}
          <div className="relative overflow-x-auto rounded-lg bg-panel shadow-card">
            <table className="w-full min-w-[720px] text-[13px]">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-muted">
                  <th className={TH}>Channel</th>
                  <th className={TH}>Network</th>
                  {brands.length ? <th className={TH}>Brand</th> : null}
                  <th className={TH}>Status</th>
                  <th className="h-10 w-px px-2 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id} className="border-b border-line last:border-b-0 hover:bg-hover">
                    <td className="max-w-[300px] px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <ChannelFace channel={c} size={28} badge={12} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{c.name}</p>
                          {c.username ? <p className="truncate text-[12px] text-muted">@{c.username}</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <NetworkLogo id={c.network} size={14} />
                        {networkOf(c.network).name}
                      </span>
                    </td>
                    {brands.length ? (
                      <td className="px-4 py-2">
                        <Select size="sm" ariaLabel="Brand" className="w-40" value={c.brand_id ?? ""} placeholder="No brand" onChange={(v) => move(c, v)} options={brands.map((b) => ({ value: b.id, label: b.name }))} />
                      </td>
                    ) : null}
                    <td className="px-4 py-2.5">{c.status === "reconnect" ? <Badge tone="red">Reconnect</Badge> : <Badge tone="green">Active</Badge>}</td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center justify-end">
                        {c.status === "reconnect" ? (
                          <IconButton label="Reconnect" onClick={() => connect(c.network)}>
                            <RefreshCw />
                          </IconButton>
                        ) : null}
                        <IconButton label="Remove" align="end" onClick={() => del(c)}>
                          <Trash2 />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
                {!shown.length ? (
                  <tr>
                    <td colSpan={brands.length ? 5 : 4} className="px-4 py-6 text-center text-muted">
                      No matches
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <>
          <h2 className="text-[22px] leading-[1.15] font-medium tracking-[-0.025em] text-balance">
            Connect a channel. <span className="text-muted">Post to it from the calendar.</span>
          </h2>
          <section className="flex flex-col gap-2">
            <p className="label-mono">Add</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {readyFirst(ready).map((n) => {
                const on = ready.includes(n.id);
                return (
                  <div key={n.id} className="flex h-16 items-center gap-3 rounded-lg bg-panel px-4 shadow-card">
                    <NetworkLogo id={n.id} size={22} />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{n.name}</span>
                    {on ? (
                      <Button variant="ghost" size="sm" onClick={() => connect(n.id)}>
                        Connect
                      </Button>
                    ) : (
                      <Badge>Soon</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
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
          <ol className="flex min-w-0 flex-1 list-decimal flex-col gap-1.5 pl-4 text-[13px] text-body marker:text-muted">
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
            <button type="button" className="text-[12.5px] text-muted underline-offset-2 hover:text-ink hover:underline" onClick={() => setManual(!manual)}>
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
