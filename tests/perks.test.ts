// Locked features. They prove: each plan is shown only what the plans above it add, each thing sits under the first
// plan that has it, a thing the plan already has is never locked, the top plan sees nothing, and the numbers in the
// copy are the plan table's own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { OLD_PLANS, PLANS as NOW, type Plan, type PlanId } from "../src/lib/plans";
import { perksLine, plansAhead } from "../src/lib/perks";

// The old table has all four plans, so it covers every perk. The plans sold now have their own test below.
const PLANS = OLD_PLANS;
const shown = (id: PlanId, plans = PLANS) => Object.fromEntries(plansAhead(plans, id).map((p) => [p.id, p.perks.map((k) => k.key)]));

const SOLO = ["ai", "posts", "badge"];
const CREATOR = ["team", "channels", "credits"];
const PRO = ["reports", "approvals", "brands"];
const AGENCY = ["whiteLabel", "brandLimits", "allBrands"];

test("each plan sees what the plans above it add, cheapest first", () => {
  assert.deepEqual(shown("free"), { solo: SOLO, creator: CREATOR, pro: PRO, agency: AGENCY });
  assert.deepEqual(shown("solo"), { creator: CREATOR, pro: PRO, agency: AGENCY });
  assert.deepEqual(shown("creator"), { pro: PRO, agency: AGENCY });
  assert.deepEqual(shown("pro"), { agency: AGENCY });
  assert.deepEqual(Object.keys(shown("free")), ["solo", "creator", "pro", "agency"]);
});

test("the top plan has nothing locked", () => {
  assert.deepEqual(plansAhead(PLANS, "agency"), []);
});

test("locks follow the plan table", () => {
  const plans: Record<PlanId, Plan> = { ...PLANS, creator: { ...PLANS.creator, reports: true } };
  assert.deepEqual(shown("solo", plans).creator, [...CREATOR, "reports"]);
  assert.deepEqual(shown("creator", plans).pro, ["approvals", "brands"]);
});

test("a plan that adds nothing is left out", () => {
  const plans: Record<PlanId, Plan> = { ...PLANS, creator: { ...PLANS.solo, name: "Creator" } };
  assert.equal("creator" in shown("solo", plans), false);
});

test("numbers come from the plan", () => {
  const ahead = plansAhead(PLANS, "solo");
  const title = (k: string) => ahead.flatMap((p) => p.perks).find((p) => p.key === k)?.title;
  assert.equal(title("channels"), "10 channels");
  assert.equal(title("team"), "A team of 3");
  assert.equal(title("credits"), "1,000 AI credits a month");
  assert.equal(title("brands"), "Room for 5 brands");
  assert.deepEqual(ahead.map((p) => [p.name, p.price, p.line]), [
    ["Creator", 29, "10 channels, a team of 3, 1,000 AI credits a month"],
    ["Pro", 49, "30 channels, unlimited team, 2,500 AI credits a month"],
    ["Agency", 99, "100 channels, unlimited team, 8,000 AI credits a month"],
  ]);
});

test("the sidebar's line names two and counts the rest", () => {
  assert.equal(perksLine(plansAhead(PLANS, "creator")), "Reports, approvals and 4 more");
  assert.equal(perksLine([{ ...plansAhead(PLANS, "pro")[0], perks: plansAhead(PLANS, "pro")[0].perks.slice(0, 2) }]), "Your logo on reports and credit limits");
  assert.equal(perksLine([]), "");
});

test("the plans sold now: Solo never shows, and no monthly credits are promised", () => {
  assert.deepEqual(shown("free", NOW), { creator: ["ai", "posts", "badge", "team", "channels", "brands"], pro: ["reports", "approvals"], agency: AGENCY });
  assert.deepEqual(plansAhead(NOW, "creator").map((p) => p.line), ["40 channels, unlimited team", "200 channels, unlimited team"]);
  assert.deepEqual(plansAhead(NOW, "agency"), []);
});
