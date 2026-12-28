"use client";

import { useState, useTransition } from "react";
import { Button, Field, bareArea, boxClass } from "./ui";
import { SettingField, isSwitch, type LibraryFile } from "./SettingField";
import { Loader } from "./Loader";
import { ChannelFace } from "./NetworkLogo";
import { networkOf, textLength } from "@/lib/networks";
import type { Channel } from "@/lib/channels";
import type { PostRow, TargetRow } from "@/lib/posts";
import type { EditResult, LiveCopy } from "@/lib/editor";
import { editLive } from "@/app/(app)/calendar/actions";

type Draft = { text: string | null; settings: Record<string, string> };

/** Whether this channel's post can be changed on its network now. */
export const editableTarget = (t: TargetRow, c: Channel | undefined) => !!c && t.status === "published" && !t.deleted_at && !!networkOf(c.network).edit;

/** Changing a post that went out: each channel whose network allows it gets its text and the settings that can change.
 *  Typing updates the preview beside it. */
export function PublishedEdit({
  post,
  channels,
  drafts,
  live,
  library,
  onDraft,
  onCancel,
  onDone,
}: {
  post: PostRow;
  channels: Channel[];
  drafts: Record<string, Draft>;
  /** Each channel's post as the editor opened with it, by channel. Null while it loads. */
  live: Record<string, LiveCopy> | null;
  library: LibraryFile[] | null;
  onDraft: (channelId: string, d: Partial<Draft>) => void;
  onCancel: () => void;
  onDone: () => void;
}) {
  const chan = (t: TargetRow) => channels.find((c) => c.id === t.channel_id);
  const editable = post.post_targets.filter((t) => editableTarget(t, chan(t)));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const save = () =>
    start(async () => {
      setError("");
      setErrors({});
      const r = await editLive(
        post.id,
        editable.map((t) => ({ channelId: t.channel_id, text: drafts[t.channel_id]?.text ?? post.text, settings: drafts[t.channel_id]?.settings ?? {}, was: live?.[t.channel_id] ? { text: live[t.channel_id].text, settings: live[t.channel_id].settings } : undefined })),
      );
      if (r.error) return setError(r.error);
      const failed = (r.results ?? []).filter((x: EditResult) => x.result === "failed");
      if (failed.length) return setErrors(Object.fromEntries(failed.map((x) => [x.channelId, x.error ?? "Couldn't save"])));
      onDone();
    });

  if (!live) return <Loader />;
  return (
    <div className="flex flex-col gap-6">
      {editable.map((t) => {
        const c = chan(t)!;
        const n = networkOf(c.network);
        const d = drafts[t.channel_id] ?? { text: t.text, settings: t.settings ?? {} };
        const fields = (n.fields ?? []).filter((f) => n.edit!.settings.includes(f.key));
        const text = d.text ?? post.text;
        return (
          <section key={t.id} className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <ChannelFace channel={c} size={24} badge={11} />
              <span className="text-[14px] font-medium">{c.name}</span>
            </div>
            {[fields.filter((f) => !isSwitch(f)), fields.filter(isSwitch)].map((group, i) =>
              group.length ? (
                <div key={i} className={`grid grid-cols-1 sm:grid-cols-2 ${i ? "gap-x-8 gap-y-1" : "gap-4"}`}>
                  {group.map((f) => (
                    <div key={f.key} className={f.kind === "text" || f.kind === "tags" || f.kind === "textarea" ? "sm:col-span-2" : ""}>
                      <SettingField f={f} value={d.settings[f.key] ?? ""} library={library} keep onChange={(v) => onDraft(t.channel_id, { settings: { ...d.settings, [f.key]: v } })} />
                    </div>
                  ))}
                </div>
              ) : null,
            )}
            {n.edit!.text ? (
              <Field label="Text" aside={<span className={`text-[13px] tabular-nums ${textLength(n.id, text) > n.limit ? "text-danger" : "text-muted"}`}>{textLength(n.id, text)}/{n.limit}</span>}>
                <div className={boxClass}>
                  <textarea rows={8} aria-label={`Text for ${c.name}`} value={text} onChange={(e) => onDraft(t.channel_id, { text: e.target.value })} className={`${bareArea} resize-y text-[14px] leading-relaxed`} />
                </div>
              </Field>
            ) : null}
            {live?.[t.channel_id]?.error ? <p className="text-[13px] text-warning">Showing the last saved copy. {live[t.channel_id].error}</p> : null}
            {errors[t.channel_id] ? <p className="text-[13px] text-danger">{errors[t.channel_id]}</p> : null}
          </section>
        );
      })}
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
        {error ? <span className="mr-auto text-[13px] text-danger">{error}</span> : null}
        <Button variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={busy} onClick={save}>
          {busy ? <Loader /> : null}
          Save
        </Button>
      </div>
    </div>
  );
}
