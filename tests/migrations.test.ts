// The server runs each new file in supabase/migrations by itself, in one transaction (ops/db-migrate.sh).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("../supabase/migrations/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

test("every file has a number of its own and a plain name", () => {
  for (const f of files) assert.match(f, /^\d{3}_[a-z0-9_]+\.sql$/);
  assert.equal(new Set(files.map((f) => f.slice(0, 3))).size, files.length);
});

test("new files leave the transaction to the server", () => {
  // Up to 062 they were run by hand.
  for (const f of files.filter((x) => x > "063")) assert.doesNotMatch(readFileSync(new URL(f, dir), "utf8"), /^\s*(begin|commit|rollback)\s*(transaction\s*)?;|\bconcurrently\b|^\s*vacuum\b|^\\/im, f);
});
