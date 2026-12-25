"use client";

import { useRef, useState } from "react";
import { Check, FileUp, ImagePlus, X } from "lucide-react";
import { Button, Empty, Field, IconButton, Input, Switch, TextArea } from "./ui";
import { FieldIcon } from "./fieldIcons";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { Thumb } from "./MediaThumb";
import type { NetworkField } from "@/lib/networks";
import { captionCues, captionsProblem, tagsLength } from "@/lib/youtubeRules";

export type LibraryFile = { id: string; name: string; mime: string; thumb: string | null; tile?: string | null; alt: string | null };

/** How long a value is, the way its network counts it. */
export const fieldLength = (f: Pick<NetworkField, "kind">, value: string) => (f.kind === "tags" ? tagsLength(value) : [...value].length);

/** A setting with only on and off (or yes and no): it shows as a switch. */
export const isSwitch = (f: NetworkField) => f.kind === "select" && !!f.initial && !!f.options?.length && f.options.every((o) => ["on", "off", "yes", "no"].includes(o.value));

/** One of a network's settings: its switch, box, menu, picture or caption file. `keep`: a picked picture can change but not go. */
export function SettingField({ f, value, locked = false, library, keep = false, onChange }: { f: NetworkField; value: string; locked?: boolean; library: LibraryFile[] | null; keep?: boolean; onChange: (v: string) => void }) {
  const label = f.required ? `${f.label} *` : f.label;
  const icon = <FieldIcon k={f.key} />;
  if (isSwitch(f)) {
    const now = value || f.initial!;
    const to = (on: boolean) => f.options!.find((o) => ["on", "yes"].includes(o.value) === on)?.value;
    return (
      <div className="flex min-h-9 items-center gap-2 text-[13px]">
        <span className="flex shrink-0 text-muted [&_svg]:size-4">{icon}</span>
        <span className="min-w-0 flex-1 text-body">{f.label}</span>
        <Switch on={["on", "yes"].includes(now)} label={f.label} disabled={locked || f.options!.length < 2} onChange={(on) => onChange(to(on) ?? now)} />
      </div>
    );
  }
  if (f.kind === "select")
    return (
      <Field label={label} icon={icon}>
        <Select ariaLabel={f.label} value={value || (f.initial ?? "")} onChange={onChange} disabled={locked} placeholder="Choose" options={f.options ?? []} />
      </Field>
    );
  if (f.kind === "textarea")
    return (
      <Field label={label} icon={icon}>
        <TextArea aria-label={f.label} rows={2} value={value} readOnly={locked} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
      </Field>
    );
  if (f.kind === "cover") return <CoverField icon={icon} label={label} value={value} locked={locked} library={library} keep={keep} onChange={onChange} />;
  if (f.kind === "captions") return <CaptionsField icon={icon} label={label} value={value} locked={locked} onChange={onChange} />;
  const len = fieldLength(f, value);
  return (
    <Field label={label} icon={icon} aside={f.max ? <span className={`text-[12px] tabular-nums ${len > f.max ? "text-danger" : "text-muted"}`}>{len} / {f.max}</span> : null}>
      <Input aria-label={f.label} value={value} readOnly={locked} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

function CoverField({ label, icon, value, locked, library, keep, onChange }: { label: string; icon: React.ReactNode; value: string; locked: boolean; library: LibraryFile[] | null; keep: boolean; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const cover = library?.find((m) => m.id === value) ?? null;
  const pictures = library?.filter((m) => m.mime.startsWith("image/"));
  return (
    <Field label={label} icon={icon}>
      <div className="flex items-center gap-2">
        {cover ? <Thumb m={cover} small /> : null}
        {!locked ? (
          <>
            <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
              <ImagePlus />
              {cover ? "Change" : "Pick"}
            </Button>
            {cover && !keep ? (
              <IconButton label="Remove" onClick={() => onChange("")}>
                <X />
              </IconButton>
            ) : null}
          </>
        ) : null}
      </div>
      {open && !locked ? (
        <div className="rounded-lg bg-paper p-3 shadow-track">
          {!pictures ? (
            <Loader />
          ) : pictures.length ? (
            <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
              {pictures.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-label={m.name}
                  aria-pressed={m.id === value}
                  onClick={() => {
                    onChange(m.id);
                    setOpen(false);
                  }}
                  className="relative"
                >
                  <Thumb m={m} small />
                  {m.id === value ? (
                    <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-signal text-on-signal">
                      <Check size={12} />
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          ) : (
            <Empty small figure="drawer" title="No pictures in your library yet" />
          )}
        </div>
      ) : null}
    </Field>
  );
}

/** A caption file, read here and kept as text with the post. */
function CaptionsField({ label, icon, value, locked, onChange }: { label: string; icon: React.ReactNode; value: string; locked: boolean; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    const text = file.size > 1024 * 1024 ? null : await file.text().catch(() => null);
    const problem = text === null ? "Couldn't read that file. Use an SRT or VTT file." : captionsProblem(text);
    if (problem) return setError(problem);
    onChange(text!);
  };
  const cues = captionCues(value);
  return (
    <Field label={label} icon={icon}>
      <div className="flex flex-wrap items-center gap-2">
        {value ? (
          <span className="text-[13px] tabular-nums">
            {cues.toLocaleString("en-US")} caption{cues === 1 ? "" : "s"}
          </span>
        ) : null}
        {!locked ? (
          <>
            <Button variant="ghost" onClick={() => input.current?.click()}>
              <FileUp />
              {value ? "Change" : "SRT or VTT"}
            </Button>
            {value ? (
              <IconButton label="Remove" onClick={() => onChange("")}>
                <X />
              </IconButton>
            ) : null}
          </>
        ) : null}
        <input ref={input} type="file" aria-label="Caption file" accept=".srt,.vtt,text/vtt" className="hidden" onChange={(e) => void pick(e.target.files?.[0]).finally(() => (e.target.value = ""))} />
      </div>
      {error ? <p className="text-[12.5px] text-danger">{error}</p> : null}
    </Field>
  );
}
