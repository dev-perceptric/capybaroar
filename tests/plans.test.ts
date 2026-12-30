// The plans sold now, and the old ones customers keep. They prove: $29, $49 and $99 come with 15, 40 and 200 accounts and
// no monthly credits, a workspace from before the change keeps every number it had, only a subscription started after it
// moves to the new plans, and both tables have the same features (code that only asks about those reads one of them).
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIFETIME, OLD_PLANS, PLANS, TIERS, better, movesToNewPlans, planTable, plansOffered, type PlanId } from "../src/lib/plans";

const AT = "2027-01-05T10:00:00Z";
const IDS = Object.keys(PLANS) as PlanId[];

test("three plans are sold, and there is no free one", () => {
  assert.deepEqual(IDS.filter((id) => PLANS[id].sold).map((id) => [id, PLANS[id].price, PLANS[id].channels, PLANS[id].aiCredits]), [["creator", 29, 15, 0], ["pro", 49, 40, 0], ["agency", 99, 200, 0]]);
  assert.equal(PLANS.free.channels, 0);
  assert.equal(PLANS.free.postsPerMonth, 0);
});

test("a workspace from before keeps its own limits and credits", () => {
  const t = planTable({ old_plans_at: AT });
  assert.deepEqual(IDS.map((id) => [id, t[id].price, t[id].channels, t[id].postsPerMonth, t[id].aiCredits, t[id].members, t[id].brands]), [
    ["free", 0, 3, 30, 0, 1, 1],
    ["solo", 15, 5, null, 300, 1, 1],
    ["creator", 29, 10, null, 1000, 3, 1],
    ["pro", 49, 30, null, 2500, null, 5],
    ["agency", 99, 100, null, 8000, null, null],
  ]);
  assert.equal(planTable({ old_plans_at: null }), PLANS);
});

test("a customer on the old plans moves between those; everyone else picks from the new ones", () => {
  assert.equal(plansOffered({ plan: "creator", old_plans_at: AT }), OLD_PLANS);
  assert.equal(plansOffered({ plan: "free", old_plans_at: AT }), PLANS);
  assert.equal(plansOffered({ plan: "pro", old_plans_at: null }), PLANS);
});

test("only a subscription started after the change moves a workspace", () => {
  const ws = { old_plans_at: AT };
  assert.equal(movesToNewPlans(ws, new Date("2026-08-01T00:00:00Z")), false, "a renewal or a plan change on the subscription they had");
  assert.equal(movesToNewPlans(ws, new Date("2027-02-01T00:00:00Z")), true, "someone who subscribes now");
  assert.equal(movesToNewPlans({ old_plans_at: null }, new Date("2027-02-01T00:00:00Z")), false, "already there");
});

test("both tables have the same features", () => {
  for (const id of IDS) for (const k of ["ai", "approvals", "brandLimits", "reports", "whiteLabel", "bioBadgeOff"] as const) assert.equal(OLD_PLANS[id][k], PLANS[id][k], `${id} ${k}`);
});

test("only Agency and Tier 4 have brand limits: the ledger names them (065_appsumo.sql)", () => {
  assert.deepEqual(IDS.filter((id) => PLANS[id].brandLimits), ["agency"]);
  assert.deepEqual(TIERS.filter((t) => LIFETIME[t].brandLimits), [4]);
});

test("the lifetime tiers are what AppSumo buyers were promised", () => {
  assert.deepEqual(TIERS.map((t) => LIFETIME[t]).map((p) => [p.price, p.channels, p.brands, p.members, p.xAccounts, p.xPosts, p.storageGb, p.approvals, p.reports, p.whiteLabel]), [
    [59, 15, 3, 1, 0, 0, 5, false, false, false],
    [149, 40, 10, 5, 1, 30, 15, true, true, false],
    [299, 100, 30, 15, 2, 50, 50, true, true, true],
    [599, 200, null, null, 5, 100, 100, true, true, true],
  ]);
  for (const t of TIERS) assert.deepEqual([LIFETIME[t].sold, LIFETIME[t].ai, LIFETIME[t].aiCredits, LIFETIME[t].postsPerMonth], [false, true, 0, null]);
  for (const id of IDS) assert.equal(PLANS[id].storageGb, null, "our own plans have no storage limit");
});

test("someone with a plan and a lifetime one gets the better of the two", () => {
  const p = better(PLANS.creator, LIFETIME[3]);
  assert.deepEqual([p.channels, p.xPosts, p.xAccounts, p.members, p.brands, p.whiteLabel, p.storageGb], [100, 100, 2, 15, 30, true, null]);
  assert.equal(better(PLANS.agency, LIFETIME[1]).brands, null);
});
