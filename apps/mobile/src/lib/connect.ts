import * as WebBrowser from "expo-web-browser";
import { api, queries, say } from "./api";
import { APP_URL, CONNECTED } from "./config";
import { connectAnswer } from "./rules";
import { toast } from "./toast";

/** Connects an account into a brand: opens the network's sign-in when it has one. null when it worked, "" when the
 *  person closed it, or what went wrong in words to show. */
export async function connect(network: string, brand: string | null, values: Record<string, string> = {}): Promise<string | null> {
  try {
    let r = await api<{ url: string; state: string } | { connected: string[] }>(`/mobile/connect/${network}`, { body: { ...(brand ? { brand_id: brand } : {}), values } });
    if ("url" in r) {
      const opened = Date.now();
      const back = await WebBrowser.openAuthSessionAsync(r.url, CONNECTED);
      if (back.type !== "success") return Date.now() - opened < 700 ? "The sign-in window didn’t open. Please try again." : "";
      const a = connectAnswer(back.url, CONNECTED, r.state);
      if ("error" in a) return a.error;
      r = await api<{ connected: string[] }>(`/mobile/connect/${network}/finish`, { body: { state: r.state, code: a.code } });
    }
    await queries.invalidateQueries({ queryKey: ["channels"] });
    toast({ text: r.connected.length === 1 ? `${r.connected[0]} is connected` : `${r.connected.length} accounts are connected` });
    return null;
  } catch (e) {
    return say(e);
  }
}

/** YouTube is connected on the web. */
export const connectOnWeb = (network: string) => WebBrowser.openBrowserAsync(`${APP_URL}/channels?connect=${network}`);
