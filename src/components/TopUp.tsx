"use client";

import { useState } from "react";
import { AudioLines, Image as Picture, Minus, Plus, Video } from "lucide-react";
import { Button } from "./ui";
import { Loader } from "./Loader";
import { tell } from "./Dialogs";
import { FIRST_PACK, PACKS } from "@/lib/creditRules";
import { worth } from "@/lib/packWorth";
import { fmtNum } from "@/lib/format";

// Adding credits: the amounts from $1 up, what each one makes, and the way to Stripe. Billing and the chat share it.

type Pack = { credits: number; price: number };

/** Opens a Stripe page the server made, or says why it couldn't. */
export async function toStripe(path: string, body?: object) {
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (data.url) window.location.assign(data.url);
  else await tell(data.error ?? "Something went wrong");
  return !!data.url;
}

/** How much less than the $1 rate a pack costs, in percent. */
const saves = (p: Pack) => Math.round(100 - (100 * p.price) / (p.credits * (PACKS[0].price / PACKS[0].credits)));

/** Minus and plus, side by side. At an end, that button rests. */
export function Stepper({ label, down, up }: { label: string; down?: () => void; up?: () => void }) {
  const look = "relative flex size-8 items-center justify-center rounded-md bg-panel text-ink shadow-chip transition-[box-shadow,scale] duration-[var(--duration-fast)] hover:shadow-pill active:scale-[0.95] disabled:pointer-events-none disabled:text-faint pointer-coarse:size-10";
  return (
    <span className="flex shrink-0 gap-1.5">
      <button type="button" className={look} aria-label={`Less ${label}`} disabled={!down} onClick={down}>
        <Minus size={14} />
      </button>
      <button type="button" className={look} aria-label={`More ${label}`} disabled={!up} onClick={up}>
        <Plus size={14} />
      </button>
    </span>
  );
}

/** Every amount, to pick one. */
export function Amounts({ value, onChange, disabled = false, name }: { value: number; onChange: (credits: number) => void; disabled?: boolean; name: string }) {
  return (
    <fieldset disabled={disabled} className="grid grid-cols-4 gap-2">
      <legend className="sr-only">Amount</legend>
      {PACKS.map((p) => {
        const on = !disabled && p.credits === value;
        return (
          <label
            key={p.credits}
            className={`relative flex h-12 flex-col items-center justify-center rounded-lg text-[15px] leading-none font-semibold tracking-[-0.02em] tabular-nums transition-[background-color,box-shadow,scale] duration-[var(--duration-fast)] has-focus-visible:shadow-focus ${on ? "bg-signal text-on-signal shadow-picked" : `bg-panel text-ink shadow-chip ${disabled ? "text-muted" : "cursor-pointer hover:shadow-pill active:scale-[0.98]"}`}`}
          >
            <input type="radio" name={name} className="sr-only" checked={on} onChange={() => onChange(p.credits)} />${p.price}
            {saves(p) > 0 ? (
              <span className={`mt-0.5 text-[10.5px] leading-none font-medium tracking-normal ${on ? "" : "text-muted"}`}>{saves(p)}% off</span>
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}

/** What an amount makes: pictures, or videos, or voiceovers. */
export function Makes({ credits, className = "" }: { credits: number; className?: string }) {
  const w = worth(credits);
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-muted [&_svg]:size-3.5 [&_svg]:shrink-0 ${className}`}>
      <li className="flex items-center gap-1.5">
        <Picture />
        About {fmtNum(w.pictures)} pictures
      </li>
      {w.videos ? (
        <li className="flex items-center gap-1.5">
          <Video />
          or {fmtNum(w.videos)} short videos
        </li>
      ) : (
        <li className="flex items-center gap-1.5">
          <AudioLines />
          or a few voiceovers
        </li>
      )}
    </ul>
  );
}

/** The picker with its Buy button. `chat`: they come back to this chat (null for a new one) after paying. */
export function TopUp({ chat, onLeave, trial = false }: { chat?: string | null; onLeave?: () => void; trial?: boolean }) {
  const [credits, setCredits] = useState<number>(FIRST_PACK.credits);
  const [busy, setBusy] = useState(false);
  const pack = PACKS.find((p) => p.credits === credits)!;
  const buy = async () => {
    setBusy(true);
    onLeave?.();
    try {
      await toStripe("/api/stripe/credits", { credits, ...(chat === undefined ? {} : { from: "chat", chat }) });
    } catch {
      await tell("Couldn't start checkout", "Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <Amounts name="topup" value={credits} onChange={setCredits} disabled={busy} />
      <Makes credits={credits} className="justify-center" />
      <Button className="w-full" disabled={busy} onClick={() => void buy()}>
        {busy ? <Loader /> : null}
        Buy {fmtNum(pack.credits)} credits for ${fmtNum(pack.price)}
      </Button>
      <p className="text-center text-[12px] text-balance text-muted">Pay as you go. Unused credits roll over to next month, for up to 12 months{trial ? ". You need a plan after your trial" : ""}.</p>
    </div>
  );
}
