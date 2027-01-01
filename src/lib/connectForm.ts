import "server-only";
import { saveAccounts } from "./channels";
import { isPaused, type NetworkId } from "./networks";
import { providerOf } from "./providers";

/** Connect a network that uses a form (Bluesky, Telegram, Discord), from the web or the iPhone app. Throws in words to
 *  show people. */
export async function connectForm(o: { workspaceId: string; network: string; brandId: string | null; values: Record<string, string> }) {
  const p = providerOf(o.network);
  if (!p?.form?.configured() || isPaused(o.network)) throw new Error("This network isn't set up");
  for (const f of p.form.fields) if (!f.optional && !o.values[f.key]?.trim()) throw new Error(`Enter ${f.label.toLowerCase()}`);
  const accounts = await p.form.connect(Object.fromEntries(p.form.fields.map((f) => [f.key, (o.values[f.key] ?? "").trim()])));
  return saveAccounts(o.workspaceId, o.network as NetworkId, accounts, o.brandId);
}
