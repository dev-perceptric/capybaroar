// What apps that sign in (Claude, ChatGPT) read when a plan's limit stops something. OpenAI's plugin guidelines (5.1) let
// a tool say why something isn't available, but not promote an upgrade or sell credits, so those sentences are left out.
// The app itself and API keys keep them. Pure, covered by tests/planText.test.ts.

const OFFER = /(^|(?<=\.)\s+)(?:Upgrade to|Pick a plan to|Buy more)\b[^.]*(?:\.|$)/g;

/** "Your plan allows 30 scheduled posts a month. Upgrade to schedule more." keeps only its first sentence. */
export const planText = (text: string) => text.replace(OFFER, "").trim() || "Your plan doesn't include this.";
