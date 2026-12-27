// Answering one claimed comment, step by step, with everything outside passed in, so tests run it against fakes.
// The rule that matters most: once a send has started, whatever happens next, that comment is never sent to again.

import { mayGoOut, planFor, type AiAnswer, type Reason, type Settings } from "./autoReplyRules";

export type Claim = { itemId: string; workspaceId: string; channelId: string };
export type Comment = {
  open: boolean;
  text: string;
  /** Someone on the team already answered in this thread: the conversation is theirs. */
  person: boolean;
  author: string | null;
  limit: number;
  avoid: string[];
  /** The brand's own words an answer may take facts from. */
  sources: string[];
};
export type Outcome = { status: "sent" | "left" | "failed"; how?: "rule" | "ai"; reason?: string };

export type Deps<C extends Comment = Comment> = {
  settings(c: Claim): Promise<(Settings & { active: boolean }) | null>;
  comment(c: Claim): Promise<C>;
  /** Read again right before sending: still on, and nobody answered meanwhile. */
  still(c: Claim): Promise<boolean>;
  /** Claude's answer, or null when it gave none that can be used. */
  write(c: Claim, comment: C, s: Settings): Promise<AiAnswer | null>;
  /** Runs an AI answer at its price: charged when it goes out, nothing when `run` throws. */
  charged(c: Claim, run: () => Promise<void>): Promise<void>;
  send(c: Claim, text: string): Promise<void>;
  finish(c: Claim, o: Outcome): Promise<void>;
  /** Why the channel can't answer, for the settings list. Null clears it. */
  problem(c: Claim, message: string | null): Promise<void>;
};

class Left extends Error {
  constructor(public reason: Reason) {
    super(reason);
  }
}

const NO_CREDITS = new Set(["out_of_credits", "brand_limit", "upgrade_required"]);
const text = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 500);

export async function answerOne<C extends Comment>(d: Deps<C>, c: Claim): Promise<Outcome> {
  let sending = false;
  let how: "rule" | "ai" = "rule";
  const send = async (reply: string) => {
    if (!(await d.still(c))) throw new Left("answered");
    sending = true;
    await d.send(c, reply);
  };
  let out: Outcome;
  try {
    const s = await d.settings(c);
    if (!s?.active) throw new Left("off");
    const comment = await d.comment(c);
    if (!comment.open) throw new Left("answered");
    if (comment.person) throw new Left("person");
    const plan = planFor(s, comment.text);
    if (plan.do === "leave") throw new Left(plan.reason);
    if (plan.do === "send") await send(plan.reply);
    else {
      how = "ai";
      await d.charged(c, async () => {
        const a = await d.write(c, comment, s);
        if (!mayGoOut(a, comment)) throw new Left("unsure");
        await send(a.reply);
      });
    }
    out = { status: "sent", how };
  } catch (e) {
    if (e instanceof Left) out = { status: "left", how, reason: e.reason };
    else if (sending) out = { status: "failed", how, reason: text(e) };
    else if (NO_CREDITS.has((e as { code?: string } | null)?.code ?? "")) out = { status: "left", how, reason: "credits" };
    else {
      out = { status: "left", how, reason: "ai_failed" };
      console.error("auto reply:", text(e));
    }
    if (out.status === "failed" || out.reason === "credits") await d.problem(c, text(e)).catch(() => {});
  }
  await d.finish(c, out);
  if (out.status === "sent") await d.problem(c, null).catch(() => {});
  return out;
}
