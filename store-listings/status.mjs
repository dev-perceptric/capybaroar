// Only reads: what each app still needs in App Store Connect. Never prints contact details.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';
const { KEY_ID, ISSUER_ID, KEY } = process.env;
const b64 = (v) => Buffer.from(v).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const body = `${b64(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' }))}.${b64(JSON.stringify({ iss: ISSUER_ID, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' }))}`;
const token = `${body}.${sign('sha256', Buffer.from(body), { key: createPrivateKey(KEY), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
const get = async (path) => {
  const res = await fetch('https://api.appstoreconnect.apple.com' + path, { headers: { authorization: `Bearer ${token}` } });
  const a = await res.json().catch(() => ({}));
  return res.ok ? a : { none: res.status, why: a.errors?.[0]?.detail };
};
const said = (r, f) => (r.none ? (r.none === 404 ? 'not set' : `error ${r.none} ${r.why ?? ''}`) : f(r.data));
const one = async (a) => {
  const out = [`\n== ${a.app}`];
  const app = (await get(`/v1/apps?filter[bundleId]=${a.bundle}&limit=10`)).data.find((x) => x.attributes.bundleId === a.bundle);
  const version = (await get(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=1`)).data[0];
  const info = (await get(`/v1/apps/${app.id}/appInfos?limit=5`)).data[0];
  const [builds, picked, age, price, places, review, iaps, groups] = await Promise.all([
    get(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=3`), get(`/v1/appStoreVersions/${version.id}/build`), get(`/v1/appInfos/${info.id}/ageRatingDeclaration`),
    get(`/v1/apps/${app.id}/appPriceSchedule`), get(`/v1/apps/${app.id}/appAvailabilityV2`), get(`/v1/appStoreVersions/${version.id}/appStoreReviewDetail`),
    get(`/v1/apps/${app.id}/inAppPurchasesV2?limit=50`), get(`/v1/apps/${app.id}/subscriptionGroups?limit=20`)]);
  out.push(`  version ${version.attributes.versionString} ${version.attributes.appVersionState}; copyright ${version.attributes.copyright ? 'set' : 'not set'}; content rights ${app.attributes.contentRightsDeclaration ?? 'not set'}`);
  out.push(`  builds ${said(builds, (d) => d.map((b) => `${b.attributes.version} ${b.attributes.processingState}${b.attributes.expired ? ' expired' : ''} encryption=${b.attributes.usesNonExemptEncryption}`).join(', ') || 'none')}; picked ${said(picked, (d) => d?.attributes.version ?? 'none')}`);
  out.push(`  age ${said(age, (d) => `${Object.values(d.attributes).filter((v) => v !== null).length} of ${Object.keys(d.attributes).length} answered`)}; rating ${info.attributes.appStoreAgeRating ?? 'none'}; price ${said(price, (d) => (d ? 'set' : 'not set'))}; countries ${said(places, (d) => (d ? 'set' : 'not set'))}`);
  out.push(`  review contact ${said(review, (d) => (d ? `phone ${d.attributes.contactPhone ? 'yes' : 'no'}, login needed ${d.attributes.demoAccountRequired}, login given ${d.attributes.demoAccountName ? 'yes' : 'no'}, notes ${d.attributes.notes ? 'yes' : 'no'}` : 'not set'))}`);
  out.push(`  packs ${said(iaps, (d) => d.map((i) => `${i.attributes.productId} ${i.attributes.state}`).join(', ') || 'none')}`);
  for (const g of groups.data ?? []) out.push(`  plans "${g.attributes.referenceName}": ${said(await get(`/v1/subscriptionGroups/${g.id}/subscriptions?limit=50`), (d) => d.map((s) => `${s.attributes.productId} ${s.attributes.subscriptionPeriod} ${s.attributes.state}`).join(', ') || 'none')}`);
  if (!groups.data?.length) out.push(`  plans ${said(groups, () => 'none')}`);
  return out.join('\n');
};
for (const r of await Promise.allSettled(JSON.parse(readFileSync(new URL('listings.json', import.meta.url))).map(one))) console.log(r.value ?? `PROBLEM ${r.reason?.message}`);
