// The ChatGPT plugin's package against OpenAI's submission limits (developers.openai.com/plugins/deploy/submission), our
// real sign-in addresses and our real tools. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TOOLS } from "../src/lib/api/mcp";
import { DIRECTORY_HIDDEN, authorizationServer } from "../src/lib/oauth/rules";

const read = (f: string) => JSON.parse(readFileSync(`chatgpt-plugin/${f}`, "utf8"));
const plugin = read("plugin.json");
const { interface: ui, review, publication } = plugin.extensions["com.openai"];

test("the listing fits OpenAI's limits", () => {
  assert.match(plugin.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.ok(ui.displayName.length <= 30 && ui.shortDescription.length <= 30, "name and subtitle: 30 characters");
  assert.ok(ui.longDescription.length <= 4000);
  assert.ok(ui.defaultPrompt.length <= 3 && ui.defaultPrompt.every((p: string) => p.length <= 128));
  for (const k of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) assert.match(ui[k], /^https:\/\//, k);
  for (const k of ["composerIcon", "logo"]) assert.ok(existsSync(join("chatgpt-plugin", ui[k])), k);
  assert.doesNotMatch([plugin.description, ui.shortDescription, ui.longDescription].join(" "), /free|trial|pricing|\$|upgrade|credits/i, "no prices or offers in a listing");
});

test("the sign-in addresses are the ones the server publishes", () => {
  const server = read("mcp.json").mcpServers.capybaroar;
  const base = new URL(server.url).origin;
  const live = authorizationServer(base);
  const { auth } = server.extensions["com.openai"];
  assert.equal(server.url, `${base}/api/mcp`);
  assert.deepEqual([auth.authorizationUrl, auth.tokenUrl, auth.registrationUrl], [live.authorization_endpoint, live.token_endpoint, live.registration_endpoint]);
  assert.deepEqual(auth.baseScopes, live.scopes_supported);
});

test("5 positive and 3 negative review cases, using only tools ChatGPT gets", () => {
  const { positive, negative } = review.test_cases;
  assert.equal(positive.length, 5);
  assert.equal(negative.length, 3);
  const offered = new Set(TOOLS.map((t) => t.name).filter((n) => !DIRECTORY_HIDDEN.has(n)));
  for (const c of positive) {
    assert.ok(c.description && c.prompt && c.expected_behavior);
    for (const t of c.tools_triggered.split(", ")) assert.ok(offered.has(t), t);
  }
  assert.ok(publication.release_notes);
});

test("the ZIP has its files at the root, with the skills", () => {
  const dir = mkdtempSync(join(tmpdir(), "chatgpt-plugin-"));
  try {
    const zip = join(dir, "p.zip");
    execFileSync("python3", ["scripts/chatgpt-plugin.py", zip]);
    const names = execFileSync("python3", ["-c", "import sys, zipfile; print('\\n'.join(zipfile.ZipFile(sys.argv[1]).namelist()))", zip], { encoding: "utf8" }).trim().split("\n");
    assert.deepEqual(names, ["plugin.json", "mcp.json", "assets/icon.png", "skills/plan-social-week/SKILL.md", "skills/repurpose-into-posts/SKILL.md", "skills/social-results-recap/SKILL.md"]);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
