// New screens for the iPhone app without a build (src/lib/mobile/updates.ts, apps/mobile/src/lib/updates.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { updateFor, type Packed } from "../src/lib/mobile/updates";
import { AWAY, startOver } from "../apps/mobile/src/lib/rules";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../apps/mobile/${f}`, import.meta.url), "utf8"));
const file = { file: "a.hbc", hash: "h", key: "a", contentType: "application/javascript" };
const packed: Packed = { id: "4bc4e2b0-d51f-40cc-a9a3-31c892ec224f", createdAt: "2027-01-01T12:00:00.000Z", runtimeVersion: "1", launchAsset: file, assets: [{ file: "b.png", hash: "i", key: "b", contentType: "image/png", fileExtension: ".png" }], app: { name: "Capybaroar" } };
const ask = (o: Record<string, string> = {}, p: Packed | null = packed) => updateFor(new Headers({ "expo-protocol-version": "1", "expo-platform": "ios", "expo-runtime-version": "1", ...o }), p, "https://x.test");

test("a phone gets the newest code once", () => {
  const r = ask();
  assert.equal(r.status, 200);
  assert.equal(r.headers["expo-protocol-version"], "1");
  const m = JSON.parse(r.body!);
  assert.deepEqual([m.id, m.launchAsset.url, m.assets[0].url, m.assets[0].fileExtension, m.launchAsset.file], [packed.id, "https://x.test/phone-update/a.hbc", "https://x.test/phone-update/b.png", ".png", undefined]);
  assert.deepEqual(m.extra.expoClient, packed.app, "the app reads its alert settings from here");
  assert.equal(ask({ "expo-current-update-id": packed.id.toUpperCase() }).status, 204, "it has this one");
});

test("nothing for a phone with other built-in parts, or when nothing's packed", () => {
  assert.equal(ask({ "expo-runtime-version": "2" }).status, 204);
  assert.equal(ask({}, null).status, 204);
  assert.equal(ask({ "expo-platform": "android" }).status, 400);
  assert.equal(ask({ "expo-protocol-version": "0" }).status, 400);
});

test("the app starts over only on its main screens, and after a while away", () => {
  assert.equal(startOver(AWAY, true, "(tabs)"), true);
  assert.equal(startOver(AWAY - 1, true, "(tabs)"), false);
  assert.equal(startOver(AWAY, false, "(tabs)"), false);
  for (const at of ["new", "connect", "thread", "changes", "plans", undefined]) assert.equal(startOver(AWAY, true, at), false, at);
});

test("phones only get code their built-in parts can run", () => {
  const { expo } = read("app.json");
  assert.equal(expo.updates.url, "https://app.capybaroar.com/api/mobile/updates");
  const { runtimeVersion } = expo;
  const config = { ...expo, runtimeVersion: undefined, version: undefined, updates: undefined };
  const parts = Object.entries(read("package-lock.json").packages as Record<string, { version: string }>)
    .filter(([p]) => /node_modules\/(@?expo|@?react-native|hermes)[^/]*(\/[^/]+)?$/.test(p))
    .map(([p, v]) => `${p}@${v.version}`);
  const native = createHash("sha256").update(JSON.stringify([config, parts])).digest("hex").slice(0, 16);
  assert.deepEqual(
    [runtimeVersion, native],
    ["1", "9a3043642a95591d"],
    "What's built into the app changed. Raise runtimeVersion in apps/mobile/app.json, put both new values here, and send a new build: phones with the old one stay on what they have",
  );
});
