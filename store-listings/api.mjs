// Talks to App Store Connect with the key from Settings, Environments, app-store.
import { createHash, createPrivateKey, sign } from 'node:crypto';
const { KEY_ID, ISSUER_ID, KEY } = process.env;
const API = 'https://api.appstoreconnect.apple.com';
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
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
export async function call(method, path, body) {
  for (let go = 1; ; go++) {
    const res = await fetch(path.startsWith('http') ? path : API + path, { method, headers: { authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    if (res.ok) return res.status === 204 ? {} : res.json();
    // Only what's safe to ask twice: looking, and anything Apple turned away for coming too fast.
    if (go < 6 && (res.status === 429 || (method === 'GET' && res.status >= 500))) { await wait(go * 4000); continue; }
    const answer = await res.json().catch(() => ({}));
    throw Object.assign(new Error(`${res.status} ${method} ${path.replace(API, '').split('?')[0]}: ${(answer.errors ?? []).map((e) => e.detail ?? e.title).join(' / ')}`), { status: res.status });
  }
}
export const list = async (path) => { const out = []; for (let next = path; next;) { const r = await call('GET', next); out.push(...r.data); next = r.links?.next; } return out; };
export const find = (path) => call('GET', path).then((r) => r.data, (e) => { if (e.status === 404) return null; throw e; });
export const link = (type, id) => ({ data: { type, id } });
export const change = (type, id, attributes, relationships) => call('PATCH', `/v1/${type}/${id}`, { data: { type, id, ...(attributes && { attributes }), ...(relationships && { relationships }) } });
export const create = async (type, attributes, relationships, v = 'v1') => (await call('POST', `/${v}/${type}`, { data: { type, ...(attributes && { attributes }), relationships } })).data;
export async function picture(type, fileName, bytes, relationships) {
  const made = await create(type, { fileName, fileSize: bytes.length }, relationships);
  for (const part of made.attributes.uploadOperations) {
    const res = await fetch(part.url, { method: part.method, headers: Object.fromEntries(part.requestHeaders.map((h) => [h.name, h.value])), body: bytes.subarray(part.offset, part.offset + part.length) });
    if (!res.ok) throw new Error(`${fileName} did not upload (${res.status})`);
  }
  await change(type, made.id, { uploaded: true, sourceFileChecksum: createHash('md5').update(bytes).digest('hex') });
}
