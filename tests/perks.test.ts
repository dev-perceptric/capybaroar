// Locked features. They prove: each plan is shown only what the plans above it add, each thing sits under the first
// plan that has it, a thing the plan already has is never locked, the top plan sees nothing, and the numbers in the
// copy are the plan table's own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PLANS, type Plan, type PlanId } from "../src/lib/plans";
import { perksLine, plansAhead } from "../src/lib/perks";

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
  assert.equal(title("team"), "3 members");
  assert.equal(title("credits"), "1,000 monthly AI credits");
  assert.equal(title("brands"), "5 brands");
  assert.deepEqual(ahead.map((p) => [p.name, p.price, p.line]), [
    ["Creator", 29, "10 channels, 3 members, 1,000 monthly AI credits"],
    ["Pro", 49, "30 channels, unlimited members, 2,500 monthly AI credits"],
    ["Agency", 99, "100 channels, unlimited members, 8,000 monthly AI credits"],
  ]);
});

test("the sidebar's line names two and counts the rest", () => {
  assert.equal(perksLine(plansAhead(PLANS, "creator")), "Reports, approvals and 4 more");
  assert.equal(perksLine([{ ...plansAhead(PLANS, "pro")[0], perks: plansAhead(PLANS, "pro")[0].perks.slice(0, 2) }]), "Branded reports and credit limits");
  assert.equal(perksLine([]), "");
});
