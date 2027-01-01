// Packs the iPhone app's code for phones to fetch (src/lib/mobile/updates.ts): node ops/phone-update.mjs <out> [date]
// Needs `npm ci` in apps/mobile. The date is when the app last changed, from git. The same code and date always pack to
// the same id, so a deploy that didn't touch the app gives phones nothing to fetch.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml", ttf: "font/ttf", otf: "font/otf", json: "application/json" };
const root = fileURLToPath(new URL("..", import.meta.url));
const mobile = join(root, "apps/mobile");
const out = resolve(process.argv[2] ?? join(root, "public/phone-update"));
const git = () => execFileSync("git", ["log", "-1", "--format=%cI", "--", "apps/mobile"], { cwd: root, encoding: "utf8" }).trim();
const date = process.argv[3] || git();
if (!date || Number.isNaN(Date.parse(date))) throw new Error("When did the app last change? git doesn't say");

const env = { ...process.env, CI: "1", EXPO_NO_TELEMETRY: "1" };
const expo = (...args) => execFileSync("npx", ["expo", ...args], { cwd: mobile, env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64e6 });
const made = mkdtempSync(join(tmpdir(), "phone-update-"));
try {
  expo("export", "--platform", "ios", "--output-dir", made);
  const app = JSON.parse(expo("config", "--type", "public", "--json"));
  const { bundle, assets } = JSON.parse(readFileSync(join(made, "metadata.json"), "utf8")).fileMetadata.ios;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const pack = (path, ext, contentType, first) => {
    const bytes = readFileSync(join(made, path));
    const key = createHash("md5").update(bytes).digest("hex");
    const file = `${key}.${ext}`;
    copyFileSync(join(made, path), join(out, file));
    return { file, hash: createHash("sha256").update(bytes).digest("base64url"), key, contentType, ...(first ? {} : { fileExtension: `.${ext}` }) };
  };
  const body = {
    createdAt: new Date(date).toISOString(),
    runtimeVersion: app.runtimeVersion,
    launchAsset: pack(bundle, "hbc", "application/javascript", true),
    assets: assets.map((a) => pack(a.path, a.ext, TYPES[a.ext] ?? "application/octet-stream")),
    app,
  };
  if (typeof body.runtimeVersion !== "string") throw new Error("app.json has no runtimeVersion");
  const h = createHash("sha256").update(JSON.stringify(body)).digest("hex");
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
  writeFileSync(join(out, "update.json"), JSON.stringify({ id, ...body }));
  console.log(`packed ${id}: code of ${body.createdAt} for runtime ${body.runtimeVersion}, ${assets.length} pictures and fonts`);
} finally {
  rmSync(made, { recursive: true, force: true });
}
