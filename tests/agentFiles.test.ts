// Files for AI agents: /llms.txt, the MCP server card and the agent skills index. They prove: every address is on the
// public address the request came in on, the card's tools are exactly the MCP server's own (so a new tool can't be
// left out), sign-in points at the OAuth metadata, every skill in claude-plugin/skills is listed with its name,
// description and a stable address, and a SKILL.md without a proper name is left out.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { llmsTxt, parseSkill, serverCard, skillUrl, skillsIndex, type Skill } from "../src/lib/agentFiles";
import { TOOLS } from "../src/lib/api/mcp";
import { publicOrigin } from "../src/lib/publicUrl";

const ORIGIN = "https://app.capybaroar.com";
const SKILLS = join(import.meta.dirname, "../claude-plugin/skills");

test("llms.txt says what Capybaroar is, where the docs, API and MCP server are, and how to sign in", () => {
  const t = llmsTxt(ORIGIN);
  assert.match(t, /^# Capybaroar\n\n> /);
  assert.match(t, /https:\/\/docs\.capybaroar\.com\//);
  assert.match(t, /REST API base: https:\/\/app\.capybaroar\.com\/api\/v1\n/);
  assert.match(t, /MCP server \(Streamable HTTP\): https:\/\/app\.capybaroar\.com\/api\/mcp\n/);
  assert.match(t, /Authorization: Bearer cbr_/);
  assert.match(t, /https:\/\/app\.capybaroar\.com\/\.well-known\/oauth-authorization-server/);
  for (const tool of TOOLS) assert.ok(t.includes(`- ${tool.name}: ${tool.title}`), tool.name);
  assert.doesNotMatch(t, /[\u{1F300}-\u{1FAFF}]/u);
});

test("the server card lists exactly the MCP server's tools, with streamable HTTP and OAuth sign-in", () => {
  const c = serverCard(ORIGIN);
  assert.equal(c.name, "capybaroar");
  assert.equal(c.endpoint, `${ORIGIN}/api/mcp`);
  assert.deepEqual(c.transport, { type: "streamable-http", url: `${ORIGIN}/api/mcp` });
  assert.equal(c.authentication.required, true);
  assert.equal(c.authentication.oauth2.authorizationServerMetadata, `${ORIGIN}/.well-known/oauth-authorization-server`);
  assert.equal(c.authentication.oauth2.protectedResourceMetadata, `${ORIGIN}/.well-known/oauth-protected-resource`);
  assert.deepEqual(c.authentication.oauth2.scopes, ["mcp"]);
  assert.deepEqual(c.tools.map((t) => t.name), TOOLS.map((t) => t.name));
  for (const [i, t] of c.tools.entries()) assert.deepEqual(t.inputSchema, TOOLS[i].inputSchema);
  for (const name of ["retry_failed_post", "bulk_create_posts", "list_notifications"]) assert.ok(c.tools.some((t) => t.name === name), name);
  // JSON all the way through.
  assert.deepEqual(JSON.parse(JSON.stringify(c)), c);
});

test("addresses follow the public address, never the server's bind-all one", () => {
  const h = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
  assert.equal(serverCard(publicOrigin(h({ host: "[::]:3000" }), {})).endpoint, "http://localhost:3000/api/mcp");
  assert.equal(serverCard(publicOrigin(h({ "x-forwarded-host": "app.example.com", "x-forwarded-proto": "https" }), {})).endpoint, "https://app.example.com/api/mcp");
  assert.match(llmsTxt(publicOrigin(h({}), { APP_URL: "https://app.capybaroar.com/" })), /https:\/\/app\.capybaroar\.com\/api\/v1\n/);
});

test("every skill in claude-plugin/skills is in the index with its name, description and address", () => {
  const folders = readdirSync(SKILLS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  assert.ok(folders.length >= 3);
  const skills = folders.map((f) => parseSkill(f, readFileSync(join(SKILLS, f, "SKILL.md"), "utf8")));
  for (const [i, s] of skills.entries()) assert.ok(s, `${folders[i]}/SKILL.md needs a name and a description`);
  const index = skillsIndex(ORIGIN, skills as Skill[]);
  assert.deepEqual(index.skills.map((s) => s.name), [...folders].sort());
  for (const s of index.skills) {
    assert.equal(s.url, `${ORIGIN}/.well-known/agent-skills/${s.name}/SKILL.md`);
    assert.equal(s.url, skillUrl(ORIGIN, s.name));
    assert.equal(s.type, "skill-md");
    assert.ok(s.description.length > 40, s.name);
    assert.equal(s.sha256, createHash("sha256").update(readFileSync(join(SKILLS, s.name, "SKILL.md"), "utf8")).digest("hex"));
  }
});

test("a SKILL.md is read only with a proper name that matches its folder, and a description", () => {
  const md = (front: string) => `---\n${front}\n---\n\n# Body\n`;
  assert.deepEqual(parseSkill("plan-week", md('name: plan-week\ndescription: "Plan a week: posts"')), { name: "plan-week", description: "Plan a week: posts", text: md('name: plan-week\ndescription: "Plan a week: posts"') });
  assert.equal(parseSkill("plan-week", md("name: plan-week\r\ndescription: Plan")).description, "Plan");
  assert.equal(parseSkill("plan-week", "# No front matter"), null);
  assert.equal(parseSkill("plan-week", md("name: plan-week")), null);
  assert.equal(parseSkill("plan-week", md("description: Plan")), null);
  assert.equal(parseSkill("other", md("name: plan-week\ndescription: Plan")), null);
  assert.equal(parseSkill("../etc", md("name: ../etc\ndescription: Plan")), null);
  assert.equal(parseSkill("Plan", md("name: Plan\ndescription: Plan")), null);
});
