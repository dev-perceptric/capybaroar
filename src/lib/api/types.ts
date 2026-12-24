// What the API and the MCP server return, and the one set of actions both run (Ops). The REST routes and the MCP
// tools are two doors to the same actions, so they can't drift apart.
import type { RetryFixes } from "../retryRules";
import type { Mode, PostFields } from "./input";
import type { GenRequest } from "../genRules";
import type { Cursor, NotificationPage, NotificationType } from "./notifications";
import type { InboxStatus } from "../inbox";
import type { InboxKind } from "../providers/types";

export type ApiBrand = { id: string; name: string; needs_approval: boolean; website?: string | null; has_style?: boolean };

/** A network setting a post can carry. kind "cover" takes a media id; "tags" takes words split by commas. */
export type ApiSetting = { key: string; label: string; kind: "text" | "textarea" | "select" | "tags" | "cover" | "captions"; required: boolean; options?: string[]; only_when?: { key: string; value: string | string[] } };

export type ApiChannel = {
  id: string;
  network: string;
  network_name: string;
  name: string;
  username: string | null;
  status: "active" | "reconnect";
  brand_id: string | null;
  character_limit: number;
  needs_media: boolean;
  /** Posts threads: create_posts sends `thread` as replies. */
  thread: boolean;
  settings: ApiSetting[];
};

export type ApiPost = {
  id: string;
  /** "deleted": deleted on every channel it went out on (delete_post with everywhere). */
  status: "draft" | "review" | "scheduled" | "publishing" | "published" | "partial" | "failed" | "deleted";
  text: string;
  publish_at: string | null;
  brand_id: string | null;
  media_ids: string[];
  /** A thread's posts after the first. Channels on networks without threads post the first only. */
  thread: { text: string; media_ids: string[] }[];
  campaign_id: string | null;
  /** thread_urls: links to the thread's later posts that went out on this channel, in order. */
  channels: { channel_id: string; status: string; text: string | null; settings: Record<string, string>; url: string | null; error: string | null; deleted_at: string | null; thread_urls: (string | null)[] }[];
};

/** What deleting everywhere did on each channel. manual: the network can't delete from here; delete it at url. */
export type ApiUnpublish = {
  deleted: boolean;
  channels: { channel_id: string; name: string; network: string; result: "deleted" | "failed" | "manual" | "skipped"; error: string | null; note: string | null; url: string | null }[];
};

export type ApiWebhook = { id: string; url: string; events: string[]; enabled: boolean; failures: number; last_status: number | null; last_error: string | null; last_delivered_at: string | null; created_at: string };

/** A saved set of channels from one brand. channel_ids: the ones still connected, ready for create_posts. */
export type ApiChannelGroup = { id: string; name: string; brand_id: string | null; channel_ids: string[] };

/** brand_id: the brand the file belongs to, or null for a file of the whole workspace. */
export type ApiMedia = { id: string; name: string; mime: string; size: number; alt: string | null; created_at: string; preview_url: string | null; brand_id: string | null };

/** An AI picture, video or audio file. status: queued and running are still being made; media is set once it's done. credits: what it costs; reason: why Capy picked the model. */
export type ApiGeneration = { id: string; kind: "infographic" | "motion" | "image" | "video" | "audio"; brand_id: string | null; model: string; prompt: string; status: "queued" | "running" | "done" | "failed"; error: string | null; media: ApiMedia | null; credits: number; reason: string | null; created_at: string };
/** A request just started: credits_charged is what it holds now (given back if it fails), credits_left what's left after it. */
export type ApiStarted = ApiGeneration & { credits_charged: number; credits_left: number };
/** The workspace's credits: this period's plan credits, bought credits (they last 12 months) and the total left. */
export type ApiCredits = { plan: string; plan_credits: number; plan_credits_left: number; bought_credits_left: number; credits_left: number; refills_at: string | null };

export type ApiAnalytics = {
  days: number;
  since: string;
  current: { posts: number; reach: number; engagements: number; engagement_rate: number | null; posts_with_results: number };
  previous: { posts: number; reach: number; engagements: number; engagement_rate: number | null; posts_with_results: number };
  best_times: { weekday: string; hour: number }[];
  formats: { format: string; posts: number; average_engagements: number | null }[];
  top_posts: { id: string; channel_id: string; published_at: string; text: string; url: string | null; engagements: number; engagement_rate: number | null }[];
};

export type ApiCampaign = { id: string; name: string; color: string; brand_id: string | null; scheduled: number; published: number; failed: number; drafts: number; engagements: number };

/** One comment, reply, mention or message in the Inbox. from_us: the channel's own answer (sent from here or on the
 *  network). status: open until it's answered or marked done. url: the message on its network, when it has one. */
export type ApiInboxItem = {
  id: string;
  channel_id: string;
  thread_id: string;
  kind: InboxKind;
  author_name: string;
  author_handle: string | null;
  author_avatar_url: string | null;
  text: string;
  url: string | null;
  created_at: string;
  from_us: boolean;
  liked: boolean;
  hidden: boolean;
  status: InboxStatus;
};

/** A thread in the list, shown by its newest message from someone else. count and open_count: its messages (not ours)
 *  and how many are still open, among the newest 400 that match. */
export type ApiInboxThread = { channel_id: string; thread_id: string; last: ApiInboxItem; count: number; open_count: number };

/** open_count: open messages on every channel the key may use. errors: why reading stopped on a channel (a
 *  permission the network wants), by channel id. */
export type ApiInbox = { threads: ApiInboxThread[]; open_count: number; errors: Record<string, string> };

/** Every message in a thread, oldest first, ours included, and the post it's under. */
export type ApiInboxThreadDetail = { post: { text: string | null; url: string | null }; items: ApiInboxItem[] };

export interface Ops {
  brands(): Promise<ApiBrand[]>;
  channels(brandId: string | null): Promise<ApiChannel[]>;
  /** Saved channel groups, to post to many channels at once. */
  channelGroups(): Promise<ApiChannelGroup[]>;
  /** Campaigns, with their posts by status and engagements. */
  campaigns(): Promise<ApiCampaign[]>;
  posts(from: Date, to: Date, brandId: string | null): Promise<ApiPost[]>;
  post(id: string): Promise<ApiPost>;
  create(fields: PostFields & { channelIds: string[]; mode: Mode }): Promise<ApiPost>;
  update(id: string, fields: PostFields): Promise<ApiPost>;
  remove(id: string): Promise<void>;
  /** Delete a published post on its channels (null: every channel it went out on). The record stays. */
  unpublish(id: string, channelIds: string[] | null): Promise<ApiUnpublish>;
  /** Send a post's failed channels again now (null: every failed channel), through savePost like the calendar. */
  retry(id: string, channelIds: string[] | null, fixes?: RetryFixes): Promise<ApiPost>;
  /** Recent events of the brands the key may use, newest first, a page at a time. */
  notifications(q: { limit: number; cursor: Cursor | null; types: NotificationType[] | null; brandId: string | null }): Promise<NotificationPage>;
  media(): Promise<ApiMedia[]>;
  nextSlot(): Promise<string>;
  analytics(days: 7 | 30 | 90, channelId: string | null): Promise<ApiAnalytics>;
  /** Download a picture or video from a public link into the media library. */
  uploadFromLink(url: URL, alt: string | null): Promise<ApiMedia>;
  /** Start an AI picture or video. It lands in the media library when it's done (get_generation). */
  generate(r: GenRequest): Promise<ApiStarted>;
  generation(id: string): Promise<ApiGeneration>;
  /** The workspace's AI credits. */
  credits(): Promise<ApiCredits>;
  webhooks(): Promise<ApiWebhook[]>;
  createWebhook(url: URL, events: string[]): Promise<{ webhook: ApiWebhook; secret: string }>;
  setWebhook(id: string, enabled: boolean): Promise<ApiWebhook>;
  deleteWebhook(id: string): Promise<void>;
  testWebhook(id: string): Promise<void>;
  /** Inbox threads on the channels the key may use, newest first. */
  inbox(q: { status: InboxStatus; channelId: string | null; kind: InboxKind | null }): Promise<ApiInbox>;
  inboxThread(channelId: string, threadId: string): Promise<ApiInboxThreadDetail>;
  /** Answer a message on its network; its thread is done. The answer as saved, or null when it went out but couldn't
   *  be saved here (never send it again). */
  replyInbox(itemId: string, text: string): Promise<ApiInboxItem | null>;
  /** A draft answer from Claude in the brand's voice, to edit before sending. Uses AI credits. */
  suggestInboxReply(itemId: string): Promise<string>;
  likeInbox(itemId: string, on: boolean): Promise<void>;
  /** Mark a whole thread done, or open again. */
  setInboxStatus(channelId: string, threadId: string, status: InboxStatus): Promise<void>;
}

/** Who a key belongs to, as the actions see it. */
export type ApiCtx = {
  keyId: string;
  workspaceId: string;
  workspaceName: string;
  timezone: string;
  userId: string;
  role: "owner" | "admin" | "editor";
  /** The brands the key's person may use, or null for every brand. */
  brandIds: string[] | null;
  /** The key's kind: a person's own key, or a brand key made through the partner API (one brand, as an editor). */
  keyKind?: "member" | "brand";
  /** How the request signed in: an API key from Settings, or an app connected with OAuth (Claude's directory). */
  via?: "key" | "oauth";
  /** For an OAuth app: the redirect addresses it registered, which say which app it is (Claude or another). */
  appRedirects?: string[];
  /** The brand AI credits count against (the app's picked brand). Without it, the one brand in brandIds, if any. */
  spendBrand?: string | null;
};
