"use client";

import { useState, useTransition } from "react";
import { Button, ErrorNote, Row, Rows } from "./ui";
import { Loader } from "./Loader";
import { PublicCard } from "./PublicCard";
import { ChannelFace, NetworkLogo } from "./NetworkLogo";
import { networkOf, type NetworkId } from "@/lib/networks";
import { finishLink, startLink } from "@/app/connect/actions";

// The connect link pages (a partner's customer, signed out): claim the link, connect accounts, done.

/** A link that can't be used: expired, closed, used in another browser or unknown. */
export function LinkMessage({ title, line }: { title: string; line: string }) {
  return <PublicCard title={title} line={line} />;
}

/** The first screen: one button that claims the link for this browser. */
export function StartCard({ token, brand }: { token: string; brand: string }) {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <PublicCard title="Connect your social accounts" line={`For ${brand}. No account needed.`}>
      <ErrorNote message={error} className="mt-6" />
      <div className="mt-6 flex flex-col [&>*]:w-full max-sm:[&>*]:h-11">
        <Button
          disabled={busy}
          onClick={() =>
            start(async () => {
              const r = await startLink(token);
              if (r?.error) setError(r.error);
            })
          }
        >
          {busy ? <Loader /> : null}
          Start
        </Button>
      </div>
    </PublicCard>
  );
}

type Channel = { id: string; name: string; avatar: string | null; network: NetworkId };

/** Pick a network to sign in to; what's connected so far; Done closes the link. */
export function ConnectCard({ brand, channels, networks, error }: { brand: string; channels: Channel[]; networks: NetworkId[]; error: string | null }) {
  const [busy, start] = useTransition();
  return (
    <PublicCard title="Connect your social accounts" line={brand}>
      <ErrorNote message={error ?? ""} className="mt-6" />
      {channels.length ? (
        <Rows label="Connected" className="mt-6">
          {channels.map((c) => (
            <Row key={c.id} lead={<ChannelFace channel={c} size={28} />} title={c.name} sub={networkOf(c.network).name} />
          ))}
        </Rows>
      ) : null}
      <div className="mt-6 flex flex-col gap-2 [&>*]:w-full max-sm:[&>*]:h-11">
        {/* A full page load: the server sends the browser on to the network's sign-in. */}
        {networks.map((n) => (
          <Button key={n} variant="ghost" disabled={busy} onClick={() => window.location.assign(new URL(`/api/connect/${n}`, window.location.origin))}>
            <NetworkLogo id={n} /> {networkOf(n).name}
          </Button>
        ))}
        {channels.length ? (
          <Button disabled={busy} onClick={() => start(() => finishLink())}>
            {busy ? <Loader /> : null}
            Done
          </Button>
        ) : null}
      </div>
    </PublicCard>
  );
}
