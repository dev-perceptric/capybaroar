"use client";

import { Download } from "lucide-react";
import { Button, Empty } from "./ui";
import { Bars, ChannelTable, dailyTitle, Formats, Heatmap, Section, Tiles, TopPosts } from "./Charts";
import { Logo } from "./Logo";
import type { ReportView as Report } from "@/lib/reports";
import type { SectionKey } from "@/lib/reportTimes";

/** A report opened from its link: the brand, the period and the picked sections, ready to print to A4. */
export function ReportView({ report: r }: { report: Report }) {
  const d = r.data;
  const accent = r.white?.accent ?? null;
  const blocks: { key: SectionKey; title: string; note?: string; body: React.ReactNode }[] = [];
  const add = (key: SectionKey, title: string, body: () => React.ReactNode, note?: string) => {
    if (r.sections.includes(key)) blocks.push({ key, title, note, body: key === "notes" || d ? body() : <Empty compact figure="plug" title="No channels" /> });
  };
  add("summary", "Summary", () => (
    <>
      <Tiles data={d!} />
      <div className="mt-4">
        <p className="mb-2 text-[12px] text-muted">{dailyTitle(d!.daily)}</p>
        <Bars daily={d!.daily} />
      </div>
    </>
  ));
  // Followers and By channel are one table; it shows once, under the first of the two that's on.
  const channelsAt = r.sections.find((k) => k === "growth" || k === "channels");
  add("top", "Top posts", () => <TopPosts top={d!.top} channels={r.channels} timezone={r.timezone} />);
  add("best", "Best posting times", () => <Heatmap cells={d!.best} />, r.timezone.replace(/_/g, " "));
  add("formats", "Performance by format", () => <Formats formats={d!.formats} />);
  if (channelsAt) add(channelsAt, "Channel performance", () => <ChannelTable data={d!} channels={r.channels} />);
  if (r.notes) add("notes", "Notes", () => <p className="rounded-lg bg-panel p-4 text-[13px] leading-relaxed whitespace-pre-line shadow-card">{r.notes}</p>);

  return (
    <div className="min-h-dvh bg-shell print:bg-panel">
      <div className="sticky top-0 z-10 flex min-h-[52px] items-center justify-end border-b border-line bg-panel px-3 py-2 print:hidden">
        <Button onClick={() => window.print()}>
          <Download /> Download PDF
        </Button>
      </div>
      <article
        className="report mx-auto w-full max-w-[880px] bg-panel px-5 py-8 md:my-6 md:rounded-xl md:px-10 md:shadow-card print:m-0 print:max-w-none print:rounded-none print:p-0 print:shadow-none"
        style={accent ? ({ "--chart": accent } as React.CSSProperties) : undefined}
      >
        {accent ? <div aria-hidden className="mb-6 h-1 rounded-xs" style={{ background: accent }} /> : null}
        <header className="flex flex-col-reverse items-start gap-4 sm:flex-row">
          <div className="min-w-0 flex-1">
            <p className="label-mono">{r.name}</p>
            <h1 className="mt-2 text-[30px] leading-[1.1] font-medium tracking-[-0.035em] text-balance">
              {r.title} <span className="text-muted">{r.period}</span>
            </h1>
            <p className="mt-2 text-[12px] text-muted">Prepared by {r.workspace}</p>
          </div>
          {r.white?.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.white.logo} alt={r.workspace} className="max-h-14 max-w-40 shrink-0 object-contain sm:ml-auto" />
          ) : !r.white ? (
            <Logo className="mt-1 h-6 w-auto" />
          ) : null}
        </header>
        {blocks.map((b) => (
          <Section key={b.key} title={b.title} note={b.note} className="report-section">
            {b.body}
          </Section>
        ))}
        {r.white ? null : (
          <footer className="mt-10 flex items-center gap-2 border-t border-line pt-4 text-[11px] text-muted">
            <Logo variant="icon" small title="" className="size-4" />
            Made with Capybaroar
          </footer>
        )}
      </article>
    </div>
  );
}
