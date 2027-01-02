// Creates Libertino's credit packs and plans, with the ids and prices from its own setup file (apps/mobile/scripts/
// app-store-setup.mjs). It adds what's missing and never changes a price that's there.
import { readFileSync } from 'node:fs';
import { call, change, create, find, link, list, picture, wait } from './api.mjs';
const BUNDLE = 'chat.libertino.app', NOTICES = 'https://api.libertino.chat/billing/apple', GROUP = 'Libertino plans';
const PACKS = [['500', '500 credits', 4.99], ['1000', '1,000 credits', 9.99], ['2500', '2,500 credits', 24.99], ['5000', '5,000 credits', 49.99]];
const PLANS = [['agency', 'Agency', 58.99, 1, 30], ['creator', 'Creator', 28.99, 2, 5]];
const shot = (f) => readFileSync(new URL(`libertino/${f}`, import.meta.url));
const app = (await list(`/v1/apps?filter[bundleId]=${BUNDLE}&limit=10`)).find((a) => a.attributes.bundleId === BUNDLE);
const places = (await list('/v1/territories?limit=200')).map(({ id }) => ({ type: 'territories', id }));
const proof = async (type, path, file, rel) => { const old = await find(path); if (!old) await picture(type, file, shot(file), rel); };
const atPrice = (points, usd, name) => { const p = points.find((x) => Number(x.attributes.customerPrice) === usd); if (!p) throw new Error(`Apple has no price of $${usd} for ${name}`); return p; };

const packs = await list(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`);
const pack = async ([n, name, usd]) => {
  const productId = `chat.libertino.credits.${n}`;
  const { id } = packs.find((p) => p.attributes.productId === productId) ?? await create('inAppPurchases', { name, productId, inAppPurchaseType: 'CONSUMABLE', reviewNote: 'Credits pay for the pictures, videos, voices and songs a person makes in the app. They don’t expire.' }, { app: link('apps', app.id) }, 'v2');
  const it = { inAppPurchaseV2: link('inAppPurchases', id) };
  if (!(await list(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`)).length) await create('inAppPurchaseLocalizations', { name, locale: 'en-US', description: 'For pictures, videos, voices and songs' }, it);
  if (!(await find(`/v2/inAppPurchases/${id}/inAppPurchaseAvailability`))) await create('inAppPurchaseAvailabilities', { availableInNewTerritories: true }, { inAppPurchase: link('inAppPurchases', id), availableTerritories: { data: places } });
  const schedule = await find(`/v2/inAppPurchases/${id}/iapPriceSchedule`);
  const set = schedule ? await list(`/v1/inAppPurchasePriceSchedules/${schedule.id}/manualPrices?limit=50`).catch(() => []) : [];
  if (!set.length) {
    const point = atPrice(await list(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=USA&limit=8000`), usd, name);
    const price = '${price}';
    await call('POST', '/v1/inAppPurchasePriceSchedules', {
      data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: link('inAppPurchases', id), baseTerritory: link('territories', 'USA'), manualPrices: { data: [{ type: 'inAppPurchasePrices', id: price }] } } },
      included: [{ type: 'inAppPurchasePrices', id: price, attributes: { startDate: null }, relationships: { ...it, inAppPurchasePricePoint: link('inAppPurchasePricePoints', point.id) } }],
    });
  }
  await proof('inAppPurchaseAppStoreReviewScreenshots', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`, 'review-credits.jpg', it);
};
for (const p of PACKS) await pack(p);

const group = (await list(`/v1/apps/${app.id}/subscriptionGroups?limit=50`)).find((g) => g.attributes.referenceName === GROUP) ?? await create('subscriptionGroups', { referenceName: GROUP }, { app: link('apps', app.id) });
if (!(await list(`/v1/subscriptionGroups/${group.id}/subscriptionGroupLocalizations?limit=50`)).length) await create('subscriptionGroupLocalizations', { name: GROUP, locale: 'en-US' }, { subscriptionGroup: link('subscriptionGroups', group.id) });
const plans = await list(`/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`);
for (const [n, name, usd, groupLevel, accounts] of PLANS) {
  const productId = `chat.libertino.plans.${n}`;
  const { id } = plans.find((p) => p.attributes.productId === productId) ?? await create('subscriptions', { name, productId, subscriptionPeriod: 'ONE_MONTH', groupLevel, familySharable: false, reviewNote: `Lets a person connect ${accounts} of their own social accounts and post to them from the Social page, which opens from the menu at the top left.` }, { group: link('subscriptionGroups', group.id) });
  const sub = { subscription: link('subscriptions', id) };
  if (!(await list(`/v1/subscriptions/${id}/subscriptionLocalizations?limit=50`)).length) await create('subscriptionLocalizations', { name, locale: 'en-US', description: `Post to ${accounts} social accounts` }, sub);
  if (!(await find(`/v1/subscriptions/${id}/subscriptionAvailability`))) await create('subscriptionAvailabilities', { availableInNewTerritories: true }, { ...sub, availableTerritories: { data: places } });
  const has = new Set((await list(`/v1/subscriptions/${id}/prices?include=territory&limit=200`)).map((p) => p.relationships.territory.data.id));
  const usa = atPrice(await list(`/v1/subscriptions/${id}/pricePoints?filter[territory]=USA&limit=8000`), usd, name);
  const all = [['USA', usa.id], ...(await list(`/v1/subscriptionPricePoints/${usa.id}/equalizations?include=territory&limit=8000`)).map((p) => [p.relationships.territory.data.id, p.id])].filter(([t]) => !has.has(t));
  const price = ([t, p]) => create('subscriptionPrices', { startDate: null }, { ...sub, territory: link('territories', t), subscriptionPricePoint: link('subscriptionPricePoints', p) });
  // The US first: Apple wants one price before the rest.
  if (all[0]?.[0] === 'USA') await price(all.shift());
  await Promise.all([0, 1, 2, 3, 4].map(async () => { for (let p; (p = all.shift());) await price(p); }));
  await proof('subscriptionAppStoreReviewScreenshots', `/v1/subscriptions/${id}/appStoreReviewScreenshot`, 'review-plans.jpg', sub);
}
await change('apps', app.id, { subscriptionStatusUrl: NOTICES, subscriptionStatusUrlVersion: 'V2', subscriptionStatusUrlForSandbox: NOTICES, subscriptionStatusUrlVersionForSandbox: 'V2' });
let rows;
for (let i = 0; i < 20; i++) {
  rows = [...await list(`/v1/apps/${app.id}/inAppPurchasesV2?limit=50`), ...await list(`/v1/subscriptionGroups/${group.id}/subscriptions?limit=50`)];
  if (rows.every((r) => r.attributes.state === 'READY_TO_SUBMIT')) break;
  await wait(5000);
}
for (const r of rows) console.log(`  ${r.attributes.productId}: ${r.attributes.state}`);
process.exit(rows.length === 6 && rows.every((r) => r.attributes.state === 'READY_TO_SUBMIT') ? 0 : 1);
