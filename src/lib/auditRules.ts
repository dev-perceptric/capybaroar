// The audit log, the pure half: which actions exist, how they read, and the CSV download. No Supabase, so tests run it.

/** Every action the log records, with how Settings shows it. Add new ones here first. */
export const AUDIT_ACTIONS = {
  "auth.sign_in": "Sign-in",
  "auth.sign_in_failed": "Failed sign-in",
  "auth.password_reset": "Password reset",
  "auth.new_device": "Sign-in on a new device",
  "auth.sign_out": "Sign-out",
  "auth.sign_out_others": "Sign-out of other devices",
  "auth.secured": "Sign-out of all devices from an alert email",
  "auth.password_leaked": "Sign-in with a leaked password",
  "auth.mfa_enabled": "2FA enabled",
  "auth.mfa_disabled": "2FA disabled",
  "auth.mfa_required": "2FA requirement changed",
  "member.invited": "Member invited",
  "member.invite_withdrawn": "Invite withdrawn",
  "member.joined": "Member joined",
  "member.role_changed": "Role changed",
  "member.brands_changed": "Member brands changed",
  "member.removed": "Member removed",
  "member.left": "Member left",
  "brand.created": "Brand added",
  "brand.renamed": "Brand renamed",
  "brand.deleted": "Brand deleted",
  "brand.approval_changed": "Approval setting changed",
  "brand.review_link_changed": "Review link changed",
  "brand.connect_link_created": "Channel connection link created",
  "channel.connected": "Channel connected",
  "channel.removed": "Channel removed",
  "channel.moved": "Channel moved",
  "post.deleted": "Post deleted",
  "post.deleted_everywhere": "Post deleted on the networks",
  "post.edited_live": "Published post edited",
  "post.retried": "Failed posts retried",
  "media.deleted": "File deleted",
  "automation.created": "Automation created",
  "automation.changed": "Automation changed",
  "automation.deleted": "Automation deleted",
  "api_key.created": "API key created",
  "api_key.deleted": "API key deleted",
  "app.connected": "App connected",
  "app.disconnected": "App disconnected",
  "webhook.created": "Webhook added",
  "webhook.changed": "Webhook changed",
  "webhook.deleted": "Webhook deleted",
  "billing.plan_changed": "Plan changed",
  "billing.limit_changed": "Credit limit changed",
  "workspace.renamed": "Workspace renamed",
  "workspace.settings_changed": "Workspace settings changed",
  "workspace.deletion_requested": "Workspace deletion requested",
  "data.exported": "Data exported",
  "account.deleted": "Account deleted",
} as const;
export type AuditAction = keyof typeof AUDIT_ACTIONS;
export const isAuditAction = (v: string): v is AuditAction => v in AUDIT_ACTIONS;
export const actionLabel = (a: string) => (isAuditAction(a) ? AUDIT_ACTIONS[a] : a);

export type AuditEvent = {
  workspaceId: string | null;
  actorId?: string | null;
  actorKind?: "user" | "api" | "app" | "review_link" | "system";
  actorLabel?: string | null;
  action: AuditAction;
  target?: { type: string; id?: string | null; label?: string | null } | null;
  meta?: Record<string, unknown>;
  ip?: string | null;
};

const SECRET = /(token|secret|password|key|authorization|cookie)/i;
/** Meta without anything that looks like a secret, with short values, so the log never stores a credential. */
export function safeMeta(meta: Record<string, unknown> = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta).slice(0, 20)) {
    if (SECRET.test(k)) continue;
    if (v == null || typeof v === "number" || typeof v === "boolean") out[k] = v;
    else if (typeof v === "string") out[k] = v.slice(0, 200);
    else if (Array.isArray(v)) out[k] = v.slice(0, 20).map((x) => (typeof x === "string" ? x.slice(0, 100) : x));
    else out[k] = JSON.stringify(v).slice(0, 200);
  }
  return out;
}

export type AuditRow = { created_at: string; actor_label: string | null; actor_kind: string; action: string; target_type: string | null; target_label: string | null; meta: Record<string, unknown> };

/** One CSV cell: quoted, with formulas defused so a spreadsheet never runs what someone typed into a name. */
export function csvCell(v: unknown): string {
  let s = v == null ? "" : typeof v === "string" ? v : JSON.stringify(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function auditCsv(rows: AuditRow[]): string {
  const head = ["Time (UTC)", "Actor", "Kind", "Action", "Target type", "Target", "Details"];
  const lines = rows.map((r) => [r.created_at, r.actor_label ?? "", r.actor_kind, actionLabel(r.action), r.target_type ?? "", r.target_label ?? "", Object.keys(r.meta ?? {}).length ? r.meta : ""].map(csvCell).join(","));
  return [head.map(csvCell).join(","), ...lines].join("\r\n") + "\r\n";
}
