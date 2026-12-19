import { siBluesky, siDiscord, siFacebook, siGoogle, siInstagram, siMastodon, siPinterest, siReddit, siTelegram, siThreads, siTiktok, siWordpress, siX, siYoutube, siTumblr, siSlack, siFarcaster, siLens, siGhost, siDevdotto, siHashnode, siWebflow, siShopify, siVimeo, siVk, siLine } from "simple-icons";
import { networkOf, type NetworkId } from "@/lib/networks";
import { Avatar } from "./ui";

type Icon = { path: string; hex: string };

const ICONS: Partial<Record<NetworkId, Icon>> = {
  facebook: siFacebook,
  instagram: siInstagram,
  threads: siThreads,
  tiktok: siTiktok,
  youtube: siYoutube,
  x: siX,
  pinterest: siPinterest,
  reddit: siReddit,
  bluesky: siBluesky,
  mastodon: siMastodon,
  telegram: siTelegram,
  discord: siDiscord,
  gbp: siGoogle,
  wordpress: siWordpress,
  tumblr: siTumblr,
  slack: siSlack,
  farcaster: siFarcaster,
  lens: siLens,
  ghost: siGhost,
  devto: siDevdotto,
  hashnode: siHashnode,
  webflow: siWebflow,
  shopify: siShopify,
  vimeo: siVimeo,
  vk: siVk,
  line: siLine,
  // No simple-icons mark for these two: a lettered disc in the brand's color.
  nostr: { hex: "8E30EB", path: "M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Zm-4 6h2.2l4.6 7.6V6H17v12h-2.2l-4.6-7.6V18H8Z" },
  beehiiv: { hex: "000000", path: "M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM8 5h2.2v4.6A4.2 4.2 0 0 1 12.8 9c2.6 0 4.2 2 4.2 4.6S15.4 18.2 12.8 18.2a4.2 4.2 0 0 1-2.6-.9V18H8Zm4.5 6c-1.4 0-2.3 1.1-2.3 2.6s.9 2.6 2.3 2.6 2.3-1.1 2.3-2.6-.9-2.6-2.3-2.6Z" },
};

/** A network's logo in its own color, with its name as the label. */
export function NetworkLogo({ id, size = 16 }: { id: NetworkId; size?: number }) {
  const name = networkOf(id).name;
  if (id === "linkedin" || id === "linkedin-page") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={name} className="shrink-0">
        <rect width="24" height="24" fill="#0A66C2" />
        <rect x="4.5" y="9.5" width="3.2" height="10" fill="#fff" />
        <rect x="4.5" y="4.5" width="3.2" height="3.2" fill="#fff" />
        <path d="M10.5 9.5h3v1.4c.5-.9 1.6-1.6 3.1-1.6 2.6 0 3.4 1.6 3.4 4.2v6h-3.2v-5.3c0-1.3-.3-2.2-1.5-2.2s-1.7.9-1.7 2.2v5.3h-3.1z" fill="#fff" />
        {id === "linkedin-page" ? <rect x="15" y="15" width="9" height="9" fill="#0A0A0A" stroke="#fff" strokeWidth="1.5" /> : null}
      </svg>
    );
  }
  const icon = ICONS[id]!;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={name} className="shrink-0">
      <path d={icon.path} fill={`#${icon.hex}`} />
    </svg>
  );
}

/** A channel's picture (or its initials) with its network's logo in the corner. */
export function ChannelFace({ channel, size = 32, badge = Math.max(11, Math.round(size * 0.44)) }: { channel: { name: string; avatar: string | null; network: NetworkId }; size?: number; badge?: number }) {
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      {channel.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={channel.avatar} alt="" style={{ width: size, height: size }} className="rounded-full object-cover" />
      ) : (
        <Avatar label={channel.name} size={size} />
      )}
      <span className="absolute -right-1 -bottom-1 flex rounded-xs bg-panel">
        <NetworkLogo id={channel.network} size={badge} />
      </span>
    </span>
  );
}
