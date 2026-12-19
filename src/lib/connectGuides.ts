import { networkOf, type NetworkId } from "./networks";

// What the connect dialog shows for each network, so every channel connects the same way on Channels: the network's
// logo, a few short steps, a button that opens the right page on the network, then the fields (if any) and Connect.
// Networks with plain sign-in get the default steps. Pure data: the dialog and the tests read it.

export type ConnectGuide = {
  steps: string[];
  /** Opens the page on the network where the person gets what the form asks for. */
  open?: { label: string; href: string };
};

/** The Telegram bot people add to their channel, written with its "@". */
export const telegramBot = () => {
  const name = process.env.TELEGRAM_BOT_USERNAME ?? "capybaroar_bot";
  return name.startsWith("@") ? name : `@${name}`;
};

const GUIDES: Partial<Record<NetworkId, (o: { bot: string }) => ConnectGuide>> = {
  bluesky: () => ({
    steps: ["Open Bluesky's App passwords page and click Add App Password.", "Copy the password it shows.", "Paste it below with your handle."],
    open: { label: "Open Bluesky", href: "https://bsky.app/settings/app-passwords" },
  }),
  telegram: ({ bot }) => ({
    steps: [`In your channel or group, open Administrators and add ${bot}.`, "Turn on Post messages.", "Enter the channel's @name below. For a private channel, paste a link to any of its posts."],
  }),
  discord: () => ({
    steps: ["In your server, open Server Settings, Integrations, Webhooks.", "Click New Webhook, pick the channel, then Copy Webhook URL.", "Paste it below."],
  }),
  wordpress: () => ({
    steps: ["Enter your site's address.", "Log in to WordPress if it asks, then click Yes, I approve of this connection.", "You'll come back here connected. No plugin needed."],
  }),
  ghost: () => ({
    steps: ["In Ghost Admin, open Settings, Integrations, Add custom integration, and name it Capybaroar.", "Copy the Admin API key and the API URL.", "Paste both below."],
  }),
  devto: () => ({
    steps: ["Open DEV's Extensions settings.", "Under DEV Community API Keys, type Capybaroar and click Generate API Key.", "Copy the key and paste it below."],
    open: { label: "Open DEV", href: "https://dev.to/settings/extensions" },
  }),
  hashnode: () => ({
    steps: ["Open Hashnode's Developer settings and click Generate new token.", "Copy the token and paste it below.", "Your blog needs Hashnode Pro for apps to post."],
    open: { label: "Open Hashnode", href: "https://hashnode.com/settings/developer" },
  }),
  webflow: () => ({
    steps: ["In Webflow, open your site's Site settings, Apps & integrations, API access.", "Click Generate API token, allow CMS read and write and Sites read.", "Copy the token and paste it below. Capybaroar finds your blog."],
    open: { label: "Open Webflow", href: "https://webflow.com/dashboard" },
  }),
  shopify: () => ({
    steps: ["In the Shopify Dev Dashboard, create an app with the write_content scope and install it on your store.", "Copy its Client ID and secret from the app's Settings.", "Paste them below with your store's address."],
    open: { label: "Open Shopify", href: "https://dev.shopify.com/dashboard" },
  }),
  beehiiv: () => ({
    steps: ["In beehiiv, open Settings, API, and click Create new API key.", "Copy the key and the publication id (pub_…) on the same page.", "Paste both below."],
    open: { label: "Open beehiiv", href: "https://app.beehiiv.com/settings/integrations/api" },
  }),
  vk: () => ({
    steps: ["Copy your community's link.", "Get an admin's access key with the wall, photos, groups and offline rights.", "Paste both below."],
    open: { label: "Open VK", href: "https://vk.com/groups?tab=admin" },
  }),
  line: () => ({
    steps: ["In LINE Official Account Manager, open Settings, Messaging API, and turn it on.", "In the LINE Developers Console, open the channel's Messaging API tab and issue a long-lived channel access token.", "Paste it below."],
    open: { label: "Open LINE Developers", href: "https://developers.line.biz/console/" },
  }),
  nostr: () => ({
    steps: ["Copy your private key (nsec…) from your Nostr app's settings. A key made for posting is safest.", "Paste it below. Add relays only if you want other ones."],
  }),
  lens: () => ({
    steps: ["In your Lens app, add Capybaroar as an Account Manager that can post, and keep signless on.", "Enter your Lens username below."],
    open: { label: "Open Hey", href: "https://hey.xyz/settings/manager" },
  }),
  mastodon: () => ({
    steps: ["Enter your server, like mastodon.social.", "Sign in there and click Authorize."],
  }),
};

/** The steps for connecting a network: its own, or sign in and allow Capybaroar. */
export function connectGuide(id: NetworkId, o: { bot: string } = { bot: "@capybaroar_bot" }): ConnectGuide {
  const own = GUIDES[id];
  if (own) return own(o);
  const name = networkOf(id).name;
  return { steps: [`Sign in to ${name}.`, "Allow Capybaroar to post for you.", "You'll come back here connected."] };
}
