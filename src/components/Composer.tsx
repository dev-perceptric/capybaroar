"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { CalendarClock, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, Crop, FilePen, Flag, History, ImagePlus, Images, Layers, ListPlus, Monitor, Pencil, Plus, Rocket, RotateCcw, Scissors, Send, Signature, SlidersHorizontal, Smartphone, Sparkles, Trash2, TrendingUp, TriangleAlert, Upload, X } from "lucide-react";
import { Badge, Button, Chip, Empty, IconButton, LinkButton, Panel, Photo, Segmented, bareArea, boxClass, inputLook, Meter } from "./ui";
import { MultiSelect, Select } from "./Select";
import { UnsureNotice } from "./UnsureNotice";
import { Loader } from "./Loader";
import { ChannelFace, NetworkLogo } from "./NetworkLogo";
import { askConfirm, askText, tell } from "./Dialogs";
import { Desktop, Phone } from "./Previews";
import { DeletePost } from "./DeletePost";
import { PublishedEdit, editableTarget } from "./PublishedEdit";
import { setViral, useViral } from "./viralMode";
import { hasNumbers } from "./network/NetworkPage";
import { PublishedBar, PublishedPost, targetOn } from "./PublishedPost";
import { Thumb } from "./MediaThumb";
import { SettingField, fieldLength, isSwitch } from "./SettingField";
import { TextTools, mod, toggleStyle, type FormatKind } from "./TextTools";
import { xCost } from "@/lib/xRules";
import { creditGate } from "./creditGate";
import { isAppOnly } from "@/lib/appOnly";
import { THREAD_MAX, fieldShown, limitOf, networkOf, takesThread, type NetworkField, type ThreadPart, textLength } from "@/lib/networks";
import { threadOf } from "@/lib/thread";
import { toUploadable } from "@/lib/imageConvert";
import { avoidedIn, type BrandKit } from "@/lib/brandKit";
import { defaultSignature, endsWithSignature, overLimits, signatureIn, signaturesFor, swapSignature, type Signature as Sign } from "@/lib/signatureRules";
import type { Channel } from "@/lib/channels";
import type { CreatorInfo } from "@/lib/providers/tiktok";
import type { Comment, PostRow } from "@/lib/posts";
import type { Published } from "@/lib/published";
import type { LiveCopy } from "@/lib/editor";
import type { Access } from "./CalendarView";
import { aiFormat, approve, duplicate, loadMedia, newCampaign, openLive, reject, remove, removeChannelGroup, save, saveAlt, saveChannelGroup } from "@/app/(app)/calendar/actions";
import type { Campaign } from "@/lib/campaignRules";
import { groupChannels, isGroup, selectAll, type ChannelGroup } from "@/lib/groupRules";
import { Floating, HoverTip } from "./Floating";
import { MenuBox, MenuButton, MenuItem, MenuLine, SplitButton } from "./Menu";
import { useDialogMotion } from "./Overlay";
import { fmtDateTime } from "@/lib/format";
import { endUpload, startUpload } from "@/app/(app)/media/actions";
import { EvergreenButton } from "./Evergreen";
import { GenerateForm, PendingTile, useGenerations } from "./Generate";
import { read } from "@/lib/read";
import { keepsArrows } from "@/lib/postNav";

// Crop and trim load when first used.
const MediaEdit = dynamic(() => import("./MediaEdit").then((m) => m.MediaEdit), { ssr: false });

type Media = { id: string; name: string; mime: string; thumb: string | null; tile?: string | null; alt: string | null };
type Target = { text: string | null; settings: Record<string, string> };
type Uploading = { key: string; name: string; error?: string };

const ACCEPT = "image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime,application/pdf";
// What the file picker offers: the above, plus photos that become JPEG before they upload.
const PICK = `${ACCEPT},image/heic,image/heif,image/avif,.heic,.heif,.avif`;
const isPdf = (m: { mime: string }) => m.mime === "application/pdf";
const NEW_CAMPAIGN = "__new";
const pad = (n: number) => String(n).padStart(2, "0");
const localValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const nextHour = () => {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return d;
};
const initialSettings = (c: Channel) => Object.fromEntries((networkOf(c.network).fields ?? []).filter((f) => f.initial).map((f) => [f.key, f.initial!]));
const count = (s: string) => [...s].length;
type Snapshot = { text: string; targets: Record<string, Target>; mediaIds: string[]; when: string; thread?: ThreadPart[]; campaignId?: string | null };
const noSub = () => () => {};
const readLocal = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const opened = new Map<string, string | null>();
const openedWith = (key: string) => {
  if (!opened.has(key)) opened.set(key, readLocal(key));
  return opened.get(key)!;
};
const writeLocal = (key: string, v: string | null) => {
  try {
    if (v == null) localStorage.removeItem(key);
    else localStorage.setItem(key, v);
  } catch {
    /* private window: no autosave */
  }
};
/** The next time this weekday and hour comes around (browser time, which matches the workspace for most people). */
const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
/** The posts just before and after this one on the calendar, by time, for the arrows in the header. */
export type PostNav = { index: number; total: number; prev: (() => void) | null; next: (() => void) | null };
const nextAt = (day: number, hour: number) => {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  d.setHours(hour);
  let add = (day - d.getDay() + 7) % 7;
  if (add === 0 && d.getTime() <= Date.now()) add = 7;
  d.setDate(d.getDate() + add);
  return d;
};

/** Write a post once, change it per channel, see it on a phone and a desktop, pick when it goes out. Full screen. */
export function Composer({ channels, at, post, preset, access = { write: true, approve: false }, xUnmetered = false, nav, still = false, onClose, onSaved }: { channels: Channel[]; at?: Date; post?: PostRow; preset?: string; access?: Access; /** Our own workspace: links on X take no credits. */ xUnmetered?: boolean; nav?: PostNav; still?: boolean; onClose: () => void; onSaved: () => void }) {
  const locked = !access.write || (post ? !["draft", "review", "scheduled", "failed"].includes(post.status) : false);
  const inReview = post?.status === "review";
  // A post that went out is deleted on its networks (or only here) from its own dialog.
  const wentOut = !!post && ["published", "partial", "deleted"].includes(post.status);
  const [deleting, setDeleting] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  useEffect(() => {
    if (post) read("loadComments", post.id).then(setComments, () => setComments([]));
  }, [post]);
  // A post that went out: its numbers, files and comments, and editing it on the networks that allow it.
  const [went, setWent] = useState<Published | null>(null);
  const loadWent = (id: string) => read("loadPublished", id).then(setWent, () => setWent((w) => w ?? { results: [], files: [], comments: [] }));
  const [liveEdit, setLiveEdit] = useState(false);
  const viral = useViral();
  const [onTarget, setOnTarget] = useState<string | null>(null);
  const outTarget = post && wentOut && !liveEdit ? targetOn(post, onTarget) : null;
  const [live, setLive] = useState<Record<string, LiveCopy> | null>(null);
  // Opens with each post as it is on its network now: people also change them there (YouTube Studio).
  const openEdit = async () => {
    if (!post) return;
    setError("");
    setLive(null);
    setLiveEdit(true);
    const r = await openLive(post.id).catch(() => ({ error: "Couldn't load the post. Try again.", copies: undefined }));
    if (!r.copies) {
      setLiveEdit(false);
      return setError(r.error ?? "Couldn't load the post. Try again.");
    }
    const copies = r.copies;
    setTargets((t) => ({ ...t, ...Object.fromEntries(copies.map((c) => [c.channelId, { text: c.text, settings: c.settings }])) }));
    setLive(Object.fromEntries(copies.map((c) => [c.channelId, c])));
  };
  useEffect(() => {
    if (post && wentOut) void loadWent(post.id);
  }, [post, wentOut]);
  const [targets, setTargets] = useState<Record<string, Target>>(() => {
    if (post) return Object.fromEntries(post.post_targets.map((t) => [t.channel_id, { text: t.text, settings: t.settings ?? {} }]));
    const c = channels.find((x) => x.id === preset) ?? (channels.length === 1 ? channels[0] : undefined);
    return c ? { [c.id]: { text: null, settings: initialSettings(c) } } : {};
  });
  const [text, setText] = useState(post?.text ?? "");
  const [mediaIds, setMediaIds] = useState<string[]>(post?.media_ids ?? []);
  const [thread, setThread] = useState<ThreadPart[]>(() => threadOf(post?.thread));
  const [campaignId, setCampaignId] = useState<string | null>(post?.campaign_id ?? null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  // Saved sign-offs (signatureRules.ts), null until they load.
  const [signatures, setSignatures] = useState<Sign[] | null>(null);
  // A new post follows its brand's default signature until someone picks one or edits it away: `sig` is the one it
  // has on its own, `key` what it was picked for. `autoText` is the text right after, which isn't a change to save.
  const [sigFollow, setSigFollow] = useState<{ key: string; sig: string | null } | null>(post ? null : { key: "", sig: null });
  const [autoText, setAutoText] = useState<string | null>(null);
  const [when, setWhen] = useState(() => localValue(post?.publish_at ? new Date(post.publish_at) : (at ?? nextHour())));
  const [tab, setTab] = useState<string>("all");
  const [view, setView] = useState<string>("");
  // The required fields' warning waits until the person has written something or pressed Schedule.
  const [tried, setTried] = useState(false);
  const [moreOpen, setMoreOpen] = useState<Record<string, boolean>>({});
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [library, setLibrary] = useState<Media[] | null>(null);
  const [picking, setPicking] = useState<"media" | "generate" | null>(null);
  const [ai, setAi] = useState(false);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const sharedArea = useRef<HTMLTextAreaElement>(null);
  const chanArea = useRef<HTMLTextAreaElement>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [editing, setEditing] = useState<Media | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);

  // Autosave on this device: every change is kept, and offered back the next time this post opens.
  const draftKey = `capybaroar:compose:${post?.id ?? "new"}`;
  const snap: Snapshot = { text, targets, mediaIds, when, thread, campaignId };
  const snapJson = JSON.stringify(snap);
  const [first] = useState(snapJson);
  // The default signature a new post starts with is not a change.
  const dirty = (text === autoText ? JSON.stringify({ ...snap, text: post?.text ?? "" }) : snapJson) !== first;
  // Read once when the composer opens, so the bar never shows the autosave of what is being typed now.
  const stored = useSyncExternalStore(noSub, () => openedWith(draftKey), () => null);
  useEffect(() => () => void opened.delete(draftKey), [draftKey]);
  const [restoreSeen, setRestoreSeen] = useState(false);
  const restorable = !restoreSeen && !locked && stored && (() => {
    try {
      const v = JSON.parse(stored) as Snapshot & { savedAt: number };
      const { savedAt, ...rest } = v;
      return JSON.stringify(rest) !== first ? { ...v, savedAt } : null;
    } catch {
      return null;
    }
  })();
  useEffect(() => {
    if (!dirty || locked) return;
    const t = setTimeout(() => writeLocal(draftKey, JSON.stringify({ ...JSON.parse(snapJson), savedAt: Date.now() })), 400);
    return () => clearTimeout(t);
  }, [snapJson, dirty, draftKey, locked]);
  const restore = () => {
    if (!restorable) return;
    setText(restorable.text);
    setTargets(restorable.targets);
    setMediaIds(restorable.mediaIds);
    setThread(restorable.thread ?? []);
    if (restorable.campaignId !== undefined) setCampaignId(restorable.campaignId);
    setWhen(restorable.when);
    setSigFollow(null);
    setRestoreSeen(true);
  };
  const discardLocal = () => {
    writeLocal(draftKey, null);
    setRestoreSeen(true);
  };
  const requestClose = async () => {
    if (dirty && !locked && !(await askConfirm("Close without saving?", { body: "Your changes stay on this device. Open this post again to get them back.", ok: "Close" }))) return;
    onClose();
  };
  // Moving to the post before or after asks first when there are changes, like closing.
  const step = async (go: (() => void) | null | undefined) => {
    if (!go) return;
    if (dirty && !locked && !(await askConfirm("Leave without saving?", { body: "Your changes stay on this device. Open this post again to get them back.", ok: "Leave" }))) return;
    go();
  };

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  // Stepping to the post before or after swaps the content in place, without the opening or closing animation.
  useDialogMotion(shell, { still, unless: () => !!document.querySelector("[data-composer]:not([data-leaving])") });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  const [best, setBest] = useState<{ day: number; hour: number }[]>([]);
  const [popular, setPopular] = useState<Record<string, { day: number; hour: number }[]>>({});
  const [kits, setKits] = useState<Record<string, BrandKit>>({});
  useEffect(() => {
    read("composerData").then(
      (d) => {
        setBest(d.best ?? []);
        setPopular(d.popular ?? {});
        setKits(d.kits ?? {});
        setLibrary((d.media ?? []) as Media[]);
        setCampaigns(d.campaigns ?? []);
        setSignatures(d.signatures ?? []);
        setAi(!!d.ai);
      },
      () => {
        setBest([]);
        setLibrary([]);
        setSignatures([]);
      },
    );
  }, []);

  const picked = channels.filter((c) => targets[c.id]);
  const active = picked.find((c) => c.id === tab) ?? null;
  // The one channel being written for: picked in "Text for", or the only one there is. Its settings show in place;
  // with several, each channel gets its own settings card.
  const solo = active ?? (picked.length === 1 ? picked[0] : null);
  const [openSettings, setOpenSettings] = useState<Record<string, boolean>>({});

  // Signatures: the post's brand's and the workspace's. The picked one is the one the shared text ends with.
  const sigBrand = picked[0]?.brand_id ?? null;
  const sigOptions = signaturesFor(signatures ?? [], sigBrand);
  const sigNow = signatureIn(text, sigOptions);
  // A new post takes its brand's default once signatures load, and swaps it when channels of another brand are picked,
  // while the text still has the one it got on its own. Adjusted during render, so the text never shows without it.
  const sigKey = `${signatures ? "loaded" : ""}:${sigBrand ?? ""}`;
  if (sigFollow && signatures && sigFollow.key !== sigKey && !locked) {
    const next = defaultSignature(signatures, sigBrand)?.text ?? null;
    // Nothing added on its own yet, or the one added is still at the end.
    const untouched = !sigFollow.sig || endsWithSignature(text, sigFollow.sig);
    if (untouched) {
      const t = swapSignature(text, sigFollow.sig, next);
      setText(t);
      if (text === autoText || !text.trim()) setAutoText(t);
      setSigFollow({ key: sigKey, sig: next });
    } else setSigFollow(null);
  }
  const pickSignature = (id: string) => {
    const to = sigOptions.find((s) => s.id === id)?.text ?? null;
    setSigFollow(null);
    setText(swapSignature(text, sigNow?.text ?? null, to));
  };
  // TikTok: what the account may post right now (who can watch, comments, Duet, Stitch), loaded from TikTok.
  const [tiktokInfo, setTiktokInfo] = useState<Record<string, CreatorInfo | { error: string }>>({});
  const tiktokAsked = useRef(new Set<string>());
  const tiktokIds = (solo ? [solo] : picked).filter((c) => c.network === "tiktok").map((c) => c.id).join(",");
  useEffect(() => {
    for (const id of tiktokIds ? tiktokIds.split(",") : []) {
      if (tiktokAsked.current.has(id)) continue;
      tiktokAsked.current.add(id);
      fetch(`/api/tiktok/creator?channel=${encodeURIComponent(id)}`)
        .then(async (r) => ((await r.json()) as CreatorInfo | { error: string }))
        .catch(() => ({ error: "Couldn't reach TikTok" }))
        .then((info) => {
          setTiktokInfo((m) => ({ ...m, [id]: info }));
          // A choice TikTok no longer allows for this account is cleared, so the person picks again.
          if ("privacy" in info)
            setTargets((t) => (t[id]?.settings.privacy && !info.privacy.includes(t[id].settings.privacy) ? { ...t, [id]: { ...t[id], settings: { ...t[id].settings, privacy: "" } } } : t));
        });
    }
  }, [tiktokIds]);
  // YouTube: the channel's own playlists. Until they load, or when they can't, the playlist is typed by name.
  const [lists, setLists] = useState<Record<string, { id: string; title: string }[]>>({});
  const listsAsked = useRef(new Set<string>());
  const youtubeIds = picked.filter((c) => c.network === "youtube" && (!locked || post?.post_targets.some((t) => t.channel_id === c.id && t.status === "failed"))).map((c) => c.id).join(",");
  useEffect(() => {
    for (const id of youtubeIds ? youtubeIds.split(",") : []) {
      if (listsAsked.current.has(id)) continue;
      listsAsked.current.add(id);
      fetch(`/api/youtube/playlists?channel=${encodeURIComponent(id)}`)
        .then(async (r) => (r.ok ? ((await r.json()) as { playlists: { id: string; title: string }[] }) : null))
        .then((r) => r && setLists((l) => ({ ...l, [id]: r.playlists })))
        .catch(() => undefined);
    }
  }, [youtubeIds]);
  const fieldsFor = (c: Channel): NetworkField[] => {
    const fs = networkOf(c.network).fields ?? [];
    const own = lists[c.id];
    if (c.network === "youtube" && own) {
      const now = targets[c.id]?.settings.playlist ?? "";
      const options = [{ value: "", label: "None" }, ...own.map((p) => ({ value: p.id, label: p.title }))];
      // Saved by name through the API, or a playlist that's gone since: it stays as it is until changed.
      if (now && !options.some((o) => o.value === now)) options.push({ value: now, label: now });
      return fs.map((f) => (f.key === "playlist" ? { ...f, kind: "select" as const, options } : f));
    }
    const info = c.network === "tiktok" ? tiktokInfo[c.id] : undefined;
    if (c.network !== "tiktok") return fs;
    // The draft option shows only once the server has it switched on.
    if (!info || "error" in info) return fs.filter((f) => f.key !== "mode");
    return fs.filter((f) => f.key !== "mode" || info.inbox).map((f) => {
      if (f.key === "privacy") return { ...f, options: (f.options ?? []).filter((o) => info.privacy.includes(o.value)) };
      const off = (f.key === "comments" && info.commentOff) || (f.key === "duet" && info.duetOff) || (f.key === "stitch" && info.stitchOff);
      return off ? { ...f, label: `${f.label} (off in TikTok)`, options: (f.options ?? []).filter((o) => o.value === "off") } : f;
    });
  };
  const shown = picked.find((c) => c.id === view) ?? active ?? picked[0] ?? null;
  // The library's list holds the newest files; a post that went out brings its own.
  const fileOf = (id: string): Media | undefined => {
    const own = went?.files.find((m) => m.id === id);
    return (library ?? []).find((m) => m.id === id) ?? (own ? { ...own, name: "" } : undefined);
  };
  const files = mediaIds.map(fileOf).filter((m): m is Media => Boolean(m));
  const textOf = (c: Channel) => targets[c.id]?.text ?? text;
  // Channels that post the thread's later parts; the rest post the first only.
  const threaded = picked.filter((c) => takesThread(c.network));
  const threadLimit = threaded.length ? Math.min(...threaded.map((c) => limitOf(c))) : null;
  // The brand kit's words to avoid, anywhere in the post: the text each channel gets and the thread.
  const kit = picked[0]?.brand_id ? kits[picked[0].brand_id] : undefined;
  const avoided = kit?.avoid.length ? avoidedIn([text, ...picked.map((c) => targets[c.id]?.text ?? ""), ...thread.map((p) => p.text)].join("\n"), kit.avoid) : [];
  // X charges for links, so the price shows before the post is scheduled.
  const linkCredits = locked || xUnmetered ? 0 : picked.filter((c) => c.network === "x").reduce((sum, c) => sum + xCost(textOf(c), thread, targets[c.id]?.settings).credits, 0);
  const threadPreview = (c: Channel) =>
    takesThread(c.network) ? thread.map((p) => ({ text: p.text, media: p.mediaIds.map(fileOf).filter((m): m is Media => Boolean(m)) })) : [];
  const problems = useMemo(
    () =>
      picked.flatMap((c) => {
        const n = networkOf(c.network);
        const limit = limitOf(c);
        const out: string[] = [];
        if (textLength(c.network, textOf(c)) > limit) out.push(`${c.name}: over ${limit.toLocaleString("en-US")} characters`);
        for (const f of n.fields ?? []) if (f.required && fieldShown(f, targets[c.id]?.settings ?? {}, n.fields) && !targets[c.id]?.settings[f.key]?.trim()) out.push(`${c.name}: ${f.label} is required`);
        for (const f of n.fields ?? []) if (f.max && fieldLength(f, targets[c.id]?.settings[f.key] ?? "") > f.max) out.push(`${c.name}: ${f.label} is over ${f.max} characters`);
        if (n.thread) thread.forEach((p, i) => textLength(c.network, p.text) > limit && out.push(`${c.name}: post ${i + 2} is over ${limit.toLocaleString("en-US")} characters`));
        return out;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [picked, targets, text, thread],
  );

  // Select all and saved channel groups (groupRules.ts).
  const [groups, setGroups] = useState<ChannelGroup[]>([]);
  useEffect(() => {
    read("channelGroups").then(setGroups, () => setGroups([]));
  }, []);
  const pickedIds = channels.filter((c) => targets[c.id]).map((c) => c.id);
  const setPicked = (ids: string[]) =>
    setTargets((t) => Object.fromEntries(ids.flatMap((id) => {
      const c = channels.find((x) => x.id === id);
      return c ? [[id, t[id] ?? { text: null, settings: initialSettings(c) }]] : [];
    })));
  const everyone = selectAll(channels, pickedIds);
  const allOn = !!everyone && everyone.length > 0 && everyone.every((id) => targets[id]) && pickedIds.length === everyone.length;
  const saveGroup = async () => {
    const name = await askText("Name this group", { placeholder: "All socials", ok: "Save" });
    if (!name?.trim()) return;
    const r = await saveChannelGroup(name, pickedIds);
    if (r.error || !r.group) return setError(r.error ?? "Couldn't save the group");
    setGroups((g) => [...g, r.group!]);
  };
  const deleteGroup = async (g: ChannelGroup) => {
    if (!(await askConfirm(`Delete the group "${g.name}"?`, { ok: "Delete", danger: true, body: "The channels stay connected." }))) return;
    const r = await removeChannelGroup(g.id);
    if (r.error) return setError(r.error);
    setGroups((all) => all.filter((x) => x.id !== g.id));
  };
  const usable = groups.filter((g) => groupChannels(g, channels).length > 0);

  const patch = (id: string, p: Partial<Target>) => setTargets((t) => ({ ...t, [id]: { ...t[id], ...p } }));
  // Warnings about what's missing wait until there is a post to speak of.
  const nag = tried || mediaIds.length > 0 || (!!text.trim() && text !== autoText) || picked.some((c) => targets[c.id].text?.trim());
  /** A problem without the channel's name when there's only one channel. */
  const brief = (p: string) => (picked.length === 1 ? p.slice(picked[0].name.length + 2).replace(/^./, (x) => x.toUpperCase()) : p);
  const setSetting = (id: string, key: string, value: string) => setTargets((t) => ({ ...t, [id]: { ...t[id], settings: { ...t[id].settings, [key]: value } } }));

  /** A channel's settings that show now. The title is written with the text, so `title` picks it or leaves it out. */
  const fieldsShown = (c: Channel, title?: boolean) =>
    fieldsFor(c).filter((f, _i, all) => fieldShown(f, targets[c.id].settings, all) && (title === undefined || (f.key === "title") === title));
  const settingField = (c: Channel, f: NetworkField, fixed: boolean) => (
    <div key={f.key} data-setting={`${c.id}:${f.key}`} className={f.kind === "select" || f.kind === "cover" || f.kind === "captions" ? "" : "sm:col-span-2"}>
      <SettingField f={f} value={targets[c.id].settings[f.key] ?? ""} locked={fixed} library={library} onChange={(v) => setSetting(c.id, f.key, v)} />
    </div>
  );
  /** Boxes and menus first, then the switches together, so the grid stays even. */
  const settingFields = (c: Channel, fields: NetworkField[], fixed = locked) => {
    const boxes = fields.filter((f) => !isSwitch(f));
    const switches = fields.filter(isSwitch);
    return (
      <>
        {boxes.length ? <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">{boxes.map((f) => settingField(c, f, fixed))}</div> : null}
        {switches.length ? <div className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2">{switches.map((f) => settingField(c, f, fixed))}</div> : null}
      </>
    );
  };
  /** The first required setting still empty: the warning in the footer goes to it. */
  const missing = picked.flatMap((c) => fieldsShown(c).filter((f) => f.required && !targets[c.id].settings[f.key]?.trim()).map((f) => ({ c, f, says: `${c.name}: ${f.label} is required` })))[0];
  const goToMissing = () => {
    if (!missing) return;
    if (active && active.id !== missing.c.id) setTab("all");
    setTried(true);
    setOpenSettings((o) => ({ ...o, [missing.c.id]: true }));
    requestAnimationFrame(() => {
      const box = shell.current?.querySelector(`[data-setting="${CSS.escape(`${missing.c.id}:${missing.f.key}`)}"]`);
      box?.scrollIntoView({ block: "center" });
      box?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
    });
  };
  const settingsOf = (c: Channel, fields: NetworkField[], fixed = locked) => (
    <>
      {c.network === "tiktok" ? <TikTokCreator info={tiktokInfo[c.id]} /> : null}
      {settingFields(c, fields.filter((f) => !f.more), fixed)}
      {fields.some((f) => f.more) ? (
        <MoreOptions fields={fields.filter((f) => f.more)} settings={targets[c.id].settings} open={!!moreOpen[c.id]} onOpen={(v) => setMoreOpen((o) => ({ ...o, [c.id]: v }))}>
          {settingFields(c, fields.filter((f) => f.more), fixed)}
        </MoreOptions>
      ) : null}
      {c.network === "tiktok" ? <TikTokConsent brand={targets[c.id].settings.brand ?? "off"} /> : null}
    </>
  );

  // AI pictures and videos: attached when their file is in the library.
  const gens = useGenerations(async (mediaId, kind) => {
    setLibrary((await loadMedia()) as Media[]);
    // Audio waits in the library: it can't go on a post on its own.
    if (kind !== "audio") setMediaIds((ids) => (ids.includes(mediaId) ? ids : [...ids, mediaId]));
  });

  /** Upload straight to storage with a one-time link, then attach. Several files upload one after another. */
  const upload = async (list: FileList | File[], replace?: string, attach?: (id: string) => void) => {
    const converted = await Promise.all(Array.from(list).map((f) => toUploadable(f).catch(() => f)));
    const all = converted.filter((f) => ACCEPT.split(",").includes(f.type));
    if (!all.length) {
      setError("Use JPG, PNG, GIF, WebP, MP4, MOV or PDF");
      return;
    }
    setError("");
    // Storage's client loads with the first upload, while its one-time link is made.
    const storage = import("@/lib/supabase/browser");
    for (const f of all) {
      const key = `${f.name}-${f.size}-${f.lastModified}`;
      setUploading((u) => [...u, { key, name: f.name }]);
      const info = { name: f.name, type: f.type, size: f.size };
      const fail = (msg: string) => setUploading((u) => u.map((x) => (x.key === key ? { ...x, error: msg } : x)));
      const s = await startUpload(info);
      if (s.error || !s.path || !s.token) {
        fail(s.error ?? "Couldn't start the upload");
        continue;
      }
      const sb = (await storage).browserClient();
      const { error: e } = await sb.storage.from("media").uploadToSignedUrl(s.path, s.token, f, { contentType: f.type });
      if (e) {
        fail(e.message);
        continue;
      }
      const done = await endUpload({ ...info, path: s.path });
      if (done.error || !done.id) {
        fail(done.error ?? "Upload didn't finish");
        continue;
      }
      const fresh = (await loadMedia()) as Media[];
      setLibrary(fresh);
      if (attach) attach(done.id);
      else setMediaIds((ids) => (replace && ids.includes(replace) ? ids.map((x) => (x === replace ? done.id! : x)) : [...ids, done.id!]));
      setUploading((u) => u.filter((x) => x.key !== key));
    }
  };

  const submit = (mode: "draft" | "schedule" | "now" | "queue") =>
    start(async () => {
      setError("");
      const r = await save({
        id: post?.id,
        text,
        mediaIds,
        thread,
        campaignId,
        targets: picked.map((c) => ({ channelId: c.id, text: targets[c.id].text, settings: targets[c.id].settings })),
        publishAt: when ? new Date(when).toISOString() : null,
        mode,
      });
      if (r.error) setError(r.error);
      else {
        writeLocal(draftKey, null);
        if (mode !== "draft" && picked.some((c) => c.network === "tiktok"))
          await tell("TikTok can take a few minutes", "After your video posts, TikTok may take a few minutes to process it before it shows on your profile.");
        onSaved();
      }
    });
  // AI formats the picked channels take, made from the post's text (aiFormat).
  const formats: FormatKind[] = [
    ...(threaded.length ? (["thread"] as const) : []),
    ...(picked.some((c) => c.network === "x") ? (["poll"] as const) : []),
    ...(picked.some((c) => c.network === "linkedin" || c.network === "linkedin-page") ? (["carousel"] as const) : []),
    ...(picked.some((c) => c.network === "tiktok") ? (["slideshow"] as const) : []),
  ];
  const [making, setMaking] = useState(false);
  const makeFormat = async (kind: FormatKind) => {
    const source = (active ? textOf(active) : text).trim();
    if (!source) return setError("Write what it's about first");
    if (kind === "thread" && thread.length && !(await askConfirm("Replace the thread?", { ok: "Replace" }))) return;
    if ((kind === "carousel" || kind === "slideshow") && mediaIds.length && !(await askConfirm("Replace the files on this post?", { ok: "Replace" }))) return;
    setError("");
    setMaking(true);
    const network = kind === "thread" ? (threaded[0]?.network ?? null) : null;
    const r = await aiFormat(kind, source, network, picked[0]?.brand_id ?? null);
    setMaking(false);
    if (r.error && (await creditGate(r.error))) return;
    if (r.error) return setError(r.error);
    if (r.thread) {
      setText(r.thread[0]);
      setThread(r.thread.slice(1).map((t) => ({ text: t, mediaIds: [] })));
    } else if (r.poll) {
      const xs = picked.filter((c) => c.network === "x");
      setTargets((t) => ({ ...t, ...Object.fromEntries(xs.map((c) => [c.id, { text: r.poll!.question, settings: { ...t[c.id].settings, poll: r.poll!.options.join("\n") } }])) }));
    } else if (r.mediaIds) {
      setLibrary((await loadMedia()) as Media[]);
      setMediaIds(r.mediaIds);
    }
  };
  const pickCampaign = async (v: string) => {
    if (v !== NEW_CAMPAIGN) return setCampaignId(v || null);
    const name = await askText("New campaign", { placeholder: "Spring launch", ok: "Create" });
    if (!name?.trim()) return;
    const r = await newCampaign(name);
    if (r.error || !r.campaign) return setError(r.error ?? "Couldn't make the campaign");
    setCampaigns((all) => [...all, r.campaign!]);
    setCampaignId(r.campaign.id);
  };
  const del = async () => {
    if (!post || !(await askConfirm("Delete this post?", { ok: "Delete", danger: true }))) return;
    start(async () => {
      const r = await remove(post.id);
      if (r.error) setError(r.error);
      else onSaved();
    });
  };
  const decide = async (ok: boolean) => {
    if (!post) return;
    const comment = ok ? "" : await askText("Reject this post", { placeholder: "What should change?", ok: "Reject" });
    if (comment === null) return;
    start(async () => {
      const r = ok ? await approve(post.id) : await reject(post.id, comment);
      if (r.error) setError(r.error);
      else {
        writeLocal(draftKey, null);
        onSaved();
      }
    });
  };
  const dup = () =>
    post &&
    start(async () => {
      const r = await duplicate(post.id);
      if (r.error) setError(r.error);
      else onSaved();
    });
  const editAlt = async (m: Media) => {
    const v = await askText("Alt text", { initial: m.alt ?? "", placeholder: "Describe the picture for people who can't see it" });
    if (v == null) return;
    const r = await saveAlt(m.id, v);
    if (r.error) setError(r.error);
    else setLibrary((lib) => (lib ?? []).map((x) => (x.id === m.id ? { ...x, alt: v.trim() || null } : x)));
  };
  const ready = picked.length > 0 && (text.trim() || mediaIds.length || picked.some((c) => targets[c.id].text?.trim())) && !problems.length && !uploading.some((u) => !u.error) && !gens.busy;
  useEffect(() => {
    keys.current = (e: KeyboardEvent) => {
      if (document.querySelector("[data-dialog-open]")) return;
      const cmd = e.metaKey || e.ctrlKey;
      const box = e.target instanceof HTMLTextAreaElement && (e.target === sharedArea.current || e.target === chanArea.current) ? e.target : null;
      if (e.key === "Escape") {
        if (e.defaultPrevented || aiOpen || editing || deleting || document.querySelector('[role="menu"],[role="listbox"]')) return;
        e.preventDefault();
        void requestClose();
      } else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && nav && !cmd && !e.shiftKey) {
        // Plain arrows switch posts unless a text box or picker has them. Alt+arrow works from anywhere,
        // except in a Mac text box, where Option+arrow moves by word.
        const owned = keepsArrows(e.target);
        if (e.altKey ? owned && isMac() : owned) return;
        if (e.defaultPrevented || aiOpen || editing || deleting || picking || document.querySelector('[role="menu"],[role="listbox"]')) return;
        const go = e.key === "ArrowLeft" ? nav.prev : nav.next;
        if (!go) return;
        e.preventDefault();
        void step(go);
      } else if (cmd && e.key === "Enter" && !locked) {
        e.preventDefault();
        if (busy) return;
        if (ready) submit(e.shiftKey ? "now" : "schedule");
        else goToMissing();
      } else if (cmd && e.key.toLowerCase() === "s" && !locked) {
        e.preventDefault();
        if (!busy) submit("draft");
      } else if (cmd && box && !locked && (e.key.toLowerCase() === "b" || e.key.toLowerCase() === "i")) {
        e.preventDefault();
        toggleStyle(box, e.key.toLowerCase() === "b" ? "bold" : "italic");
      } else if (cmd && e.key.toLowerCase() === "j" && !locked) {
        e.preventDefault();
        (active ? chanArea : sharedArea).current?.focus();
        setAiOpen(!aiOpen);
      }
    };
  });

  return (
    <div ref={shell} data-composer className="fixed inset-0 z-[80] flex bg-scrim md:p-4" role="dialog" aria-modal="true" aria-label={post ? "Edit post" : "New post"}>
      <div
        className="relative flex min-h-0 w-full flex-col overflow-hidden rounded-xl bg-paper shadow-modal"
        onDragOver={(e) => {
          if (locked || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setDragging(false);
        }}
        onDrop={(e) => {
          if (locked || !e.dataTransfer.files.length) return;
          e.preventDefault();
          setDragging(false);
          void upload(e.dataTransfer.files);
        }}
      >
        <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line py-2 pr-3 pl-5 max-sm:gap-x-1 max-sm:pr-2 max-sm:pl-3">
          <h2 className={`text-[21px] ${nav ? "max-sm:sr-only" : ""}`}>{post ? (locked ? "Post" : "Edit post") : "New post"}</h2>
          {nav ? (
            <span className="flex items-center gap-0.5">
              <IconButton label={`Previous post (${isMac() ? "←" : "← or Alt+←"})`} onClick={() => void step(nav.prev)} disabled={!nav.prev}>
                <ChevronLeft size={16} />
              </IconButton>
              <IconButton label={`Next post (${isMac() ? "→" : "→ or Alt+→"})`} onClick={() => void step(nav.next)} disabled={!nav.next}>
                <ChevronRight size={16} />
              </IconButton>
              <span className="px-1 text-[13px] text-muted tabular-nums max-sm:sr-only" aria-label={`Post ${nav.index + 1} of ${nav.total}`}>
                {nav.index + 1}/{nav.total}
              </span>
            </span>
          ) : null}
          {inReview ? <Badge tone="violet">In review</Badge> : null}
          {locked && error ? <span className="min-w-0 truncate text-[13px] text-danger">{error}</span> : null}
          {/* With several channels, a phone's bar has room for the picker or the tag; the picker says each one's state. */}
          {wentOut && post ? (
            <span className={outTarget && post.post_targets.length > 1 ? "max-sm:sr-only" : ""}>
              <Badge tone={post.status === "published" ? "green" : post.status === "partial" ? "amber" : "gray"}>{post.status === "published" ? "Published" : post.status === "partial" ? "Partly published" : "Deleted"}</Badge>
            </span>
          ) : null}
          {post && outTarget ? <PublishedBar post={post} channels={channels} approvals={comments} went={went} target={outTarget} canWrite={access.write} onPick={setOnTarget} /> : <span className="flex-1" />}
          {inReview && access.approve ? (
            <>
              <Button variant="ghost" disabled={busy} onClick={() => decide(false)}>
                <X />
                Reject
              </Button>
              <Button variant={locked ? "primary" : "ghost"} disabled={busy} onClick={() => decide(true)}>
                {busy && locked ? <Loader /> : <Check />}
                Approve
              </Button>
            </>
          ) : null}
          {post && access.write ? (
            <>
              {wentOut && !liveEdit && post.post_targets.some((t) => editableTarget(t, channels.find((c) => c.id === t.channel_id))) ? (
                <IconButton label="Edit" onClick={() => void openEdit()}>
                  <Pencil size={16} />
                </IconButton>
              ) : null}
              {(post.status === "published" || post.status === "partial") && post.post_targets.some((t) => !isAppOnly(channels.find((c) => c.id === t.channel_id)?.network)) ? <EvergreenButton postId={post.id} /> : null}
              <MenuButton label="More" disabled={busy}>
                {/* The bar has its button; a phone has no room for it there. */}
                {outTarget?.status === "published" && !outTarget.deleted_at && channels.some((c) => c.id === outTarget.channel_id && hasNumbers(c.network)) ? (
                  <div className="sm:hidden">
                    <MenuItem icon={<Rocket />} checked={viral} onClick={() => setViral(!viral)}>
                      Go viral
                    </MenuItem>
                  </div>
                ) : null}
                <MenuItem icon={<Copy />} onClick={dup}>
                  {post.status === "published" || post.status === "partial" ? "Post again" : "Duplicate"}
                </MenuItem>
                {!locked || wentOut ? (
                  <MenuItem icon={<Trash2 />} danger onClick={wentOut ? () => setDeleting(true) : () => void del()}>
                    Delete
                  </MenuItem>
                ) : null}
              </MenuButton>
            </>
          ) : null}
          <IconButton label="Close (Esc)" onClick={requestClose}>
            <X size={18} />
          </IconButton>
        </header>

        {post && !wentOut
          ? post.post_targets.map((t) => (t.unsure ? <UnsureNotice key={t.id} postId={post.id} channelId={t.channel_id} channel={channels.find((c) => c.id === t.channel_id) ?? null} canWrite={access.write} onDone={onSaved} /> : null))
          : null}
        {restorable ? (
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-signal-pale px-5 py-2 text-[14px]">
            <History size={14} />
            <span>Unsaved changes from {new Date(restorable.savedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
            <span className="flex-1" />
            <Button variant="ghost" size="sm" onClick={discardLocal}>
              Discard
            </Button>
            <Button size="sm" onClick={restore}>
              Restore
            </Button>
          </div>
        ) : null}

        {post && outTarget ? (
          <PublishedPost
            key={outTarget.id}
            target={outTarget}
            post={post}
            channels={channels}
            went={went}
            drafts={targets}
            canWrite={access.write}
            settingsFor={(c) => settingsOf(c, fieldsShown(c), false)}
            onReset={(id) => setTargets((all) => ({ ...all, ...Object.fromEntries(post.post_targets.filter((t) => t.channel_id === id).map((t) => [id, { text: t.text, settings: t.settings ?? {} }])) }))}
            onDraft={(id, d) => patch(id, d)}
            onDone={onSaved}
            onReload={() => void loadWent(post.id)}
          />
        ) : (
        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(440px,560px)]">
          {/* Editor */}
          <div className="min-h-0 overflow-y-auto">
            {wentOut && post ? (
              <div className="mx-auto w-full max-w-[720px] px-5 py-5">
                <PublishedEdit
                  post={post}
                  channels={channels}
                  drafts={targets}
                  live={live}
                  library={library}
                  onDraft={(id, d) => patch(id, d)}
                  onCancel={() => {
                    setTargets(Object.fromEntries(post.post_targets.map((t) => [t.channel_id, { text: live?.[t.channel_id]?.text ?? t.text, settings: live?.[t.channel_id]?.settings ?? t.settings ?? {} }])));
                    setLiveEdit(false);
                  }}
                  onDone={onSaved}
                />
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-5 py-5">
                <div className="flex items-center gap-2">
                  {channels.length ? (
                    <MultiSelect<string>
                      ariaLabel="Channels"
                      noun={["channel", "channels"]}
                      placeholder="Pick channels"
                      disabled={locked}
                      allowAll={false}
                      values={pickedIds}
                      onChange={setPicked}
                      canPick={(id) => {
                        const brand = picked[0]?.brand_id;
                        const c = channels.find((x) => x.id === id);
                        return picked.length && c && c.brand_id !== brand ? "Another brand's channel" : null;
                      }}
                      options={channels.map((c) => ({ value: c.id, label: c.name, icon: <ChannelFace channel={c} size={22} badge={10} />, hint: c.status === "reconnect" ? "Reconnect" : networkOf(c.network).name }))}
                    />
                  ) : (
                    <LinkButton href="/channels" variant="ghost" className="w-fit">
                      <Plus />
                      Connect a channel
                    </LinkButton>
                  )}
                  {/* Everything about picking many at once: all of them, a saved group, saving or deleting one. */}
                  {!locked && channels.length > 1 ? (
                    <MenuButton label="Channel groups" icon={<Layers />} variant="ghost" className="min-w-60">
                      <MenuItem icon={allOn ? <X /> : <CheckCheck />} disabled={!everyone} title={everyone ? undefined : "Pick a channel first to choose its brand"} onClick={() => setPicked(allOn ? [] : (everyone ?? []))}>
                        {allOn ? "Clear" : "Select all"}
                      </MenuItem>
                      {usable.length ? <MenuLine /> : null}
                      {usable.map((g) => (
                        <div key={g.id} className="group/row flex items-center rounded-sm hover:bg-hover">
                          <div className="min-w-0 flex-1">
                            <MenuItem icon={isGroup(g, pickedIds, channels) ? <Check /> : <Layers />} hint={groupChannels(g, channels).length} onClick={() => setPicked(groupChannels(g, channels))}>
                              {g.name}
                            </MenuItem>
                          </div>
                          <IconButton label={`Delete ${g.name}`} align="end" className="mr-0.5 opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100" onClick={() => void deleteGroup(g)}>
                            <Trash2 size={14} />
                          </IconButton>
                        </div>
                      ))}
                      {pickedIds.length > 1 && !usable.some((g) => isGroup(g, pickedIds, channels)) ? (
                        <>
                          <MenuLine />
                          <MenuItem icon={<Plus />} onClick={() => void saveGroup()}>
                            Save as group
                          </MenuItem>
                        </>
                      ) : null}
                    </MenuButton>
                  ) : null}
                </div>

                {/* The post: whose text it is, the title, the text, its files and one bar of tools, in one box. */}
                <div className="flex flex-col gap-2">
                  {picked.length > 1 || active || (solo && targets[solo.id].text != null) ? (
                    <div className="flex items-center gap-1">
                      <Select<string>
                        size="sm"
                        ariaLabel="Text for"
                        className="max-w-80"
                        value={active?.id ?? "all"}
                        onChange={(id) => {
                          setTab(id);
                          if (id !== "all") setView(id);
                        }}
                        options={[
                          { value: "all", label: "All channels", icon: <Layers size={14} /> },
                          ...picked.map((c) => ({ value: c.id, label: c.name, icon: <NetworkLogo id={c.network} size={14} />, hint: targets[c.id].text != null ? "Own text" : undefined })),
                        ]}
                      />
                      {active && targets[active.id].text != null && !locked ? (
                        <IconButton label="Use the shared text" onClick={() => patch(active.id, { text: null })}>
                          <RotateCcw />
                        </IconButton>
                      ) : null}
                    </div>
                  ) : null}
                  <div className={boxClass}>
                    {solo ? fieldsShown(solo, true).map((f) => <TitleLine key={f.key} f={f} id={`${solo.id}:${f.key}`} value={targets[solo.id].settings[f.key] ?? ""} locked={locked} onChange={(v) => setSetting(solo.id, f.key, v)} />) : null}
                    {active ? (
                      <textarea ref={chanArea} rows={9} aria-label={`Text for ${active.name}`} placeholder={active.network === "youtube" ? "Description" : undefined} value={textOf(active)} readOnly={locked} onChange={(e) => patch(active.id, { text: e.target.value })} className={`${bareArea} resize-y !px-4 !pt-3.5 text-[14px] leading-relaxed`} />
                    ) : (
                      <textarea
                        ref={sharedArea}
                        aria-label="Text"
                        rows={9}
                        value={text}
                        readOnly={locked}
                        onChange={(e) => setText(e.target.value)}
                        onPaste={(e) => {
                          if (!locked && e.clipboardData.files.length) {
                            e.preventDefault();
                            void upload(e.clipboardData.files);
                          }
                        }}
                        placeholder={solo?.network === "youtube" ? "Description" : "What do you want to share?"}
                        className={`${bareArea} resize-y !px-4 !pt-3.5 text-[14px] leading-relaxed`}
                      />
                    )}
                    {files.length || uploading.length || gens.pending.length ? (
                      <div className="flex flex-wrap gap-2 px-4 pt-1 pb-3">
                      {files.map((m, i) => (
                        <div
                          key={m.id}
                          draggable={!locked && files.length > 1}
                          onDragStart={(e) => {
                            setDragId(m.id);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/x-capybaroar-media", m.id);
                          }}
                          onDragEnd={() => setDragId(null)}
                          onDragOver={(e) => {
                            if (!dragId || dragId === m.id) return;
                            e.preventDefault();
                            e.stopPropagation();
                            setMediaIds((ids) => {
                              const from = ids.indexOf(dragId);
                              const to = ids.indexOf(m.id);
                              if (from < 0 || to < 0 || from === to) return ids;
                              const next = [...ids];
                              next.splice(from, 1);
                              next.splice(to, 0, dragId);
                              return next;
                            });
                          }}
                          onDrop={(e) => {
                            if (dragId) {
                              e.preventDefault();
                              e.stopPropagation();
                              setDragId(null);
                            }
                          }}
                          className={`group/thumb relative ${files.length > 1 && !locked ? "cursor-grab active:cursor-grabbing" : ""} ${dragId === m.id ? "opacity-40" : ""}`}
                        >
                          <Thumb m={m} small />
                          {files.length > 1 ? <span className="absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-full bg-panel text-[11px] font-semibold tabular-nums shadow-chip">{i + 1}</span> : null}
                          {!locked ? (
                            <>
                              <span className="absolute top-1.5 right-1.5 hidden gap-1 group-focus-within/thumb:flex group-hover/thumb:flex">
                                {!isPdf(m) ? (
                                  <button type="button" title={m.mime.startsWith("video/") ? "Trim" : "Crop"} aria-label={m.mime.startsWith("video/") ? "Trim" : "Crop"} onClick={() => setEditing(m)} className="flex size-6 items-center justify-center rounded-full bg-panel shadow-chip transition-shadow hover:shadow-pill">
                                    {m.mime.startsWith("video/") ? <Scissors size={13} /> : <Crop size={13} />}
                                  </button>
                                ) : null}
                                <button type="button" title="Remove" aria-label="Remove" onClick={() => setMediaIds((ids) => ids.filter((x) => x !== m.id))} className="flex size-6 items-center justify-center rounded-full bg-panel shadow-chip transition-shadow hover:shadow-pill">
                                  <X size={13} />
                                </button>
                              </span>
                              {!m.mime.startsWith("video/") && !isPdf(m) ? (
                                <button type="button" onClick={() => editAlt(m)} title={m.alt ?? "Describe the picture for people who can't see it"} className={`absolute bottom-1.5 left-1.5 inline-flex h-5 items-center gap-0.5 rounded-full bg-panel px-1.5 text-[11px] font-medium shadow-chip ${m.alt ? "" : "text-muted"}`}>
                                                                  {m.alt ? <Check size={10} /> : <Plus size={10} />}
                                Alt
                                </button>
                              ) : null}
                            </>
                          ) : null}
                        </div>
                      ))}
                      {uploading.map((u) => (
                        <div key={u.key} className={`flex size-20 flex-col items-center justify-center gap-1.5 rounded-lg p-1.5 text-center text-[11px] ${u.error ? "bg-danger-soft text-danger" : "border border-dashed border-line-strong text-muted"}`}>
                          {u.error ? (
                            <>
                              <span className="line-clamp-3">{u.error}</span>
                              <Button variant="plain" size="sm" onClick={() => setUploading((all) => all.filter((x) => x.key !== u.key))}>
                                Dismiss
                              </Button>
                            </>
                          ) : (
                            <>
                              <Loader />
                              <span className="line-clamp-2 break-all">{u.name}</span>
                            </>
                          )}
                        </div>
                      ))}
                      {gens.pending.map((g) => (
                        <PendingTile key={g.id} p={g} className="size-20" onDismiss={() => gens.dismiss(g.id)} />
                      ))}
                      </div>
                    ) : null}
                    {!locked ? (
                      <TextTools
                        key={active?.id ?? "all"}
                        area={active ? chanArea : sharedArea}
                        network={active?.network ?? (picked.length === 1 ? picked[0].network : null)}
                        brandId={active?.brand_id ?? picked[0]?.brand_id ?? null}
                        formats={formats}
                        onFormat={makeFormat}
                        onError={setError}
                        aiOpen={aiOpen}
                        setAiOpen={setAiOpen}
                        lead={
                          <MediaMenu
                            open={picking}
                            ai={ai}
                            onUpload={() => fileInput.current?.click()}
                            onPick={(v) => setPicking(picking === v ? null : v)}
                          />
                        }
                        tail={!active && sigOptions.length ? <SignaturePick text={text} now={sigNow} options={sigOptions} channels={picked.filter((c) => targets[c.id].text == null)} onPick={pickSignature} /> : null}
                        counter={picked.length ? <Counters items={(active ? [active] : picked).map((c) => ({ c, text: textOf(c) }))} /> : null}
                      />
                    ) : null}
                  </div>
                  <input ref={fileInput} type="file" multiple accept={PICK} className="hidden" onChange={(e) => e.target.files && void upload(e.target.files).then(() => (e.target.value = ""))} />
                  {picking === "generate" ? (
                    <div className="rounded-md bg-shell-deep p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[14px] font-medium">Generate</span>
                        <IconButton label="Close" align="end" className="-my-1 -mr-1.5" onClick={() => setPicking(null)}>
                          <X />
                        </IconButton>
                      </div>
                      <GenerateForm pictures={[...files, ...(library ?? []).filter((m) => !mediaIds.includes(m.id))]} onStarted={gens.add} />
                    </div>
                  ) : picking ? (
                    <div className="rounded-md bg-shell-deep p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[14px] font-medium">Library</span>
                        <IconButton label="Close" align="end" className="-my-1 -mr-1.5" onClick={() => setPicking(null)}>
                          <X />
                        </IconButton>
                      </div>
                      {library === null ? (
                        <Loader />
                      ) : library.length ? (
                        <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
                          {library
                            .filter((m) => !m.mime.startsWith("audio/"))
                            .map((m) => {
                              const on = mediaIds.includes(m.id);
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setMediaIds((ids) => (ids.includes(m.id) ? ids.filter((x) => x !== m.id) : [...ids, m.id]))}
                                  className="relative"
                                >
                                  <Thumb m={m} small />
                                  {on ? (
                                    <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full px-fill text-on-signal">
                                      <Check size={12} />
                                    </span>
                                  ) : null}
                                </button>
                              );
                            })}
                        </div>
                      ) : (
                        <Empty small figure="drawer" title="No files yet. Drop some here." />
                      )}
                    </div>
                  ) : null}
                </div>
                {threadLimit !== null || thread.length ? (
                  <ThreadEditor
                    parts={thread}
                    onChange={setThread}
                    limit={threadLimit}
                    length={(t) => Math.max(...(threaded.length ? threaded : picked).map((c) => textLength(c.network, t)), 0)}
                    library={library}
                    locked={locked}
                    onUpload={(list, i) => void upload(list, undefined, (id) => setThread((t) => t.map((p, j) => (j === i ? { ...p, mediaIds: [...p.mediaIds, id] } : p))))}
                  />
                ) : null}

                {linkCredits ? <p className="text-[13px] text-muted">Links on X: {linkCredits} credits</p> : null}

                {solo && fieldsShown(solo, false).length ? (
                  <div className="flex flex-col gap-4 pt-1">{settingsOf(solo, fieldsShown(solo, false))}</div>
                ) : !solo && picked.some((c) => fieldsShown(c).length) ? (
                  <div className="flex flex-col gap-2">
                    {picked
                      .filter((c) => fieldsShown(c).length)
                      .map((c) => {
                        const fields = fieldsShown(c);
                        // Closed until opened, unless something has to be filled in.
                        const open = openSettings[c.id] ?? fields.some((f) => f.required);
                        return (
                          <Panel key={c.id}>
                            <button type="button" aria-expanded={open} onClick={() => setOpenSettings((o) => ({ ...o, [c.id]: !open }))} className="flex min-h-12 w-full items-center gap-2.5 rounded-lg px-4 py-2 text-left">
                              <ChannelFace channel={c} size={24} badge={11} />
                              <span className="min-w-0 truncate text-[14px] font-medium">{c.name}</span>
                              <span className="flex-1" />
                              {nag && fields.some((f) => f.required && !targets[c.id].settings[f.key]?.trim()) ? <TriangleAlert size={14} className="shrink-0 text-warning" aria-label="Something is missing" /> : null}
                              <ChevronDown size={16} className={`shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
                            </button>
                            {open ? <div className="flex flex-col gap-4 border-t border-line p-4">{settingsOf(c, fields)}</div> : null}
                          </Panel>
                        );
                      })}
                  </div>
                ) : null}

                {comments.length ? (
                  <div className="flex flex-col gap-2 border-t border-line pt-4">
                    <p className="text-[13px] font-medium text-body">Approval</p>
                    {comments.map((c) => (
                      <div key={c.id} className="flex flex-col gap-0.5 text-[13px]">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{c.author_name || "Review link"}</span>
                          {c.kind === "approved" ? <Badge tone="green">Approved</Badge> : c.kind === "rejected" ? <Badge tone="red">Changes asked</Badge> : null}
                          <span className="text-faint">{fmtDateTime(c.created_at)}</span>
                        </span>
                        {c.body ? <p className="whitespace-pre-line text-ink">{c.body}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : null}

                {post?.post_targets.some((t) => t.error || t.url || t.note) ? (
                  <div className="flex flex-col gap-1.5 border-t border-line pt-4">
                    {post.post_targets.map((t) => {
                      const c = channels.find((x) => x.id === t.channel_id);
                      return (
                        <p key={t.id} className="flex flex-wrap items-center gap-2 text-[13px]">
                          {c ? <NetworkLogo id={c.network} size={12} /> : null}
                          <span className="font-medium">{c?.name ?? "Removed channel"}</span>
                          {t.url && !t.deleted_at ? (
                            <a href={t.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                              Open post
                            </a>
                          ) : null}
                          {t.deleted_at ? <Badge>Deleted</Badge> : null}
                          {t.error ? <span className="text-danger">{t.error}</span> : null}
                          {t.note ? <span className="text-warning">{t.note}</span> : null}
                        </p>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {/* Preview */}
          <aside className="hidden min-h-0 flex-col border-l border-line bg-paper lg:flex">
            <div className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-line bg-panel px-4 py-2.5">
              {picked.length > 1 ? (
                <Select<string>
                  size="sm"
                  ariaLabel="Preview"
                  className="mr-auto min-w-0 max-w-64 flex-1"
                  value={shown?.id ?? ""}
                  onChange={setView}
                  options={picked.map((c) => ({ value: c.id, label: c.name, icon: <ChannelFace channel={c} size={16} badge={9} /> }))}
                />
              ) : (
                <span className="flex-1" />
              )}
              <Segmented
                label="Preview on"
                size="sm"
                icons="all"
                value={device}
                onChange={(v) => setDevice(v as "mobile" | "desktop")}
                options={[
                  { value: "mobile", label: "Phone", icon: <Smartphone size={14} /> },
                  { value: "desktop", label: "Desktop", icon: <Monitor size={14} /> },
                ]}
              />
            </div>
            <FitBox width={device === "mobile" ? 340 : 560}>
              {shown ? (
                device === "mobile" ? (
                  <Phone channel={shown} text={textOf(shown)} media={files} settings={targets[shown.id]?.settings ?? {}} thread={threadPreview(shown)} cover={fileOf(targets[shown.id]?.settings.cover ?? "")} />
                ) : (
                  <Desktop channel={shown} text={textOf(shown)} media={files} settings={targets[shown.id]?.settings ?? {}} thread={threadPreview(shown)} cover={fileOf(targets[shown.id]?.settings.cover ?? "")} />
                )
              ) : (
                <Empty compact figure="phone" title="Pick a channel to see the preview" />
              )}
            </FitBox>
          </aside>
        </div>
        )}

        {!locked ? (
          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-line bg-paper px-4 py-3">
            <WhenPick
              value={when}
              onChange={setWhen}
              times={(best.length ? best : shown ? (popular[shown.network] ?? []) : []).map((b) => nextAt(b.day, b.hour))}
              why={best.length ? "Your best times" : shown ? `Popular on ${networkOf(shown.network).name}` : ""}
            />
            <Select<string>
              rest=""
              lead={<Flag />}
              ariaLabel="Campaign"
              value={campaignId ?? ""}
              onChange={(v) => void pickCampaign(v)}
              options={[
                { value: "", label: "No campaign" },
                ...campaigns.map((c) => ({ value: c.id, label: c.name, dot: `var(--color-tone-${c.tone})` })),
                { value: NEW_CAMPAIGN, label: "New campaign", icon: <Plus size={14} /> },
              ]}
            />
            <span role={error ? "alert" : undefined} className="min-w-0 flex-1 truncate px-1 text-right text-[13px] empty:hidden max-md:order-last max-md:basis-full max-md:text-left">
              {making ? <Loader /> : error ? <span className="text-danger">{error}</span> : problems.length && nag ? problems[0] === missing?.says ? <button type="button" onClick={goToMissing} className="text-warning underline underline-offset-2">{brief(problems[0])}</button> : <span className="text-warning">{brief(problems[0])}</span> : avoided.length ? <span className="text-warning">Words to avoid: {avoided.join(", ")}</span> : null}
            </span>
            <span className="ml-auto">
              <SplitButton
                title={`${mod()}Enter`}
                disabled={busy || (!ready && !missing)}
                menuDisabled={busy}
                onClick={() => (ready ? submit("schedule") : goToMissing())}
                menuLabel="Other ways to save"
                menu={
                  <>
                    <MenuItem icon={<Send />} hint={isMac() ? "⌘⇧↵" : "Ctrl+Shift+↵"} disabled={!ready && !missing} onClick={() => (ready ? submit("now") : goToMissing())}>
                      Post now
                    </MenuItem>
                    <MenuItem icon={<ListPlus />} disabled={!ready && !missing} onClick={() => (ready ? submit("queue") : goToMissing())}>
                      Add to queue
                    </MenuItem>
                    <MenuItem icon={<FilePen />} hint={`${mod()}S`} onClick={() => submit("draft")}>
                      Save draft
                    </MenuItem>
                  </>
                }
              >
                {busy ? <Loader /> : <CalendarClock />}
                Schedule
              </SplitButton>
            </span>
          </footer>
        ) : null}

        {deleting && post ? <DeletePost postId={post.id} onClose={() => setDeleting(false)} onDone={onSaved} /> : null}

        {editing ? (
          <MediaEdit
            m={editing}
            onClose={() => setEditing(null)}
            onCropped={(f) => upload([f], editing.id)}
            onTrimmed={async (id) => {
              setLibrary((await loadMedia()) as Media[]);
              setMediaIds((ids) => ids.map((x) => (x === editing.id ? id : x)));
            }}
          />
        ) : null}

        {dragging ? (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-signal-strong bg-signal-pale/90">
            <span className="flex items-center gap-2 rounded-full bg-panel px-5 py-3 text-[14px] font-semibold shadow-menu">
              <Upload size={18} /> Drop pictures or videos to add them
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** The signature at the end of the shared text. A signature that would take a network over its limit says so; picked,
 *  that network's counter turns red like any text over the limit. */
function SignaturePick({ text, now, options, channels, onPick }: { text: string; now: Sign | null; options: Sign[]; channels: Channel[]; onPick: (id: string) => void }) {
  const limits = [...new Set(channels.map((c) => c.network))].map((id) => ({ id, limit: networkOf(id).limit }));
  const overNow = new Set(overLimits(text, limits));
  const tooLong = (s: Sign) => overLimits(swapSignature(text, now?.text ?? null, s.text), limits).find((id) => !overNow.has(id));
  return (
    <Select<string>
      rest=""
      lead={<Signature />}
      ariaLabel="Signature"
      className="max-w-44"
      value={now?.id ?? ""}
      onChange={onPick}
      options={[
        { value: "", label: "No signature" },
        ...options.map((s) => {
          const over = s.id === now?.id ? undefined : tooLong(s);
          return { value: s.id, label: s.name, hint: over ? `Over ${networkOf(over).name} limit` : undefined };
        }),
      ]}
    />
  );
}

/** Characters used, for the channel closest to its limit; the others are in the tooltip. */
function Counters({ items }: { items: { c: Channel; text: string }[] }) {
  const rows = [...new Set(items.map((x) => x.c.network))].map((net) => items.filter((x) => x.c.network === net).map((x) => ({ net, len: textLength(x.c.network, x.text), limit: limitOf(x.c) })).reduce((a, b) => (b.len - b.limit > a.len - a.limit ? b : a)));
  const tight = rows.reduce((a, b) => (b.limit - b.len < a.limit - a.len ? b : a));
  return (
    <span className={`inline-flex items-center gap-2 px-1.5 font-mono text-[12px] ${tight.len > tight.limit ? "text-danger" : "text-muted"}`}>
      <Meter value={tight.len / tight.limit} tone={tight.len > tight.limit ? "red" : undefined} className="w-[60px] max-sm:hidden" />
      <NetworkLogo id={tight.net} size={12} />
      {tight.len}/{tight.limit}
      {rows.length > 1 ? <HoverTip placement="top" text={rows.map((x) => `${networkOf(x.net).name} ${x.len}/${x.limit}`).join(", ")} wrap /> : null}
    </span>
  );
}

/** The post's title, the first line of its box. */
function TitleLine({ f, id, value, locked, onChange }: { f: NetworkField; id: string; value: string; locked: boolean; onChange: (v: string) => void }) {
  const len = count(value);
  return (
    <div data-setting={id} className="flex items-center gap-3 border-b border-line px-4">
      <input aria-label={f.label} aria-required={f.required} value={value} readOnly={locked} placeholder={f.required ? f.label : `${f.label} (optional)`} onChange={(e) => onChange(e.target.value)} className="h-12 min-w-0 flex-1 bg-transparent text-[15px] font-medium tracking-[-0.01em] text-ink outline-none placeholder:font-normal placeholder:text-faint" />
      {f.max && len > f.max * 0.7 ? <span className={`shrink-0 text-[13px] tabular-nums ${len > f.max ? "text-danger" : "text-muted"}`}>{len}/{f.max}</span> : null}
    </div>
  );
}

/** Add pictures or video: upload, the library, or AI. */
function MediaMenu({ open, ai, onUpload, onPick }: { open: "media" | "generate" | null; ai: boolean; onUpload: () => void; onPick: (v: "media" | "generate") => void }) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Chip ref={ref} size="sm" on={!!open} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)} className="mr-1 font-medium">
        <ImagePlus size={14} />
        Media
      </Chip>
      {menu ? (
        <MenuBox anchor={ref} label="Media" placement="bottom-start" onClose={() => setMenu(false)}>
          <MenuItem icon={<Upload />} onClick={onUpload}>
            Upload
          </MenuItem>
          <MenuItem icon={<Images />} onClick={() => onPick("media")}>
            From library
          </MenuItem>
          {ai ? (
            <MenuItem icon={<Sparkles />} onClick={() => onPick("generate")}>
              Generate with AI
            </MenuItem>
          ) : null}
        </MenuBox>
      ) : null}
    </>
  );
}

/** The settings most posts never change, folded. The line names the ones that were changed, so nothing hides. */
function MoreOptions({ fields, settings, open, onOpen, children }: { fields: NetworkField[]; settings: Record<string, string>; open: boolean; onOpen: (v: boolean) => void; children: React.ReactNode }) {
  const changed = fields.filter((f) => (settings[f.key] ?? "").trim() && settings[f.key] !== (f.initial ?? "")).map((f) => f.label);
  const show = open || fields.some((f) => f.max && fieldLength(f, settings[f.key] ?? "") > f.max);
  return (
    <div className="flex flex-col gap-4">
      <button type="button" aria-expanded={show} onClick={() => onOpen(!show)} className="flex h-8 w-fit max-w-full items-center gap-1.5 rounded-sm text-[13px] font-medium text-muted transition-colors hover:text-ink">
        <SlidersHorizontal size={14} className="shrink-0" />
        More options
        {changed.length && !show ? <span className="min-w-0 truncate font-normal text-faint">{changed.join(", ")}</span> : null}
        <ChevronDown size={14} className={`shrink-0 transition-transform duration-[var(--duration-fast)] ${show ? "rotate-180" : ""}`} />
      </button>
      {show ? children : null}
    </div>
  );
}

/** When the post goes out: one pill with the time in words. The box to change it and the best times open from it. */
function WhenPick({ value, onChange, times, why }: { value: string; onChange: (v: string) => void; times: Date[]; why: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const d = value ? new Date(value) : null;
  const today = new Date();
  const day = d ? (d.toDateString() === today.toDateString() ? "Today" : d.toDateString() === new Date(today.getTime() + 86400000).toDateString() ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() === today.getFullYear() ? {} : { year: "numeric" }) })) : "Pick a time";
  const clock = (x: Date) => x.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return (
    <>
      <Button ref={ref} variant="ghost" aria-label={d ? `Publish time: ${day}, ${clock(d)}` : "Publish time"} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)} className="tabular-nums">
        <Clock />
        {day}
        {d ? <span className="font-normal text-muted">{clock(d)}</span> : null}
      </Button>
      {open ? (
        <Floating anchor={ref} placement="top-start" onClose={() => setOpen(false)} role="dialog" aria-label="Publish time" className="w-64 rounded-lg bg-panel p-1.5 text-[14px] shadow-menu">
          <input type="datetime-local" autoFocus aria-label="Date and time" value={value} onChange={(e) => onChange(e.target.value)} className={`${inputLook} w-full`} />
          {times.length ? <p className="px-2.5 pt-3 pb-1 text-[12px] font-medium text-faint">{why}</p> : null}
          {times.map((t) => {
            const on = value === localValue(t);
            return (
              <button
                key={t.getTime()}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  onChange(localValue(t));
                  setOpen(false);
                }}
                className="flex h-8 w-full items-center gap-2.5 rounded-sm px-2.5 text-left hover:bg-hover"
              >
                <TrendingUp size={14} className="shrink-0 text-muted" />
                <span className="flex-1">{t.toLocaleDateString("en-US", { weekday: "long" })}</span>
                <span className="text-muted tabular-nums">{t.toLocaleTimeString("en-US", { hour: "numeric" })}</span>
                {on ? <Check size={13} /> : null}
              </button>
            );
          })}
        </Floating>
      ) : null}
    </>
  );
}

/** A thread's posts after the first: each with its own text and files, added one by one. */
function ThreadEditor({ parts, onChange, limit, length, library, locked, onUpload }: { parts: ThreadPart[]; onChange: (p: ThreadPart[]) => void; limit: number | null; length: (text: string) => number; library: Media[] | null; locked: boolean; onUpload: (files: FileList, index: number) => void }) {
  const [picking, setPicking] = useState<number | null>(null);
  const upInput = useRef<HTMLInputElement>(null);
  const upFor = useRef(0);
  const set = (i: number, p: Partial<ThreadPart>) => onChange(parts.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const toggleFile = (i: number, id: string) => set(i, { mediaIds: parts[i].mediaIds.includes(id) ? parts[i].mediaIds.filter((x) => x !== id) : [...parts[i].mediaIds, id] });
  return (
    <div className="flex flex-col gap-2">
      {parts.map((p, i) => {
        const files = p.mediaIds.map((id) => (library ?? []).find((m) => m.id === id)).filter((m): m is Media => Boolean(m));
        const len = length(p.text);
        return (
          <div key={i} className="flex flex-col gap-1.5">
            <div className={boxClass}>
              <textarea aria-label={`Post ${i + 2}`} rows={3} value={p.text} readOnly={locked} placeholder={`Post ${i + 2}`} onChange={(e) => set(i, { text: e.target.value })} className={`${bareArea} resize-y !px-4 !pt-3 text-[14px] leading-relaxed`} />
              {files.length ? (
                <div className="flex flex-wrap gap-2 px-4 pb-3">
                  {files.map((m) => (
                    <div key={m.id} className="group/thumb relative">
                      <Thumb m={m} small />
                      {!locked ? (
                        <button type="button" title="Remove" aria-label="Remove" onClick={() => toggleFile(i, m.id)} className="absolute top-1.5 right-1.5 hidden size-6 items-center justify-center rounded-full bg-panel shadow-chip group-focus-within/thumb:flex group-hover/thumb:flex pointer-coarse:flex">
                          <X size={13} />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
              {!locked ? (
                <div className="flex items-center gap-0.5 border-t border-line bg-paper px-1.5 py-1">
                  <IconButton
                    label="Upload"
                    align="start"
                    onClick={() => {
                      upFor.current = i;
                      upInput.current?.click();
                    }}
                  >
                    <Upload />
                  </IconButton>
                  <IconButton label="From library" on={picking === i} aria-pressed={picking === i} onClick={() => setPicking(picking === i ? null : i)}>
                    <Images />
                  </IconButton>
                  <span className="flex-1" />
                  {limit !== null ? <span className={`px-1.5 text-[13px] tabular-nums ${len > limit ? "text-danger" : "text-muted"}`}>{len}/{limit}</span> : null}
                  <IconButton label="Remove from thread" align="end" onClick={() => onChange(parts.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </IconButton>
                </div>
              ) : null}
            </div>
            {picking === i ? (
              <div className="rounded-md bg-shell-deep p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[14px] font-medium">Library</span>
                  <IconButton label="Close" align="end" className="-my-1 -mr-1.5" onClick={() => setPicking(null)}>
                    <X />
                  </IconButton>
                </div>
                {library === null ? (
                  <Loader />
                ) : (
                  <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
                    {library
                      .filter((m) => !m.mime.startsWith("audio/"))
                      .map((m) => (
                        <button key={m.id} type="button" onClick={() => toggleFile(i, m.id)} className="relative">
                          <Thumb m={m} small />
                          {p.mediaIds.includes(m.id) ? (
                            <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full px-fill text-on-signal">
                              <Check size={12} />
                            </span>
                          ) : null}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        );
      })}
      {!locked && limit !== null && parts.length < THREAD_MAX ? (
        <div>
          <Button variant="plain" size="sm" className="-ml-2" onClick={() => onChange([...parts, { text: "", mediaIds: [] }])}>
            <Plus size={14} />
            Add to thread
          </Button>
        </div>
      ) : null}
      <input ref={upInput} type="file" multiple accept={PICK} className="hidden" onChange={(e) => e.target.files && (onUpload(e.target.files, upFor.current), (e.target.value = ""))} />
    </div>
  );
}

/** Shrinks the preview to fit its panel, so the whole phone or window shows without scrolling. */
function FitBox({ width, children }: { width: number; children: React.ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const fit = () => {
      const pad = 32;
      const w = i.scrollWidth;
      const h = i.scrollHeight;
      if (!w || !h) return;
      setScale(Math.min(1, (o.clientWidth - pad) / w, (o.clientHeight - pad) / h));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    ro.observe(i);
    fit();
    return () => ro.disconnect();
  }, [width]);
  return (
    <div ref={outer} className="relative min-h-0 flex-1 overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center">
        <div ref={inner} className="shrink-0" style={{ width, transform: `scale(${scale})`, transformOrigin: "center" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

/** What TikTok requires next to the Post button: the label promotional posts get and the policies the person agrees to. */
function TikTokConsent({ brand }: { brand: string }) {
  const link = (href: string, label: string) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-ink underline underline-offset-2">
      {label}
    </a>
  );
  return (
    <div className="flex flex-col gap-1 text-[13px] text-muted">
      {brand === "own" ? <p>Your video will be labeled “Promotional content”.</p> : null}
      {brand === "branded" ? <p>Your video will be labeled “Paid partnership”.</p> : null}
      <p>
        By posting, you agree to TikTok’s {link("https://www.tiktok.com/legal/page/global/music-usage-confirmation/en", "Music Usage Confirmation")}
        {brand === "branded" ? <> and {link("https://www.tiktok.com/legal/page/global/bc-policy/en", "Branded Content Policy")}</> : null}.
      </p>
    </div>
  );
}

/** The TikTok account the post goes to, as TikTok names it, shown above its settings. */
function TikTokCreator({ info }: { info: CreatorInfo | { error: string } | undefined }) {
  if (!info)
    return (
      <div className="flex items-center gap-2 text-[13px] text-muted">
        <Loader /> TikTok account
      </div>
    );
  if ("error" in info) return <p className="text-[13px] text-danger">{info.error}</p>;
  return (
    <div className="flex items-center gap-2.5">
      {info.avatar ? <Photo src={info.avatar} label="TikTok" size={28} /> : null}
      <p className="text-[13px] text-muted">
        Posting as <span className="font-medium text-ink">{info.nickname}</span>
      </p>
    </div>
  );
}
