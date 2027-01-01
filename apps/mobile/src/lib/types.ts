// What /api/mobile and /api/v1 answer, as far as the app reads it (src/lib/mobile/posts.ts and src/lib/api/types.ts).

export type PostStatus = "draft" | "review" | "scheduled" | "publishing" | "published" | "partial" | "failed" | "deleted";

export type Post = {
  id: string;
  status: PostStatus;
  text: string;
  publish_at: string | null;
  brand_id: string | null;
  brand_name: string | null;
  /** It also goes to YouTube, so it's only changed or approved on the web. */
  web_only: boolean;
  thread: { text: string }[];
  channels: { channel_id: string; name: string; network: string; status: string; text: string | null; url: string | null; error: string | null }[];
  media: { id: string; mime: string; url: string | null; preview_url: string | null; alt: string | null }[];
};

export type Me = {
  user_id: string;
  role: "owner" | "admin" | "editor" | "client";
  can_approve: boolean;
  workspace: { id: string; name: string; timezone: string };
  brands: { id: string; name: string }[];
};

export type Setting = { key: string; label: string; kind: string; required: boolean; options?: string[]; only_when?: { key: string; value: string | string[] } };
export type Channel = {
  id: string;
  network: string;
  network_name: string;
  name: string;
  status: "active" | "reconnect";
  brand_id: string | null;
  character_limit: number;
  needs_media: boolean;
  settings: Setting[];
};

/** A network to connect, and what it asks for (src/lib/mobile/connect.ts). */
export type Network = { id: string; name: string; kind: "sign_in" | "form" | "web"; fields: { key: string; label: string; placeholder: string | null; secret: boolean; optional: boolean }[]; steps: string[]; open: { label: string; href: string } | null };

/** The workspace's plan, and the plans the app sells (src/lib/mobile/plan.ts). The App Store has the prices. */
export type PlanInfo = {
  plan: { id: string; name: string; billed_by: "apple" | "stripe" | null; trial_days: number; ended: boolean; past_due: boolean; period_end: string | null; renews: boolean; facts: string[] };
  can_buy: boolean;
  can_manage: boolean;
  account_token: string;
  plans: { id: string; name: string; product_id: string; facts: string[]; problem: string | null }[];
};

export type InboxItem = { id: string; channel_id: string; thread_id: string; kind: "comment" | "reply" | "mention" | "dm"; author_name: string; text: string; url: string | null; created_at: string; from_us: boolean; liked: boolean; hidden: boolean; status: "open" | "done" };
export type InboxThread = { channel_id: string; thread_id: string; last: InboxItem; count: number; open_count: number };
export type Inbox = { threads: InboxThread[]; open_count: number };
export type ThreadDetail = { post: { text: string | null; url: string | null }; items: InboxItem[] };

export const ALERTS = ["post.in_review", "post.rejected", "post.failed", "channel.reconnect"] as const;
export type AlertType = (typeof ALERTS)[number];
