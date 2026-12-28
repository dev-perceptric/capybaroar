"""Packs the ChatGPT plugin into a ZIP to upload at platform.openai.com/plugins: chatgpt-plugin/ plus the skills it
shares with claude-plugin/. Run with: npm run chatgpt-plugin (checked by tests/chatgptPlugin.test.ts)."""
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGIN, SKILLS = ROOT / "chatgpt-plugin", ROOT / "claude-plugin" / "skills"

version = json.loads((PLUGIN / "plugin.json").read_text())["version"]
out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / f"capybaroar-chatgpt-plugin-{version}.zip"
files = [(PLUGIN / f, f) for f in ("plugin.json", "mcp.json", "assets/icon.png")]
files += [(p, f"skills/{p.relative_to(SKILLS).as_posix()}") for p in sorted(SKILLS.glob("*/SKILL.md"))]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for path, name in files:
        z.write(path, name)
print(out)
