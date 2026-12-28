import { Check, Plus } from "lucide-react";
import { NetworkLogo } from "@/components/NetworkLogo";
import { PixelField } from "@/components/PixelField";
import { ErrorNote, LinkButton } from "@/components/ui";
import { listChannels } from "@/lib/channels";
import { teamCtx } from "@/lib/session";
import { getBrandCtx } from "@/lib/brands";
import { PROVIDERS, isReady } from "@/lib/providers";
import { OFFERED } from "@/lib/networks";

export default async function WelcomePage() {
  await teamCtx();
  const ctx = await getBrandCtx();
  const channels = await listChannels(ctx.workspaceId, ctx.scope);
  const step = channels.length ? 2 : 1;
  const ready = OFFERED.filter((n) => isReady(PROVIDERS[n.id]));
  // Every network connects through the same dialog, on Channels.
  const href = (id: (typeof OFFERED)[number]["id"]) => `/channels?connect=${id}`;
  return (
    <div data-field="" className="relative flex min-h-0 flex-1 flex-col overflow-y-auto">
      <PixelField />
      <div className="relative mx-auto flex w-full max-w-[720px] flex-col gap-10 px-4 py-10 md:py-16">
        <ol className="grid grid-cols-2 gap-px overflow-hidden rounded-md bg-line shadow-card" aria-label="Progress">
          {["Connect a channel", "Schedule a post"].map((label, i) => {
            const done = i + 1 < step;
            const on = i + 1 === step;
            return (
              <li key={label} aria-current={on ? "step" : undefined} className={`flex h-12 min-w-0 items-center gap-3 px-4 text-[14px] ${on ? "bg-panel text-ink" : done ? "bg-panel text-ink" : "bg-paper text-muted"}`}>
                <span className={`flex size-5 shrink-0 items-center justify-center font-mono text-[12px] ${done ? "bg-ink text-white" : on ? "px-fill text-on-signal" : "bg-panel shadow-chip"}`}>{done ? <Check size={12} /> : i + 1}</span>
                <span className="truncate">{label}</span>
              </li>
            );
          })}
        </ol>
        {step === 1 ? (
          <section className="flex flex-col items-start gap-5">
            <h1 className="text-[44px] leading-[1.08] max-sm:text-[34px]">
              Connect your first channel
              <br />
              <span className="text-muted">Pick where you post.</span>
            </h1>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {ready.map((n) => (
                <a key={n.id} href={href(n.id)} className="flex h-14 min-w-0 items-center gap-2.5 rounded-lg bg-panel px-4 text-[14px] font-medium shadow-card transition-shadow duration-[var(--duration-fast)] hover:shadow-hover">
                  <NetworkLogo id={n.id} size={20} />
                  {n.name}
                </a>
              ))}
            </div>
            {!ready.length ? <ErrorNote message="No networks are set up yet" /> : null}
          </section>
        ) : (
          <section className="flex flex-col items-start gap-5">
            <h1 className="text-[44px] leading-[1.08] max-sm:text-[34px]">
              Schedule your first post
              <br />
              <span className="text-muted">
                {channels.length} {channels.length === 1 ? "channel" : "channels"} connected.
              </span>
            </h1>
            <LinkButton href="/calendar?new=1">
              <Plus /> New post
            </LinkButton>
          </section>
        )}
      </div>
    </div>
  );
}
