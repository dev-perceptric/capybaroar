import "server-only";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { SKILL_NAME, parseSkill, type Skill } from "./agentFiles";

// The Claude plugin's skills (claude-plugin/skills/<name>/SKILL.md), read once per server. next.config.ts traces the
// folder into the standalone build, so the Docker image has it.
const DIR = join(process.cwd(), "claude-plugin", "skills");

let cached: Promise<Skill[]> | null = null;

async function load(): Promise<Skill[]> {
  const folders = (await readdir(DIR, { withFileTypes: true })).filter((d) => d.isDirectory() && SKILL_NAME.test(d.name)).map((d) => d.name);
  const read = await Promise.all(folders.map(async (f) => parseSkill(f, await readFile(join(DIR, f, "SKILL.md"), "utf8").catch(() => ""))));
  return read.filter((s) => s !== null);
}

/** Every skill with a name and a description. An unreadable folder is left out; a missing one gives none. */
export function agentSkills(): Promise<Skill[]> {
  cached ??= load().catch((e) => {
    console.error("agent skills:", e instanceof Error ? e.message : e);
    cached = null;
    return [];
  });
  return cached;
}
