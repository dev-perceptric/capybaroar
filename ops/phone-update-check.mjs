// Gives a phone the update packed in a folder, as our server would: node ops/phone-update-check.mjs <folder> <port>
// Used by .github/workflows/iphone.yml to see an update arrive on a simulated iPhone. Needs Node 22.18 or later.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { updateFor } from "../src/lib/mobile/updates.ts";

const [dir, port] = process.argv.slice(2);
const packed = JSON.parse(readFileSync(join(dir, "update.json"), "utf8"));
createServer((q, res) => {
  console.log(q.method, q.url, q.headers["expo-runtime-version"] ?? "", q.headers["expo-current-update-id"] ?? "");
  if (q.url.startsWith("/api/mobile/updates")) {
    const r = updateFor(new Headers(q.headers), packed, `http://localhost:${port}`);
    return res.writeHead(r.status, r.headers).end(r.body ?? undefined);
  }
  if (!q.url.startsWith("/phone-update/")) return res.writeHead(404).end();
  try {
    res.end(readFileSync(join(dir, basename(q.url))));
  } catch {
    res.writeHead(404).end();
  }
}).listen(Number(port));
