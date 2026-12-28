"use client";

// A post the network never confirmed: it may be out, so nothing sends it again until someone has looked. They look,
// and say.
import { useState, useTransition } from "react";
import { Check, RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "./ui";
import { Loader } from "./Loader";
import { networkOf } from "@/lib/networks";
import type { Channel } from "@/lib/channels";
import { answerSent } from "@/app/(app)/calendar/actions";

export function UnsureNotice({ postId, channelId, channel, canWrite, onDone }: { postId: string; channelId: string; channel: Channel | null; canWrite: boolean; onDone: () => void }) {
  const [busy, start] = useTransition();
  const [picked, setPicked] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const network = channel ? networkOf(channel.network).name : "The network";
  const say = (there: boolean) => {
    setPicked(there);
    setError("");
    start(async () => {
      const r = await answerSent(postId, channelId, there);
      if (r.error) return setError(r.error);
      onDone();
    });
  };
  return (
    <div role="alert" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 bg-signal-soft px-5 py-2.5 text-[14px] max-sm:px-3">
      <TriangleAlert size={16} className="shrink-0" />
      <p className="min-w-0 flex-1 basis-60 wrap-break-word">
        <span className="font-medium">{`This may already be on ${network}.`}</span> {error || `${network} never answered. Look at ${channel?.name ?? "the channel"} first.`}
      </p>
      {canWrite ? (
        <span className="flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={busy} onClick={() => say(true)}>
            {busy && picked ? <Loader /> : <Check />}
            It&apos;s there
          </Button>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => say(false)}>
            {busy && picked === false ? <Loader /> : <RotateCw />}
            Not there, send it
          </Button>
        </span>
      ) : null}
    </div>
  );
}
