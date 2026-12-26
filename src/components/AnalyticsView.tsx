"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { BarChart3, ListFilter, Plug } from "lucide-react";
import { Empty, LinkButton, Page, Segmented } from "./ui";
import { Select } from "./Select";
import { NetworkLogo } from "./NetworkLogo";
import { Bars, ChannelTable, dailyTitle, Formats, Heatmap, Section, Tiles, TopPosts } from "./Charts";
import type { Channel } from "@/lib/channels";
import type { Analytics } from "@/lib/analytics";
import { fmtParts } from "@/lib/format";

const day = (d: string) => fmtParts(`${d}T12:00:00`, { month: "short", day: "numeric" });

export function AnalyticsView({ data, channels, channel, timezone }: { data: Analytics; channels: Channel[]; channel: string | null; timezone: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const go = (k: string, v: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    router.push(`/analytics?${p}`);
  };
  const shown = channel ? channels.filter((c) => c.id === channel) : channels;
  // Nothing went out and nothing came in: one figure says so, in place of a page of empty charts.
  const nothing = !data.current.posts && !data.top.length && data.daily.every((d) => !d.posts && !d.engagement);
  const noStats = data.current.posts > 0 && data.current.withStats === 0;

  // The period and the filters sit in the header bar, so the numbers start at the top of the page.
  const actions = (
    <>
        {channels.length > 1 ? (
          <Select<string>
            rest=""
            lead={<ListFilter />}
            ariaLabel="Channel"
            value={channel ?? ""}
            onChange={(v) => go("channel", v || null)}
            options={[{ value: "", label: "All channels", icon: <Plug size={14} /> }, ...channels.map((c) => ({ value: c.id, label: c.name, icon: <NetworkLogo id={c.network} size={14} /> }))]}
          />
        ) : null}
        <Segmented
          label="Period"
          size="sm"
          value={String(data.days)}
          onChange={(v) => go("days", v)}
          options={[
            { value: "7", label: "7 days" },
            { value: "30", label: "30 days" },
            { value: "90", label: "90 days" },
          ]}
        />
    </>
  );
  return (
    <Page icon={<BarChart3 />} title="Analytics" count={`${day(data.since)} to ${day(data.daily.at(-1)?.day ?? data.since)}`} actions={actions} flush>
      <div className="mx-auto w-full max-w-[1320px] p-4 md:p-5">
        {nothing ? (
          <Empty compact figure="plot" title={`No published posts in the last ${data.days} days`} action={<LinkButton href="/calendar">Open calendar</LinkButton>} />
        ) : (
          <>
            <Tiles data={data} />
            {noStats ? <p className="mt-2 text-[12px] text-muted">Metrics update 1 hour after publication.</p> : null}

            <Section title={dailyTitle(data.daily)}>
              <Bars daily={data.daily} />
            </Section>

            <div className="grid gap-x-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <Section title="Best posting times" note={timezone.replace(/_/g, " ")}>
                <Heatmap cells={data.best} />
              </Section>
              <Section title="Performance by format">
                <Formats formats={data.formats} />
              </Section>
            </div>

            <Section title="Top posts">
              <TopPosts top={data.top} channels={channels} timezone={timezone} />
            </Section>
          </>
        )}

        <Section title="Channel performance">
          <ChannelTable data={data} channels={shown} />
        </Section>
      </div>
    </Page>
  );
}
