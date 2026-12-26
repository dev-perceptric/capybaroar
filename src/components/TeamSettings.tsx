"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Ban, Gauge, Globe, Hash, Layers, Link2, Lock, Mail, Mic, Palette, Pencil, Plus, ShieldUser, Signature as SignatureIcon, Star, StarOff, Text, Trash2, Type, Unlink, UserPlus, X } from "lucide-react";
import { Avatar, Badge, Button, Checkbox, CopyButton, Dot, Empty, Field, IconButton, Input, PaneHead, Panel, Row, RowIcon, Rows, Switch, TextArea } from "./ui";
import { Modal } from "./Overlay";
import { HoverTip } from "./Floating";
import { MenuButton, MenuItem, MenuLine } from "./Menu";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { LockedRow, useLock } from "./Perks";
import { askConfirm, askText, tell } from "./Dialogs";
import type { Brand } from "@/lib/brands";
import { MAX_SIGNATURE_NAME, MAX_SIGNATURE_TEXT, type Signature } from "@/lib/signatureRules";
import { FONTS, type BrandStyle } from "@/lib/capy/styleRules";
import type { Invite, Member } from "@/lib/team";
import type { Role } from "@/lib/session";
import { fmtDate, fmtNum } from "@/lib/format";
import {
  addBrand,
  invite,
  newReviewLink,
  removeBrand,
  removeMemberFrom,
  removeReviewLink,
  saveApproval,
  saveBrandLimit,
  saveBrandName,
  saveMemberBrands,
  saveMemberRole,
  withdrawInvite,
  loadBrandKit,
  loadBrandStyle,
  readBrandStyleFor,
  clearBrandStyle,
  saveBrandKitFor,
  saveSignatureFor,
  saveDefaultSignature,
  removeSignatureFrom,
} from "@/app/(app)/settings/actions";

/** A brand row in Settings. creditsUsed and creditLimit are set when the plan has brand credit limits. */
export type TeamBrand = Brand & { channels: number; reviewLink: string | null; creditsUsed?: number; creditLimit?: number | null };

/** The Brands tab: each brand with its channels and review link. */
export type BrandsInfo = {
  brands: TeamBrand[];
  /** The plan has a credit limit for each brand: the Brands table shows Credits used and Credit limit. */
  creditLimits: boolean;
  /** Saved sign-offs for the composer (053), or null until that migration is in. */
  signatures: Signature[] | null;
};

/** The Members tab: who is in the workspace, open invites, and the brands to give people. */
export type MembersInfo = {
  me: string;
  mail: boolean;
  brands: Brand[];
  members: Member[];
  invites: Invite[];
};

const ROLES: { value: Role; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "client", label: "Client" },
];
const roleName = (r: Role) => (r === "owner" ? "Owner" : (ROLES.find((x) => x.value === r)?.label ?? r));

/** Runs a settings action, shows its error, then refreshes the page. */
function useRun() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string }>, failTitle: string) =>
    start(async () => {
      const r = await fn();
      if (r.error) await tell(failTitle, r.error);
      router.refresh();
    });
  return { run, busy };
}

export function BrandsSection({ team }: { team: BrandsInfo }) {
  const { run, busy } = useRun();
  const [kitFor, setKitFor] = useState<Brand | null>(null);
  const add = async () => {
    const name = await askText("New brand", { placeholder: "Brand name", ok: "Add" });
    if (name) run(() => addBrand(name), "Unable to add the brand");
  };
  const rename = async (b: Brand) => {
    const name = await askText("Rename brand", { initial: b.name });
    if (name && name !== b.name) run(() => saveBrandName(b.id, name), "Unable to rename the brand");
  };
  const del = async (b: Brand) => {
    if (await askConfirm(`Delete ${b.name}?`, { ok: "Delete", danger: true })) run(() => removeBrand(b.id), "Unable to delete the brand");
  };
  const revoke = async (b: Brand) => {
    if (await askConfirm(`Disable the review link for ${b.name}?`, { body: "The link will no longer work.", ok: "Disable", danger: true })) run(() => removeReviewLink(b.id), "Unable to disable the link");
  };
  const limit = async (b: TeamBrand) => {
    const now = b.creditLimit == null ? "" : String(b.creditLimit);
    const typed = await askText(`Monthly credit limit for ${b.name}`, { initial: now, placeholder: "No limit", ok: "Save", empty: true });
    if (typed == null || typed.trim() === now) return;
    const next = typed.trim() === "" ? null : Number(typed.trim());
    if (next != null && (!Number.isInteger(next) || next < 0)) return void tell("Enter a whole number of credits");
    run(() => saveBrandLimit(b.id, next), "Unable to save the limit");
  };
  const credits = team.creditLimits;
  const oneBrand = useLock("brands");
  const noApprovals = useLock("approvals");
  return (
    <>
      <PaneHead title="Brands">
        <Button variant="ghost" size="sm" aria-label="Add a brand" disabled={busy} onClick={oneBrand ? oneBrand.peek : add}>
          {oneBrand ? <Lock /> : <Plus />} Add
        </Button>
      </PaneHead>
      <Rows label="Brands">
        {team.brands.map((b) => (
          <Row
            key={b.id}
            lead={
              <RowIcon>
                <Dot tone={b.color} />
              </RowIcon>
            }
            title={b.name}
            sub={
              <span className="tabular-nums">
                {fmtNum(b.channels)} {b.channels === 1 ? "channel" : "channels"}
                {credits ? `, ${fmtNum(b.creditsUsed ?? 0)}${b.creditLimit != null ? ` of ${fmtNum(b.creditLimit)}` : ""} credits used` : ""}
              </span>
            }
          >
            {b.needs_approval ? (
              <span className="mr-1 flex">
                <Badge>Approval required</Badge>
              </span>
            ) : null}
            {b.reviewLink ? <CopyButton text={b.reviewLink} label="Copy review link" /> : null}
            <MenuButton label={`More for ${b.name}`} disabled={busy}>
              {/* On since a higher plan: it stays, so it can still be turned off. */}
              {noApprovals && !b.needs_approval ? (
                <MenuItem icon={<BadgeCheck />} hint={<Lock size={13} />} onClick={noApprovals.peek}>
                  Post approval
                </MenuItem>
              ) : (
                <MenuItem icon={<BadgeCheck />} checked={b.needs_approval} hint={b.needs_approval ? "On" : "Off"} onClick={() => run(() => saveApproval(b.id, !b.needs_approval), "Unable to save")}>
                  Post approval
                </MenuItem>
              )}
              {b.reviewLink ? (
                <MenuItem icon={<Unlink />} onClick={() => void revoke(b)}>
                  Disable review link
                </MenuItem>
              ) : (
                <MenuItem icon={<Link2 />} onClick={() => run(() => newReviewLink(b.id), "Unable to create the link")}>
                  Create review link
                </MenuItem>
              )}
              {credits ? (
                <MenuItem icon={<Gauge />} hint={b.creditLimit == null ? "None" : fmtNum(b.creditLimit)} onClick={() => void limit(b)}>
                  Credit limit
                </MenuItem>
              ) : null}
              <MenuItem icon={<Palette />} onClick={() => setKitFor(b)}>
                Brand kit
              </MenuItem>
              <MenuLine />
              <MenuItem icon={<Pencil />} onClick={() => void rename(b)}>
                Rename
              </MenuItem>
              <MenuItem icon={<Trash2 />} danger disabled={team.brands.length < 2} onClick={() => void del(b)}>
                Delete
              </MenuItem>
            </MenuButton>
          </Row>
        ))}
        <LockedRow perk="brandLimits" label="Brand credit limits" />
      </Rows>
      {kitFor ? <BrandKitModal brand={kitFor} onClose={() => setKitFor(null)} /> : null}
      {team.signatures ? <SignaturesSection signatures={team.signatures} brands={team.brands} /> : null}
    </>
  );
}

/** Saved sign-offs the composer adds to the end of a post: for one brand or the whole workspace, one default each. */
function SignaturesSection({ signatures, brands }: { signatures: Signature[]; brands: Brand[] }) {
  const { run, busy } = useRun();
  const [editing, setEditing] = useState<Signature | "new" | null>(null);
  const brandOf = (id: string | null) => brands.find((b) => b.id === id) ?? null;
  const del = async (s: Signature) => {
    if (await askConfirm(`Delete the signature ${s.name}?`, { body: "Existing posts will keep their text.", ok: "Delete", danger: true })) run(() => removeSignatureFrom(s.id), "Unable to delete the signature");
  };
  return (
    <section className="mt-2 flex flex-col gap-4">
      <PaneHead title="Signatures">
        <Button variant="ghost" size="sm" aria-label="Add a signature" disabled={busy} onClick={() => setEditing("new")}>
          <Plus /> Add
        </Button>
      </PaneHead>
      {signatures.length ? (
        <Rows label="Signatures">
          {signatures.map((s) => {
            const b = brandOf(s.brand_id);
            return (
              <Row
                key={s.id}
                lead={
                  <RowIcon>
                    <SignatureIcon />
                  </RowIcon>
                }
                title={s.name}
                sub={<span className="block truncate">{s.text}</span>}
              >
                <span className="mr-1 flex items-center gap-2 text-[12px] text-muted">
                  {s.is_default ? <Badge>Default</Badge> : null}
                  {b ? (
                    <>
                      <Dot tone={b.color} />
                      {b.name}
                    </>
                  ) : (
                    "All brands"
                  )}
                </span>
                <MenuButton label={`More for ${s.name}`} disabled={busy}>
                  <MenuItem icon={<Pencil />} onClick={() => setEditing(s)}>
                    Edit
                  </MenuItem>
                  <MenuItem icon={s.is_default ? <StarOff /> : <Star />} onClick={() => run(() => saveDefaultSignature(s.id, !s.is_default), "Unable to save")}>
                    {s.is_default ? "Remove as default" : "Set as default"}
                  </MenuItem>
                  <MenuItem icon={<Trash2 />} danger onClick={() => void del(s)}>
                    Delete
                  </MenuItem>
                </MenuButton>
              </Row>
            );
          })}
        </Rows>
      ) : (
        <Panel>
          <Empty small title="No signatures" />
        </Panel>
      )}
      {editing ? <SignatureModal signature={editing === "new" ? null : editing} brands={brands} onClose={() => setEditing(null)} /> : null}
    </section>
  );
}

/** Add or change a signature: its name, its brand (or all brands), its text and whether new posts start with it. */
function SignatureModal({ signature, brands, onClose }: { signature: Signature | null; brands: Brand[]; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(signature?.name ?? "");
  const [brandId, setBrandId] = useState(signature?.brand_id ?? "");
  const [text, setText] = useState(signature?.text ?? "");
  const [isDefault, setIsDefault] = useState(signature?.is_default ?? false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const save = () =>
    start(async () => {
      const r = await saveSignatureFor({ id: signature?.id, brandId: brandId || null, name, text, isDefault });
      if (r.error) return setError(r.error);
      router.refresh();
      onClose();
    });
  return (
    <Modal
      title={signature ? "Edit signature" : "New signature"}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={busy || !name.trim() || !text.trim()} onClick={save}>
            {busy ? <Loader /> : null}
            Save
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Name" icon={<Type />}>
          <Input value={name} maxLength={MAX_SIGNATURE_NAME} placeholder="Team sign-off" onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Brand" icon={<Layers />}>
          <Select<string>
            ariaLabel="Brand"
            value={brandId}
            onChange={setBrandId}
            options={[{ value: "", label: "All brands" }, ...brands.map((b) => ({ value: b.id, label: b.name, dot: `var(--color-tone-${b.color})` }))]}
          />
        </Field>
        <Field label="Text" icon={<Text />} aside={<span className="text-[12px] text-muted tabular-nums">{[...text].length} / {MAX_SIGNATURE_TEXT}</span>}>
          <TextArea rows={4} value={text} maxLength={MAX_SIGNATURE_TEXT} placeholder="Thanks for reading. The Crumb & Co team" onChange={(e) => setText(e.target.value)} />
        </Field>
        <Field label="Default for new posts" icon={<Star />} row>
          <Switch on={isDefault} label="Default for new posts" onChange={setIsDefault} />
        </Field>
        {error ? <p className="text-[12.5px] text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}

/** A brand's voice, words to avoid and hashtags: every AI that writes for the brand follows them. */
function BrandKitModal({ brand, onClose }: { brand: Brand; onClose: () => void }) {
  const [kit, setKit] = useState<{ voice: string; avoid: string; hashtags: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    loadBrandKit(brand.id).then(
      (k) => setKit({ voice: k.voice, avoid: k.avoid.join(", "), hashtags: k.hashtags.join(" ") }),
      () => setKit({ voice: "", avoid: "", hashtags: "" }),
    );
  }, [brand.id]);
  const save = () =>
    kit &&
    start(async () => {
      const r = await saveBrandKitFor(brand.id, { ...kit, hashtags: kit.hashtags.replace(/\s+/g, ",") });
      if (r.error) setError(r.error);
      else onClose();
    });
  return (
    <Modal
      title={`${brand.name} brand kit`}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!kit || busy} onClick={save}>
            {busy ? <Loader /> : null}
            Save
          </Button>
        </>
      }
    >
      {kit ? (
        <div className="flex flex-col gap-4">
          <Field label="Voice" icon={<Mic />}>
            <TextArea rows={4} value={kit.voice} maxLength={1500} placeholder="Warm and plain. Short sentences. We say we, never I." onChange={(e) => setKit({ ...kit, voice: e.target.value })} />
          </Field>
          <Field label="Excluded words" icon={<Ban />}>
            <Input value={kit.avoid} placeholder="cheap, guys, synergy" onChange={(e) => setKit({ ...kit, avoid: e.target.value })} />
          </Field>
          <Field label="Default hashtags" icon={<Hash />}>
            <Input value={kit.hashtags} placeholder="#crumbandco #sourdough" onChange={(e) => setKit({ ...kit, hashtags: e.target.value })} />
          </Field>
          <BrandLook brand={brand} />
          {error ? <p className="text-[12.5px] text-danger">{error}</p> : null}
        </div>
      ) : (
        <Loader />
      )}
    </Modal>
  );
}

/** The brand's look for CapyInfographic: read from its website, shown as colors, fonts and the logo. */
function BrandLook({ brand }: { brand: Brand }) {
  const [site, setSite] = useState("");
  const [style, setStyle] = useState<BrandStyle | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  useEffect(() => {
    loadBrandStyle(brand.id).then(
      (b) => {
        setSite(b.website ?? "");
        setStyle(b.style);
      },
      () => setStyle(null),
    );
  }, [brand.id]);
  const read = () =>
    start(async () => {
      setError("");
      const r = await readBrandStyleFor(brand.id, site.trim());
      if (r.error) setError(r.error);
      else setStyle(r.style ?? null);
    });
  const clear = () =>
    start(async () => {
      const r = await clearBrandStyle(brand.id);
      if (r.error) setError(r.error);
      else setStyle(null);
    });
  const swatches = style ? [style.bg, style.surface, style.ink, style.accent, style.accent2] : [];
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <Field label="Website style" icon={<Globe />}>
        <div className="flex flex-wrap items-center gap-2">
          <Input className="min-w-0 flex-1" value={site} placeholder="yourbrand.com" onChange={(e) => setSite(e.target.value)} />
          <Button variant="ghost" disabled={busy || !site.trim()} onClick={read}>
            {busy ? <Loader /> : null}
            {style ? "Refresh" : "Import"}
          </Button>
        </div>
      </Field>
      {style ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small data URL */}
          {style.logo ? <img src={style.logo} alt="" className="h-8 w-auto max-w-[120px] object-contain" /> : null}
          <div className="flex gap-1">
            {swatches.map((c, i) => (
              <span key={i} title={c} className="size-6 rounded-sm ring-1 ring-line" style={{ background: c }} />
            ))}
          </div>
          <span className="min-w-0 flex-1 text-[12.5px] text-muted">
            {FONTS[style.headFont].family}, {FONTS[style.bodyFont].family}
          </span>
          <Button variant="plain" size="sm" disabled={busy} onClick={clear}>
            Clear
          </Button>
        </div>
      ) : null}
      {error ? <p className="text-[12.5px] text-danger">{error}</p> : null}
    </div>
  );
}

export function MembersSection({ team }: { team: MembersInfo }) {
  const { run, busy } = useRun();
  const [inviting, setInviting] = useState(false);
  const justYou = useLock("team");
  const [access, setAccess] = useState<Member | null>(null);
  const remove = async (m: Member) => {
    if (await askConfirm(`Remove ${m.name}?`, { body: `${m.email} loses access to this workspace.`, ok: "Remove", danger: true })) run(() => removeMemberFrom(m.userId), "Unable to remove");
  };
  const withdraw = async (i: Invite) => {
    if (await askConfirm(`Withdraw the invite for ${i.email}?`, { ok: "Withdraw", danger: true })) run(() => withdrawInvite(i.id), "Unable to withdraw");
  };
  const many = team.brands.length > 1;
  /** The brands someone sees: nothing when it's all of them, the one brand's name, or "N brands" with the names on hover. */
  const brandsCell = (role: Role, ids: string[] | null) => {
    if (!many || role === "owner" || role === "admin" || ids === null) return null;
    const names = team.brands.filter((b) => ids.includes(b.id)).map((b) => b.name);
    return (
      <span tabIndex={0} className="mr-2 flex cursor-default items-center gap-1.5 rounded-xs text-[12px] text-muted outline-none focus-visible:shadow-focus">
        <Layers size={14} />
        {names.length === 1 ? names[0] : names.length ? `${names.length} brands` : "No brands"}
        {names.length > 1 ? <HoverTip text={names.join(", ")} wrap /> : null}
      </span>
    );
  };
  return (
    <>
      <PaneHead title="Members">
        <Button size="sm" onClick={justYou ? justYou.peek : () => setInviting(true)}>
          {justYou ? <Lock /> : <UserPlus />} Invite
        </Button>
      </PaneHead>
      <Rows label="Members">
        {team.members.map((m) => {
          const fixed = m.role === "owner" || m.userId === team.me;
          const scoped = many && (m.role === "editor" || m.role === "client");
          return (
            <Row
              key={m.userId}
              lead={<Avatar label={m.name} size={32} />}
              title={
                <>
                  {m.name}
                  {m.userId === team.me ? <span className="font-normal text-faint"> (you)</span> : null}
                </>
              }
              sub={<span className="block truncate">{m.email}</span>}
            >
              {brandsCell(m.role, m.brandIds)}
              {fixed ? <Badge>{roleName(m.role)}</Badge> : <Select size="sm" ariaLabel={`Role for ${m.name}`} className="w-28" value={m.role} disabled={busy} onChange={(v) => run(() => saveMemberRole(m.userId, v), "Unable to change the role")} options={ROLES} />}
              {fixed ? null : (
                <MenuButton label={`More for ${m.name}`} disabled={busy}>
                  {scoped ? (
                    <MenuItem icon={<Layers />} onClick={() => setAccess(m)}>
                      Brands
                    </MenuItem>
                  ) : null}
                  <MenuItem icon={<Trash2 />} danger onClick={() => void remove(m)}>
                    Remove
                  </MenuItem>
                </MenuButton>
              )}
            </Row>
          );
        })}
        {team.invites.map((i) => (
          <Row key={i.id} lead={<Avatar label={i.email} size={32} />} title={i.email} sub={i.expiresAt ? `Until ${fmtDate(i.expiresAt)}` : undefined}>
            {brandsCell(i.role, i.brandIds)}
            <span className="mr-1 flex gap-1.5">
              <Badge>{roleName(i.role)}</Badge>
              <Badge tone="yellow">Invited</Badge>
            </span>
            {i.link ? <CopyButton text={i.link} label="Copy invite link" /> : null}
            <IconButton label="Withdraw invite" align="end" disabled={busy} onClick={() => void withdraw(i)}>
              <X />
            </IconButton>
          </Row>
        ))}
      </Rows>
      {inviting ? <InviteDialog team={team} onClose={() => setInviting(false)} /> : null}
      {access ? <AccessDialog team={team} member={access} onClose={() => setAccess(null)} /> : null}
    </>
  );
}

/** Pick brands: every brand, or some. null means all. */
function BrandPicks({ brands, value, onChange }: { brands: Brand[]; value: string[] | null; onChange: (v: string[] | null) => void }) {
  const on = (id: string) => value === null || value.includes(id);
  return (
    <div className="flex flex-col rounded-lg bg-paper p-1 shadow-track">
      <label className="flex h-9 cursor-pointer items-center gap-2 rounded-sm px-2.5 text-[13px] font-medium hover:bg-hover">
        <Checkbox checked={value === null} onChange={(v) => onChange(v ? null : [])} />
        All brands
      </label>
      {brands.map((b) => (
        <label key={b.id} className="flex h-9 cursor-pointer items-center gap-2 rounded-sm px-2.5 text-[13px] hover:bg-hover">
          <Checkbox
            checked={on(b.id)}
            onChange={(v) => {
              const cur = value ?? brands.map((x) => x.id);
              const next = v ? [...new Set([...cur, b.id])] : cur.filter((x) => x !== b.id);
              onChange(next.length === brands.length ? null : next);
            }}
          />
          <Dot tone={b.color} />
          <span className="truncate">{b.name}</span>
        </label>
      ))}
    </div>
  );
}

function InviteDialog({ team, onClose }: { team: MembersInfo; onClose: () => void }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("editor");
  const [brands, setBrands] = useState<string[] | null>(team.brands.length > 1 ? [] : null);
  const [error, setError] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const noClients = !!useLock("approvals") && role === "client";
  const send = () =>
    start(async () => {
      setError("");
      const r = await invite(email, role, role === "admin" ? null : brands);
      if (r.error) return setError(r.error);
      router.refresh();
      if (r.emailed) onClose();
      else setLink(r.link ?? null);
    });
  if (link)
    return (
      <Modal
        title={`Invite link for ${email.trim()}`}
        onClose={onClose}
        footer={
          <Button type="button" onClick={onClose}>
            Done
          </Button>
        }
      >
        <div className="flex items-center gap-1.5">
          <Input readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Invite link" />
          <CopyButton text={link} label="Copy invite link" />
        </div>
      </Modal>
    );
  return (
    <Modal
      title="Workspace invite"
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="plain" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="invite-form" disabled={busy || noClients || !email.trim() || (role !== "admin" && brands !== null && !brands.length)}>
            {busy ? <Loader /> : null}
            Invite
          </Button>
        </>
      }
    >
      <form
        id="invite-form"
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Field label="Email" icon={<Mail />}>
          <Input type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" required />
        </Field>
        <Field label="Role" icon={<ShieldUser />}>
          <Select ariaLabel="Role" value={role} onChange={setRole} options={ROLES} />
        </Field>
        {noClients ? <LockedRow perk="approvals" label="Client approvals" className="rounded-lg bg-paper shadow-track" /> : null}
        {role !== "admin" && team.brands.length > 1 ? (
          <Field label="Brands" icon={<Layers />}>
            <BrandPicks brands={team.brands} value={brands} onChange={setBrands} />
          </Field>
        ) : null}
        {error ? <p className="text-[12px] text-danger">{error}</p> : null}
      </form>
    </Modal>
  );
}

function AccessDialog({ team, member, onClose }: { team: MembersInfo; member: Member; onClose: () => void }) {
  const router = useRouter();
  const [brands, setBrands] = useState<string[] | null>(member.brandIds);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const save = () =>
    start(async () => {
      const r = await saveMemberBrands(member.userId, brands);
      if (r.error) return setError(r.error);
      router.refresh();
      onClose();
    });
  return (
    <Modal
      title={`Brands for ${member.name}`}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="plain" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={busy || (brands !== null && !brands.length)} onClick={save}>
            {busy ? <Loader /> : null}
            Save
          </Button>
        </>
      }
    >
      <BrandPicks brands={team.brands} value={brands} onChange={setBrands} />
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
    </Modal>
  );
}
