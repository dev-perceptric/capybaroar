// Files that tell AI agents what Capybaroar is and how to use it: /llms.txt, the MCP server card
// (/.well-known/mcp/server-card.json) and the agent skills index (/.well-known/agent-skills/index.json). Pure: the
// routes pass the public address and the skills' files, and tests check the output. The tool list comes from the
// MCP server's own definitions (TOOLS), so the card can't drift from what the server runs.
import { createHash } from "node:crypto";
import { SERVER, TOOLS, VERSIONS } from "./api/mcp";
import { SCOPE, mcpUrlOf, resourceMetadataUrl } from "./oauth/rules";

export const DOCS_URL = "https://docs.capybaroar.com/";
export const MCP_DOCS_URL = "https://docs.capybaroar.com/ai/mcp/";
export const API_DOCS_URL = "https://capybaroar.com/api";

export const DESCRIPTION =
  "Schedule posts to Instagram, Facebook, TikTok, LinkedIn, X, Threads, Pinterest, Bluesky, Mastodon and Discord from one calendar, with approvals, analytics and AI pictures and videos.";

export const apiBaseOf = (origin: string) => `${origin}/api/v1`;
export const serverCardUrl = (origin: string) => `${origin}/.well-known/mcp/server-card.json`;
export const skillsIndexUrl = (origin: string) => `${origin}/.well-known/agent-skills/index.json`;
export const skillUrl = (origin: string, name: string) => `${origin}/.well-known/agent-skills/${name}/SKILL.md`;
export const authServerUrl = (origin: string) => `${origin}/.well-known/oauth-authorization-server`;

/** /llms.txt, in the llmstxt.org shape: a title, a summary, then lists of links. */
export function llmsTxt(origin: string): string {
  const tools = TOOLS.map((t) => `- ${t.name}: ${t.title}`);
  return [
    "# Capybaroar",
    "",
    `> ${DESCRIPTION} AI agents and your own code use the same actions through a REST API and an MCP server. YouTube is available to people in the app only: the API, the MCP server and AI agents can't read it or post to it.`,
    "",
    "## Docs",
    "",
    `- [Help docs](${DOCS_URL}): getting started, channels, approvals, analytics and AI`,
    `- [MCP server](${MCP_DOCS_URL}): connect Claude, ChatGPT, Cursor and other apps`,
    `- [REST API](${API_DOCS_URL}): endpoints, fields and errors`,
    "",
    "## Connect",
    "",
    `- REST API base: ${apiBaseOf(origin)}`,
    `- MCP server (Streamable HTTP): ${mcpUrlOf(origin)}`,
    `- MCP server card: ${serverCardUrl(origin)}`,
    `- Agent skills: ${skillsIndexUrl(origin)}`,
    "",
    "## Sign in",
    "",
    "- API key: make one in Capybaroar, Settings, API and MCP. Send it as Authorization: Bearer cbr_... A key acts as the person who made it. 120 requests a minute per key.",
    `- OAuth: apps that sign people in use OAuth 2.1 with PKCE and dynamic registration: ${authServerUrl(origin)}. Access tokens work wherever a key does.`,
    `- Apps that only take a link: ${mcpUrlOf(origin)}/<key>`,
    "",
    "## Rules",
    "",
    "- Call list_channels first and only use the channel ids it returns.",
    "- Save posts as drafts unless the person asks to schedule or publish them.",
    "- Send times as ISO 8601 with an offset.",
    "",
    "## MCP tools",
    "",
    ...tools,
    "",
  ].join("\n");
}

/** The MCP server card: who the server is, where it answers, how to sign in and its tools. */
export function serverCard(origin: string) {
  const endpoint = mcpUrlOf(origin);
  return {
    name: SERVER.name,
    title: SERVER.title,
    version: SERVER.version,
    description: DESCRIPTION,
    protocolVersion: VERSIONS[0],
    serverInfo: SERVER,
    documentationUrl: MCP_DOCS_URL,
    endpoint,
    transport: { type: "streamable-http", url: endpoint },
    capabilities: { tools: { listChanged: false } },
    authentication: {
      required: true,
      schemes: ["oauth2", "bearer"],
      oauth2: { authorizationServer: origin, authorizationServerMetadata: authServerUrl(origin), protectedResourceMetadata: resourceMetadataUrl(origin), scopes: [SCOPE] },
      bearer: { description: "An API key from Settings, API and MCP (cbr_...)" },
    },
    tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: t.annotations })),
  };
}

export type Skill = { name: string; description: string; text: string };

// A skill's folder name: lower-case letters, digits and single hyphens. "plan-social-week" passes; "../x" and "Plan" don't.
// https://regex101.com/?flavor=javascript&regex=%5E%5Ba-z0-9%5D%2B%28%3F%3A-%5Ba-z0-9%5D%2B%29%2A%24&testString=plan-social-week
export const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// The front matter between the first two "---" lines of a SKILL.md: "---\nname: x\n---\nbody" gives "name: x"; "# Title" has none.
// https://regex101.com/?flavor=javascript&regex=%5E---%5Cr%3F%5Cn%28%5B%5Cs%5CS%5D%2A%3F%29%5Cr%3F%5Cn---%28%3F%3A%5Cr%3F%5Cn%7C%24%29&testString=---%0Aname%3A%20x%0A---%0Abody
const FRONT = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;
// One "key: value" line of front matter: "name: plan-social-week" gives name and the rest; "- item" doesn't match.
// https://regex101.com/?flavor=javascript&regex=%5E%28%5BA-Za-z_%5D%5B%5Cw-%5D%2A%29%3A%5Cs%2A%28.%2A%29%24&testString=name%3A%20plan-social-week
const FIELD = /^([A-Za-z_][\w-]*):\s*(.*)$/;
// A line break, Unix or Windows: "a\nb" and "a\r\nb" split in two; "ab" doesn't.
// https://regex101.com/?flavor=javascript&regex=%5Cr%3F%5Cn&testString=a%0Ab
const LINE = /\r?\n/;

const QUOTES = ['"', "'"];
/** A front matter value without the quotes around it, if it has a pair. */
const unquote = (v: string) => {
  const t = v.trim();
  const quoted = t.length > 1 && QUOTES.includes(t[0]) && t.endsWith(t[0]);
  return quoted ? t.slice(1, -1) : t;
};

/** A SKILL.md's name and description from its front matter, or null when either is missing or the name isn't `folder`. */
export function parseSkill(folder: string, text: string): Skill | null {
  const m = FRONT.exec(text);
  if (!m) return null;
  const fields = Object.fromEntries(
    m[1]
      .split(LINE)
      .map((l) => FIELD.exec(l))
      .filter((x) => x !== null)
      .map((x) => [x[1], unquote(x[2])]),
  );
  const name = fields.name ?? "";
  const description = fields.description ?? "";
  if (!name || !description || name !== folder || !SKILL_NAME.test(name)) return null;
  return { name, description, text };
}

/** The agent skills index: each skill's name, description and the address of its SKILL.md, with its SHA-256. */
export function skillsIndex(origin: string, skills: Skill[]) {
  return {
    skills: [...skills]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((s) => ({ name: s.name, type: "skill-md", description: s.description, url: skillUrl(origin, s.name), sha256: createHash("sha256").update(s.text).digest("hex") })),
  };
}
