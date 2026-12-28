import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { adminClient } from "./supabase/server";
import { must, soft } from "./must";
import { trackError } from "./opsdb";
import { mailFrom } from "./mailFrom";
import { claritiaOn, sendClaritia } from "./claritia";
import { appUrl } from "./channels";
import { networkOf, type NetworkId } from "./networks";
import type { TargetCtx } from "./publisher";

// Emails owners and admins when a post fails or a channel needs reconnecting. Each failure is sent once
// (alerts table); a channel's reconnect alert at most once a day. Sent through Claritia, our own email service,
// when CLARITIA_API_KEY is set (ops/emails.sh), else through SMTP_HOST. Off without either.
let transport: Transporter | null = null;
const mailer = () =>
  (transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  }));

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// The wordmark, hosted with the homepage (site/public/brand, from brand/): mail apps don't draw SVG.
const LOGO = "https://capybaroar.com/brand/wordmark-light@2x.png";

/** An email: Capybaroar's logo on top, or the workspace's name in white-label reports. */
function html(title: string, body: string, button: string, href: string, label?: string) {
  const head = label
    ? `<p style="font-size:15px;font-weight:500">${esc(label)}</p>`
    : `<p><img src="${LOGO}" width="136" height="24" alt="Capybaroar" style="display:block;border:0;width:136px;height:auto"></p>`;
  return `<div style="font-family:Inter,Helvetica,Arial,sans-serif;color:#130F0C;max-width:520px">
${head}
<h1 style="font-family:Newsreader,Georgia,'Times New Roman',serif;font-size:28px;line-height:1.15;font-weight:400;letter-spacing:-0.02em">${esc(title)}</h1>
<p style="font-size:14px;color:#6B6560;line-height:1.5;white-space:pre-line">${esc(body)}</p>
<p><a href="${href}" style="display:inline-block;background:#130F0C;color:#FFFFFF;border-radius:999px;padding:12px 22px;text-decoration:none;font-size:14px">${esc(button)}</a></p>
</div>`;
}

/** The same words without HTML, for mail apps and filters that read it. */
const plain = (title: string, body: string, button: string, href: string, label?: string) => [label, title, body, `${button}: ${href}`].filter(Boolean).join("\n\n");

type Built = { subject: string; html: string; text: string };
const built = (subject: string, title: string, body: string, button: string, href: string, label?: string): Built => ({ subject, html: html(title, body, button, href, label), text: plain(title, body, button, href, label) });

/** Throws when nobody could be written to. One email per address through Claritia, so nobody sees anyone else's. */
async function deliver(to: string[], m: Built, extra: { replyTo?: string; headers?: Record<string, string> } = {}) {
  if (!claritiaOn()) return void (await mailer().sendMail({ from: mailFrom(), to, ...m, ...extra }));
  const fromName = /^\s*"?([^"<]+?)"?\s*</.exec(mailFrom())?.[1];
  const done = await Promise.allSettled([...new Set(to)].map((one) => sendClaritia({ to: one, ...m, ...extra, fromName })));
  const failed = done.filter((d) => d.status === "rejected");
  if (failed.length === done.length) throw failed[0]?.reason ?? new Error("no address to write to");
  // Someone got it, so the caller mustn't send it to everyone again.
  for (const f of failed) console.error("mail:", f.reason instanceof Error ? f.reason.message : f.reason);
}

export const mailReady = () => claritiaOn() || !!process.env.SMTP_HOST;

/** The email addresses of these users (skips anyone without one). */
export async function emailsOf(userIds: string[]) {
  const db = adminClient();
  const emails: string[] = [];
  for (const id of [...new Set(userIds)]) {
    const { data } = await db.auth.admin.getUserById(id);
    if (data.user?.email) emails.push(data.user.email);
  }
  return emails;
}

/** One email in the house style: a title, a line and a button. `label` replaces the name on top (a white-label
 *  report). Never throws. */
export async function sendEmail(to: string[], subject: string, mail: { title: string; body: string; button: string; href: string; label?: string }) {
  if (!mailReady() || !to.length) return false;
  try {
    await deliver(to, built(subject, mail.title, mail.body, mail.button, mail.href, mail.label));
    return true;
  } catch (e) {
    console.error("mail:", e instanceof Error ? e.message : e);
    return false;
  }
}

/** An email built elsewhere (getting-started emails, src/lib/nurtureMail.ts): its HTML and plain text, with a
 *  reply-to and headers like List-Unsubscribe. Throws, so the caller can give its claim back. */
export async function sendBuiltMail(to: string, m: Built, extra: { replyTo?: string; headers?: Record<string, string> } = {}) {
  if (!mailReady()) throw new Error("Email isn't set up");
  await deliver([to], { subject: m.subject, html: m.html, text: m.text }, extra);
}

/** Approvals: tell approvers a post is waiting, or tell its author it was approved or sent back. Never throws. */
export async function sendReviewMail(kind: "submitted" | "approved" | "rejected", p: { workspaceId: string; brandId: string | null; brandName: string; text: string; authorId: string | null; comment?: string }) {
  if (!mailReady()) return;
  try {
    const db = adminClient();
    const preview = p.text.trim().slice(0, 140) || "A post";
    let ids: string[] = [];
    if (kind === "submitted") {
      const { data } = must(await db.from("members").select("user_id, role, brand_ids").eq("workspace_id", p.workspaceId).in("role", ["owner", "admin", "client"]));
      ids = (data ?? []).filter((m) => m.role !== "client" || !m.brand_ids || (p.brandId && (m.brand_ids as string[]).includes(p.brandId))).map((m) => m.user_id as string);
      ids = ids.filter((id) => id !== p.authorId);
    } else if (p.authorId) ids = [p.authorId];
    const to = await emailsOf(ids);
    const href = `${appUrl()}/calendar`;
    if (kind === "submitted") await sendEmail(to, `A ${p.brandName} post needs approval`, { title: `A ${p.brandName} post needs approval`, body: preview, button: "Review", href });
    else if (kind === "approved") await sendEmail(to, `Your ${p.brandName} post was approved`, { title: `Your ${p.brandName} post was approved`, body: preview, button: "Open the calendar", href });
    else await sendEmail(to, `Your ${p.brandName} post needs changes`, { title: `Your ${p.brandName} post needs changes`, body: p.comment ? `${p.comment}\n\n${preview}` : preview, button: "Open the post", href });
  } catch (e) {
    console.error("review mail:", e instanceof Error ? e.message : e);
  }
}

export async function sendAlert(kind: "post_failed" | "reconnect", t: Pick<TargetCtx, "workspaceId" | "channelId" | "channelName" | "network"> & { id?: string; postId?: string }, error: string) {
  if (!mailReady()) return;
  let claimed: string | null = null;
  const db = adminClient();
  try {
    const ref = kind === "post_failed" ? `${t.id}:${new Date().toISOString().slice(0, 13)}` : `${t.channelId}:${new Date().toISOString().slice(0, 10)}`;
    const { error: dup } = await db.from("alerts").insert({ workspace_id: t.workspaceId, kind, ref });
    if (dup?.code === "23505") return; // already sent
    if (dup) throw new Error(dup.message);
    claimed = ref;
    const { data: members } = must(await db.from("members").select("user_id").eq("workspace_id", t.workspaceId).in("role", ["owner", "admin"]));
    const emails = await emailsOf((members ?? []).map((m) => m.user_id as string));
    if (!emails.length) return;
    const net = networkOf(t.network as NetworkId)?.name ?? t.network;
    const mail =
      kind === "post_failed"
        ? built(`A post to ${t.channelName} didn't go out`, `A post to ${t.channelName} (${net}) didn't go out`, error, "Open the calendar", `${appUrl()}/calendar`)
        : built(`Reconnect ${t.channelName}`, `Reconnect ${t.channelName} (${net})`, `${net} stopped accepting posts from Capybaroar: ${error}. Scheduled posts to it wait until you reconnect.`, "Reconnect", `${appUrl()}/channels`);
    await deliver(emails, mail);
  } catch (e) {
    // Nobody was told: give the claim back, so the next failure can be sent, and let us know.
    if (claimed) soft("alert claim", await db.from("alerts").delete().eq("workspace_id", t.workspaceId).eq("kind", kind).eq("ref", claimed));
    console.error("alert:", e instanceof Error ? e.message : e);
    void trackError(e, "alert email");
  }
}
