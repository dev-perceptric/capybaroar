// Puts the words and pictures in this folder into App Store Connect. MODE=look only reads, MODE=fill writes.
// It never submits anything, and leaves age ratings, prices, countries, builds and review contacts alone.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash, createPrivateKey, sign } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const { KEY_ID, ISSUER_ID, KEY, MODE = 'look' } = process.env;
const API = 'https://api.appstoreconnect.apple.com';
const CAN_EDIT = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'];
const SIZES = { large: 'APP_IPHONE_67', medium: 'APP_IPHONE_61' };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const b64 = (v) => Buffer.from(v).toString('base64url');
let pass = { token: '', until: 0 };
const token = () => {
  if (Date.now() > pass.until) {
    const now = Math.floor(Date.now() / 1000);
    const body = `${b64(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' }))}.${b64(JSON.stringify({ iss: ISSUER_ID, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' }))}`;
    pass = { token: `${body}.${sign('sha256', Buffer.from(body), { key: createPrivateKey(KEY), dsaEncoding: 'ieee-p1363' }).toString('base64url')}`, until: Date.now() + 480000 };
  }
  return pass.token;
};
async function call(method, path, body) {
  if (MODE !== 'fill' && method !== 'GET') throw new Error('look mode only reads');
  for (let go = 1; ; go++) {
    const res = await fetch(API + path, { method, headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    if (res.ok) return res.status === 204 ? {} : res.json();
    if ((res.status === 429 || res.status >= 500) && go < 4 && method !== 'POST') { await wait(go * 4000); continue; }
    const answer = await res.json().catch(() => ({}));
    throw new Error(`${res.status} ${method} ${path.split('?')[0]}: ${(answer.errors ?? []).map((e) => e.detail ?? e.title).join(' / ')}`);
  }
}
const list = async (path) => (await call('GET', path)).data;
const link = (type, id) => ({ data: { type, id } });
const change = (type, id, attributes, relationships) => call('PATCH', `/v1/${type}/${id}`, { data: { type, id, ...(attributes && { attributes }), ...(relationships && { relationships }) } });
const create = async (type, attributes, relationships) => (await call('POST', `/v1/${type}`, { data: { type, attributes, relationships } })).data;
const md5 = (bytes) => createHash('md5').update(bytes).digest('hex');
const whole = (p) => p.attributes.assetDeliveryState?.state === 'COMPLETE';

async function pictures(textId, folder) {
  const sets = await list(`/v1/appStoreVersionLocalizations/${textId}/appScreenshotSets?limit=50`);
  for (const [size, display] of Object.entries(SIZES)) {
    const dir = new URL(`${folder}/${size}/`, import.meta.url);
    const files = readdirSync(dir).sort().map((name) => ({ name, bytes: readFileSync(new URL(name, dir)) }));
    const set = sets.find((s) => s.attributes.screenshotDisplayType === display)
      ?? await create('appScreenshotSets', { screenshotDisplayType: display }, { appStoreVersionLocalization: link('appStoreVersionLocalizations', textId) });
    const before = await list(`/v1/appScreenshotSets/${set.id}/appScreenshots?limit=50`);
    const same = before.length === files.length && before.every((p, i) => whole(p) && p.attributes.sourceFileChecksum === md5(files[i].bytes));
    if (!same) {
      for (const old of before) await call('DELETE', `/v1/appScreenshots/${old.id}`);
      // One at a time, because they're shown in the order they arrive.
      for (const { name, bytes } of files) {
        const made = await create('appScreenshots', { fileName: name, fileSize: bytes.length }, { appScreenshotSet: link('appScreenshotSets', set.id) });
        for (const part of made.attributes.uploadOperations) {
          const res = await fetch(part.url, { method: part.method, headers: Object.fromEntries(part.requestHeaders.map((h) => [h.name, h.value])), body: bytes.subarray(part.offset, part.offset + part.length) });
          if (!res.ok) throw new Error(`${name} did not upload (${res.status})`);
        }
        await change('appScreenshots', made.id, { uploaded: true, sourceFileChecksum: md5(bytes) });
      }
    }
    let now;
    for (let i = 0; i < 60; i++) {
      now = await list(`/v1/appScreenshotSets/${set.id}/appScreenshots?limit=50`);
      const failed = now.find((p) => p.attributes.assetDeliveryState?.state === 'FAILED');
      if (failed) throw new Error(`Apple turned down ${failed.attributes.fileName}: ${JSON.stringify(failed.attributes.assetDeliveryState.errors)}`);
      if (now.every(whole)) break;
      await wait(4000);
    }
    const good = now.length === files.length && now.every((p, i) => whole(p) && p.attributes.fileName === files[i].name);
    if (!good) throw new Error(`${size} pictures are not all there, or not in order`);
    console.log(`  ok ${size} pictures: ${now.length}, in order`);
  }
}

async function one(a) {
  console.log(`\n== ${a.app} (${a.bundle})`);
  const app = (await list(`/v1/apps?filter[bundleId]=${a.bundle}&limit=10`)).find((x) => x.attributes.bundleId === a.bundle);
  if (!app) throw new Error('not in App Store Connect');
  const locale = app.attributes.primaryLocale;
  const versions = await list(`/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=50`);
  const infos = await list(`/v1/apps/${app.id}/appInfos?limit=50`);
  console.log(`  language ${locale}; versions ${versions.map((v) => `${v.attributes.versionString} ${v.attributes.appVersionState}`).join(', ') || 'none'}; info ${infos.map((i) => i.attributes.state).join(', ')}`);
  const version = versions.find((v) => CAN_EDIT.includes(v.attributes.appVersionState));
  const info = infos.find((i) => CAN_EDIT.includes(i.attributes.state));
  if (!version || !info) throw new Error('no version that can be edited');
  const texts = await list(`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations?limit=50`);
  const names = await list(`/v1/appInfos/${info.id}/appInfoLocalizations?limit=50`);
  const text = texts.find((t) => t.attributes.locale === locale);
  const name = names.find((n) => n.attributes.locale === locale);
  if (!locale.startsWith('en') || !text || !name) throw new Error(`the main language is ${locale}, or its page is missing`);
  const words = { description: a.description, keywords: a.keywords, promotionalText: a.promotionalText, supportUrl: a.supportUrl, marketingUrl: a.marketingUrl };
  const title = { name: a.name, subtitle: a.subtitle, privacyPolicyUrl: a.privacyPolicyUrl };
  if (MODE !== 'fill') {
    for (const [k, v] of [...Object.keys(title).map((k) => [k, name.attributes[k]]), ...Object.keys(words).map((k) => [k, text.attributes[k]])]) console.log(`  ${k}: ${v ? JSON.stringify(v) : 'empty'}`);
    console.log(`  languages: ${texts.map((t) => t.attributes.locale).join(', ')}`);
    for (const s of await list(`/v1/appStoreVersionLocalizations/${text.id}/appScreenshotSets?limit=50`)) console.log(`  pictures ${s.attributes.screenshotDisplayType}: ${(await list(`/v1/appScreenshotSets/${s.id}/appScreenshots?limit=50`)).map((p) => p.attributes.fileName).join(', ') || 'none'}`);
    return;
  }
  const problems = [];
  const step = async (label, run) => { try { await run(); console.log(`  ok ${label}`); } catch (e) { problems.push(label); console.log(`  PROBLEM ${label}: ${e.message}`); } };
  await step('description, keywords, promo and addresses', () => change('appStoreVersionLocalizations', text.id, words));
  await step('subtitle and privacy address', () => change('appInfoLocalizations', name.id, { subtitle: title.subtitle, privacyPolicyUrl: title.privacyPolicyUrl }));
  // On its own, because Apple refuses a name somebody else has.
  await step('name', () => change('appInfoLocalizations', name.id, { name: title.name }));
  await step('categories', () => change('appInfos', info.id, null, { primaryCategory: link('appCategories', a.categories[0]), secondaryCategory: link('appCategories', a.categories[1]) }));
  await step('pictures', () => pictures(text.id, a.folder));
  await step('read back from Apple', async () => {
    const t = (await call('GET', `/v1/appStoreVersionLocalizations/${text.id}`)).data.attributes, n = (await call('GET', `/v1/appInfoLocalizations/${name.id}`)).data.attributes;
    const off = [...Object.keys(words).filter((k) => t[k]?.trim() !== words[k].trim()), ...Object.keys(title).filter((k) => n[k] !== title[k])];
    if (off.length) throw new Error(`different: ${off.join(', ')}`);
  });
  if (problems.length) throw new Error(`not finished: ${problems.join(', ')}`);
}

if (!KEY_ID || !ISSUER_ID || !KEY) throw new Error('The Apple key is missing');
const apps = JSON.parse(readFileSync(new URL('listings.json', import.meta.url)));
let bad = 0;
// All at once. Each app's lines are kept together.
const lines = new AsyncLocalStorage(), print = console.log;
console.log = (...m) => { const mine = lines.getStore(); mine ? mine.push(m.join(' ')) : print(...m); };
await Promise.all(apps.map((a) => lines.run([], async () => {
  try { await one(a); } catch (e) { bad++; console.log(`  PROBLEM ${a.app}: ${e.message}`); }
  print(lines.getStore().join('\n'));
})));
console.log(`\n${MODE}: ${apps.length - bad} of ${apps.length} fine`);
process.exit(bad ? 1 : 0);
