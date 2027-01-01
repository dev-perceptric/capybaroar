import { ErrorCode, fetchProducts, finishTransaction, getAvailablePurchases, getTransactionJwsIOS, initConnection, purchaseErrorListener, purchaseUpdatedListener, requestPurchase, restorePurchases, showManageSubscriptionsIOS, type Purchase } from "expo-iap";
import { ApiProblem, api, queries } from "./api";
import { toast } from "./toast";

// Plans through the App Store. The iPhone takes the payment, our server checks Apple's signature and turns the plan on,
// and only then is the purchase marked as done. Until then the App Store hands it to us again each time the app opens.

let up: Promise<void> | null = null;
const ready = () =>
  (up ??= initConnection().then(
    (on) => {
      if (!on) throw new Error("The App Store isn't available");
    },
  ).catch((e) => {
    up = null;
    throw e;
  }));

const sending = new Map<string, Promise<boolean>>();
/** Gives one purchase to our server, then marks it as done. True when it's for the workspace that's open. */
function deliver(p: Purchase): Promise<boolean> {
  const had = sending.get(p.id);
  if (had) return had;
  const work = (async () => {
    // The signed purchase itself: three parts, the first one JSON.
    const transaction = p.purchaseToken?.startsWith("eyJ") ? p.purchaseToken : await getTransactionJwsIOS(p.productId);
    if (!transaction) throw new Error("The App Store sent no signed purchase");
    const { here } = await api<{ here: boolean }>("/mobile/plan", { body: { transaction } });
    await finishTransaction({ purchase: p, isConsumable: false }).catch((e) => console.warn("[store]", e));
    await queries.invalidateQueries({ queryKey: ["plan"] });
    return here;
  })().finally(() => sending.delete(p.id));
  sending.set(p.id, work);
  return work;
}

/** Runs while someone is signed in: takes purchases that finish later, like one a parent approves, and brings the server
 *  up to date with what this Apple Account pays for. */
export function watchStore(): () => void {
  const late = (e: unknown) => console.warn("[store]", e instanceof Error ? e.message : e);
  const got = purchaseUpdatedListener((p) => void (p.purchaseState === "purchased" && deliver(p).catch(late)));
  const bad = purchaseErrorListener((e) => late(e.message));
  ready().then(() => getAvailablePurchases()).then((all) => Promise.all(all.map(deliver))).catch(late);
  return () => {
    got.remove();
    bad.remove();
  };
}

/** What each plan costs here, in the person's own money, by product id. */
export async function prices(products: string[]): Promise<Record<string, string>> {
  await ready();
  const all = (await fetchProducts({ skus: products, type: "subs" })) ?? [];
  const out = Object.fromEntries(all.map((p) => [p.id, p.displayPrice]));
  if (!products.some((p) => out[p])) throw new Error("No prices");
  return out;
}

const is = (e: unknown, ...codes: ErrorCode[]) => codes.includes((e as { code?: ErrorCode })?.code as ErrorCode);
const PAID = "Your payment went through, but we couldn’t turn on the plan yet. Open the app again in a minute and it’ll be there.";

/** Buys a plan for a workspace. Null when it's on or they changed their mind, or what went wrong in words. */
export async function buy(product: string, workspace: string): Promise<string | null> {
  try {
    await ready();
    // One Apple Account pays for one plan: buying here would take it away from the other workspace.
    const other = (await getAvailablePurchases()).find((p) => "appAccountToken" in p && p.appAccountToken && p.appAccountToken.toLowerCase() !== workspace);
    if (other) return "This Apple Account already pays for a plan in another workspace.";
    const r = await requestPurchase({ request: { apple: { sku: product, appAccountToken: workspace } }, type: "subs" });
    const bought = (Array.isArray(r) ? r : r ? [r] : []).filter((p) => p.purchaseState === "purchased");
    if (!bought.length) {
      toast({ text: "Waiting for approval. Your plan starts once it’s approved." }, 6000);
      return null;
    }
    await Promise.all(bought.map(deliver)).catch((e) => {
      console.warn("[store]", e);
      throw new ApiProblem(PAID);
    });
    return null;
  } catch (e) {
    if (is(e, ErrorCode.UserCancelled)) return null;
    if (is(e, ErrorCode.DeferredPayment, ErrorCode.Pending)) {
      toast({ text: "Waiting for approval. Your plan starts once it’s approved." }, 6000);
      return null;
    }
    if (e instanceof ApiProblem) return e.message;
    console.warn("[store]", e);
    return "The App Store couldn’t finish that. Please try again.";
  }
}

/** Looks for a plan this Apple Account already pays for. Answers what to tell them. */
export async function restore(): Promise<{ text: string; bad?: boolean } | null> {
  try {
    await ready();
    await restorePurchases();
    const all = await getAvailablePurchases();
    if (!all.length) return { text: "This Apple Account has no Capybaroar plan" };
    return (await Promise.all(all.map(deliver))).some(Boolean) ? { text: "Your plan is back" } : { text: "This Apple Account pays for a plan in another workspace" };
  } catch (e) {
    if (is(e, ErrorCode.UserCancelled)) return null;
    return { text: e instanceof ApiProblem ? e.message : "The App Store couldn’t be reached. Please try again.", bad: true };
  }
}

/** Apple's own page to change or cancel the plan, then a look at what changed. */
export async function managePlan(): Promise<void> {
  await ready();
  await showManageSubscriptionsIOS();
  await Promise.all((await getAvailablePurchases()).map(deliver));
  await queries.invalidateQueries({ queryKey: ["plan"] });
}
