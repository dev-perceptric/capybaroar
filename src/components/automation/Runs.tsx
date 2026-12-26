"use client";

import { useEffect, useState, useTransition } from "react";
import { CircleStop, RefreshCw } from "lucide-react";
import { runMarks, stepLabel, stepWords, type Entry, type RunStatus } from "@/lib/automationRules";
import { find } from "@/lib/automationTree";
import type { RunRow } from "@/lib/automations";
import { endRun, loadRuns } from "@/app/(app)/automations/actions";
import { Badge, Button, Empty, ErrorNote, IconButton, Loading, timeAgo, useLoad, when, type Tone } from "../ui";
import { NetworkLogo } from "../NetworkLogo";
import { tell } from "../Dialogs";
import { CanvasPane, SidePanel } from "./Canvas";
import { Flow } from "./Flow";
import type { Channel } from "./Panels";

const RUN: Record<RunStatus, [string, Tone]> = { pending: ["Queued", "gray"], running: ["Running", "yellow"], waiting: ["Waiting", "yellow"], done: ["Done", "green"], failed: ["Failed", "red"], stopped: ["Stopped", "gray"] };
const STEP: Record<Entry["status"], [string, Tone]> = { done: ["Done", "green"], skipped: ["Skipped", "gray"], failed: ["Failed", "red"], waiting: ["Waiting", "yellow"] };
const EVERY = 15_000;

/** What went through the automation: a list, and the picked run on the canvas of the version it started on. */
export function Runs({ id, channels }: { id: string; channels: Channel[] }) {
  const data = useLoad(async () => {
    const r = await loadRuns(id);
    if (r.error) throw new Error(r.error);
    return { runs: r.runs ?? [], bodies: r.bodies ?? {} };
  }, id);
  const [openId, setOpen] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const { reload } = data;
  const moving = data.data?.runs.some((r) => r.status === "pending" || r.status === "running");
  useEffect(() => {
    if (!moving) return;
    const t = setInterval(reload, EVERY);
    return () => clearInterval(t);
  }, [moving, reload]);
  if (!data.data) return <div className="min-h-0 flex-1 p-4">{data.error ? <ErrorNote message={data.error} /> : <Loading />}</div>;
  const { runs, bodies } = data.data;
  if (!runs.length)
    return (
      <div className="min-h-0 flex-1 overflow-auto">
        <Empty title="No runs yet" figure="relay">
          Each comment, message or post that starts this automation is listed here.
        </Empty>
      </div>
    );
  const run = runs.find((r) => r.id === openId) ?? null;
  const body = run ? bodies[run.version] : null;
  const network = (r: RunRow) => channels.find((c) => c.id === r.channel_id)?.network;
  const stop = (r: RunRow) =>
    start(async () => {
      const out = await endRun(id, r.id);
      if (out.error) await tell("Unable to stop the run", out.error);
      else reload();
    });
  return (
    <div className="flex min-h-0 flex-1">
      <section aria-label="Runs" className={`flex min-h-0 flex-col bg-panel ${run ? "w-[280px] shrink-0 border-r border-line max-2xl:hidden" : "flex-1"}`}>
        <div className="flex min-h-11 shrink-0 items-center gap-2 border-b border-line px-4">
          <h2 className="flex-1 text-[13px] font-medium">Runs</h2>
          <IconButton label="Refresh" align="end" onClick={reload}>
            <RefreshCw />
          </IconButton>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
          {runs.map((r) => {
            const n = network(r);
            return (
              <li key={r.id}>
                <button type="button" aria-pressed={r.id === openId} onClick={() => setOpen(r.id)} className={`flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left ${r.id === openId ? "bg-signal-soft" : "hover:bg-hover"}`}>
                  {n ? <NetworkLogo id={n} size={16} /> : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{r.label || "Run"}</span>
                    <span className="block truncate text-[12px] text-muted">{r.reason && !run ? `${timeAgo(r.created_at)}, ${r.reason}` : timeAgo(r.created_at)}</span>
                  </span>
                  <Badge tone={RUN[r.status][1]}>{RUN[r.status][0]}</Badge>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      {run && body ? (
        <>
          <CanvasPane key={run.id} className="max-md:hidden" onPaneClick={() => setOpen(null)}>
            <Flow body={body} selected={null} onSelect={() => {}} marks={runMarks(body, run.log, run)} />
          </CanvasPane>
          <SidePanel
            title={run.label || "Run"}
            kind={when(run.created_at)}
            onClose={() => setOpen(null)}
            footer={
              ["pending", "running", "waiting"].includes(run.status) ? (
                <Button variant="ghost" disabled={busy} onClick={() => stop(run)}>
                  <CircleStop /> Stop run
                </Button>
              ) : undefined
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={RUN[run.status][1]}>{RUN[run.status][0]}</Badge>
              {run.status === "waiting" ? <span className="text-[12px] text-muted">Until {when(run.wake_at)}</span> : null}
              {run.reason ? <span className={`text-[12px] ${run.status === "failed" ? "text-danger" : "text-muted"}`}>{run.reason}</span> : null}
            </div>
            <ul className="divide-y divide-line rounded-lg shadow-card empty:hidden">
              {run.log.map((e) => {
                const s = find(body.steps, e.id)?.step;
                if (!s) return null;
                const state = e.status === "waiting" && run.status === "stopped" ? (["Stopped", "gray"] as const) : STEP[e.status];
                return (
                  <li key={e.id} className="flex items-start gap-3 px-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] text-muted">{stepLabel(s.kind)}</span>
                      <span className="block text-[13px] wrap-anywhere">{stepWords(s)}</span>
                      <span className="block text-[12px] text-muted">{[e.path ? (e.path === "yes" ? "If" : "Else") : null, e.note, when(e.at)].filter(Boolean).join(", ")}</span>
                    </span>
                    <Badge tone={state[1]}>{state[0]}</Badge>
                  </li>
                );
              })}
            </ul>
          </SidePanel>
        </>
      ) : null}
    </div>
  );
}
