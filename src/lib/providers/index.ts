import type { NetworkId } from "../networks";
import { bluesky } from "./bluesky";
import { discord } from "./discord";
import { gbp } from "./gbp";
import { linkedin, linkedinPage } from "./linkedin";
import { mastodon } from "./mastodon";
import { facebook, instagram, threads } from "./meta";
import { pinterest } from "./pinterest";
import { reddit } from "./reddit";
import { telegram } from "./telegram";
import { tiktok } from "./tiktok";
import { wordpress } from "./wordpress";
import { x } from "./x";
import { youtube } from "./youtube";
import { tumblr } from "./tumblr";
import { slack } from "./slack";
import { farcaster } from "./farcaster";
import { nostr } from "./nostr";
import { lens } from "./lens";
import { ghost } from "./ghost";
import { devto } from "./devto";
import { hashnode } from "./hashnode";
import { webflow } from "./webflow";
import { shopify } from "./shopify";
import { beehiiv } from "./beehiiv";
import { vimeo } from "./vimeo";
import { vk } from "./vk";
import { line } from "./line";
import type { Provider } from "./types";

export const PROVIDERS: Record<NetworkId, Provider> = {
  linkedin,
  "linkedin-page": linkedinPage,
  facebook,
  instagram,
  threads,
  tiktok,
  youtube,
  x,
  pinterest,
  reddit,
  bluesky,
  mastodon,
  telegram,
  discord,
  gbp,
  wordpress,
  tumblr,
  slack,
  farcaster,
  nostr,
  lens,
  ghost,
  devto,
  hashnode,
  webflow,
  shopify,
  beehiiv,
  vimeo,
  vk,
  line,
};

export const providerOf = (n: string): Provider | null => PROVIDERS[n as NetworkId] ?? null;

/** Ready to connect: its keys are set (sign-in) or it needs none (form). */
export const isReady = (p: Provider) => (p.oauth ? p.oauth.configured() : p.form ? p.form.configured() : false);
