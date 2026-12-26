"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CalendarRange, ExternalLink, FileText, Image as ImageIcon, Layers, LayoutList, Mail, Palette, Pencil, Plus, Send, Trash2, Type, Users } from "lucide-react";
import { Button, Checkbox, CopyButton, Field, IconLink, Input, Page, Row, RowIcon, Rows, Segmented, TextArea } from "./ui";
import { Modal } from "./Overlay";
import { MenuButton, MenuItem } from "./Menu";
import { HoverTip } from "./Floating";
import { Picture } from "./BioBlocks";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { ToolIntro } from "./ToolIntro";
import { LockedRow } from "./Perks";
import { askConfirm, tell } from "./Dialogs";
import type { Brand } from "@/lib/brands";
import type { Report, ReportInput } from "@/lib/reports";
import { RANGES, SCHEDULES, SECTIONS, type SectionKey } from "@/lib/reportTimes";
import { fmtDate } from "@/lib/format";
import { removeReport, saveReportAction, sendNow } from "@/app/(app)/reports/actions";

type Image = { id: string; name: string; thumb: string };
type Props = { reports: Report[]; brands: Brand[]; brand: string | null; allBrands: boolean; whiteLabel: boolean; images: Image[] };

const DEFAULT_SECTIONS: SectionKey[] = ["summary", "growth", "top", "best", "formats", "channels"];
const ALL = "all";

export function ReportsView({ reports, brands, brand, allBrands, whiteLabel, images }: Props) {
  const [editing, setEditing] = useState<Report | "new" | null>(null);
  const [busy, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string }>, failTitle: string) =>
    start(async () => {
      const r = await fn();
      if (r.error) await tell(failTitle, r.error);
    });
  const del = async (r: Report) => {
    if (await askConfirm(`Delete ${r.name}?`, { body: "Its link will no longer work.", ok: "Delete", danger: true })) run(() => removeReport(r.id), "Unable to delete the report");
  };
  const brandOf = (id: string | null) => brands.find((b) => b.id === id) ?? null;
  const add = (
    <Button onClick={() => setEditing("new")}>
      <Plus /> New report
    </Button>
  );
  return (
    <Page icon={<FileText />} title="Reports" count={reports.length || undefined} actions={reports.length ? add : undefined}>
      {reports.length ? (
        <Rows label="Reports" className="mx-auto w-full max-w-[1320px]">
          {reports.map((r) => {
            const range = RANGES.find((x) => x.value === r.range)?.label;
            const emailed = r.schedule === "weekly" ? "Mondays, 9 AM" : r.schedule === "none" ? null : "1st of the month, 9 AM";
            return (
              <Row
                key={r.id}
                lead={
                  <RowIcon>
                    <FileText />
                  </RowIcon>
                }
                title={
                  <button type="button" onClick={() => setEditing(r)} className="max-w-full truncate text-left hover:underline hover:underline-offset-2">
                    {r.name}
                  </button>
                }
                sub={
                  <span className="block truncate">
                    {brandOf(r.brandId)?.name ?? "All brands"}, {range}
                  </span>
                }
              >
                {emailed ? (
                  <span tabIndex={0} className="mr-3 flex items-center gap-1.5 text-[12px] text-muted outline-none focus-visible:shadow-focus">
                    <CalendarClock size={14} />
                    {emailed}
                    <HoverTip text={r.lastSentAt ? `Last sent ${fmtDate(r.lastSentAt)}` : "Not sent"} />
                  </span>
                ) : null}
                {r.sendTo.length ? (
                  <span tabIndex={0} aria-label={`Goes to ${r.sendTo.join(", ")}`} className="mr-2 flex items-center gap-1.5 text-[12px] text-muted tabular-nums outline-none focus-visible:shadow-focus">
                    <Users size={14} />
                    {r.sendTo.length}
                    <HoverTip text={r.sendTo.join(", ")} wrap />
                  </span>
                ) : null}
                {r.url ? (
                  <>
                    <IconLink href={r.url} label="Open">
                      <ExternalLink />
                    </IconLink>
                    <CopyButton text={r.url} label="Copy link" />
                  </>
                ) : null}
                <MenuButton label={`More for ${r.name}`} disabled={busy}>
                  <MenuItem icon={<Send />} disabled={!r.sendTo.length} onClick={() => run(() => sendNow(r.id), "Unable to send the report")}>
                    Send now
                  </MenuItem>
                  <MenuItem icon={<Pencil />} onClick={() => setEditing(r)}>
                    Edit
                  </MenuItem>
                  <MenuItem icon={<Trash2 />} danger onClick={() => void del(r)}>
                    Delete
                  </MenuItem>
                </MenuButton>
              </Row>
            );
          })}
        </Rows>
      ) : (
        <ToolIntro figure="riffle" title="Performance reports" lead="Brand results as a shareable link or PDF, with optional weekly or monthly emails." action={add} />
      )}
      {editing ? (
        <ReportDialog
          report={editing === "new" ? null : editing}
          brands={brands}
          brand={brand}
          allBrands={allBrands}
          whiteLabel={whiteLabel}
          images={images}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Page>
  );
}

function ReportDialog({ report, brands, brand, allBrands, whiteLabel, images, onClose }: Omit<Props, "reports"> & { report: Report | null; onClose: () => void }) {
  const router = useRouter();
  const [draft, setDraft] = useState<ReportInput>(
    report ?? { name: "", brandId: allBrands ? null : brand, range: "30", sections: DEFAULT_SECTIONS, notes: "", schedule: "none", sendTo: [], logoMediaId: null, accent: null },
  );
  const [sendTo, setSendTo] = useState((report?.sendTo ?? []).join(", "));
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const set = <K extends keyof ReportInput>(k: K, v: ReportInput[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const toggle = (k: SectionKey, on: boolean) => set("sections", on ? [...new Set([...draft.sections, k])] : draft.sections.filter((x) => x !== k));
  const save = () =>
    start(async () => {
      setError("");
      const r = await saveReportAction(report?.id ?? null, { ...draft, sendTo: sendTo.split(/[\s,;]+/).filter(Boolean) });
      if (r.error) return setError(r.error);
      router.refresh();
      onClose();
    });
  const accent = draft.accent?.trim() ?? "";
  const [picking, setPicking] = useState<{ title: string; onPick: (id: string) => void } | null>(null);
  return (
    <>
      <Modal
        wide
        title={report ? "Edit report" : "New report"}
        onClose={onClose}
        footer={
          <>
            <Button type="button" variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="report-form" disabled={busy || !draft.name.trim() || !draft.sections.length}>
              {busy ? <Loader /> : null}
              Save
            </Button>
          </>
        }
      >
        <form
          id="report-form"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <Field label="Name" icon={<Type />}>
            <Input autoFocus value={draft.name} maxLength={80} onChange={(e) => set("name", e.target.value)} placeholder="Monthly performance" />
          </Field>
          {allBrands ? (
            <Field label="Brand" icon={<Layers />}>
              <Select
                ariaLabel="Brand"
                value={draft.brandId ?? ALL}
                onChange={(v) => set("brandId", v === ALL ? null : v)}
                options={[{ value: ALL, label: "All brands" }, ...brands.map((b) => ({ value: b.id, label: b.name }))]}
              />
            </Field>
          ) : null}
          <Field label="Period" icon={<CalendarRange />}>
            <div>
              <Segmented label="Period" value={draft.range} onChange={(v) => set("range", v)} options={RANGES} />
            </div>
          </Field>
          <Field label="Sections" icon={<LayoutList />}>
            <div className="grid gap-x-3 rounded-lg bg-paper px-1 py-1 shadow-track sm:grid-cols-2">
              {SECTIONS.map((s) => (
                <label key={s.key} className="flex h-9 cursor-pointer items-center gap-2 rounded-sm px-2.5 text-[13px] hover:bg-hover">
                  <Checkbox checked={draft.sections.includes(s.key)} onChange={(on) => toggle(s.key, on)} />
                  {s.label}
                </label>
              ))}
            </div>
          </Field>
          {draft.sections.includes("notes") ? (
            <Field label="Notes" icon={<FileText />}>
              <TextArea rows={4} maxLength={5000} value={draft.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
          ) : null}
          <Field label="Email schedule" icon={<CalendarClock />}>
            <div>
              <Segmented label="Email schedule" value={draft.schedule} onChange={(v) => set("schedule", v)} options={SCHEDULES} />
            </div>
          </Field>
          <Field label="Recipients" icon={<Mail />}>
            <Input value={sendTo} onChange={(e) => setSendTo(e.target.value)} placeholder="name@client.com, other@client.com" autoComplete="off" />
          </Field>
          {whiteLabel ? (
            <>
              <Field label="Logo" icon={<ImageIcon />}>
                <Picture id={draft.logoMediaId} images={images} title="Choose a logo" pick={(title, onPick) => setPicking({ title, onPick })} onChange={(id) => set("logoMediaId", id)} />
              </Field>
              <Field label="Color" icon={<Palette />}>
                <div className="flex items-center gap-2">
                  <span className="size-9 shrink-0 rounded-md bg-paper shadow-input" style={/^#[0-9a-fA-F]{6}$/.test(accent) ? { background: accent } : undefined} />
                  <Input value={draft.accent ?? ""} maxLength={7} onChange={(e) => set("accent", e.target.value || null)} placeholder="#1F6FEB" aria-label="Color" className="max-w-40" />
                </div>
              </Field>
            </>
          ) : (
            <LockedRow perk="whiteLabel" label="Custom logo and color" className="rounded-lg bg-paper shadow-track" />
          )}
          {error ? <p className="text-[12px] text-danger">{error}</p> : null}
        </form>
      </Modal>
      {picking ? (
        <Modal title={picking.title} onClose={() => setPicking(null)} wide>
          {images.length ? (
            <div className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto p-0.5 sm:grid-cols-4">
              {images.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-label={m.name}
                  onClick={() => {
                    picking.onPick(m.id);
                    setPicking(null);
                  }}
                  className="aspect-square overflow-hidden rounded-md bg-panel p-1 shadow-chip transition-shadow hover:shadow-pill"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.thumb} alt="" loading="lazy" className="size-full object-contain" />
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-muted">No pictures in the media library</p>
          )}
        </Modal>
      ) : null}
    </>
  );
}
