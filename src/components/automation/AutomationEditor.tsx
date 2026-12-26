"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play, Redo2, Trash2, Undo2, Zap } from "lucide-react";
import { LIMITS, cleanBody, depthOf, newStep, newStepId, problems, stepCount, stepLabel, stepWords, triggerWords, type Automation, type Body, type Step, type StepKind } from "@/lib/automationRules";
import { copyStep, find, insert, nudge, remove, update, type At } from "@/lib/automationTree";
import { removeAutomation, saveAutomation, switchAutomation, turnOnAutomation } from "@/app/(app)/automations/actions";
import { Badge, Button, IconButton, Page, TabNav } from "../ui";
import { MenuButton } from "../Menu";
import { Modal } from "../Overlay";
import { Loader } from "../Loader";
import { askConfirm, tell } from "../Dialogs";
import { CanvasPane, SidePanel } from "./Canvas";
import { Flow, STEP_ICON, STEP_TONE, StepList, StepMenu, TRIGGER_ICON, type Edit } from "./Flow";
import { StepPanel, TriggerPanel, type Channel } from "./Panels";
import { Runs } from "./Runs";
import { STATUS } from "./AutomationsView";

const SAVE_AFTER = 800;
const RETRY = { first: 2000, most: 30_000 };
const UNDOS = 50;

/** One automation: its canvas with a panel for the picked step, and its runs. The draft saves by itself; Turn on (then
 *  Publish changes) puts it live. What's missing shows only there, never on the canvas. */
export function AutomationEditor({ automation: a, channels, metaMessages, runs = false }: { automation: Automation; channels: Channel[]; metaMessages: boolean; runs?: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState<"build" | "runs">(runs ? "runs" : "build");
  const [name, setName] = useState(a.name);
  const [body, setBody] = useState(a.body);
  const [status, setStatus] = useState(a.status);
  const [live, setLive] = useState(a.live);
  const [past, setPast] = useState<Body[]>([]);
  const [future, setFuture] = useState<Body[]>([]);
  // A new automation opens on its trigger: that's the first thing to set.
  const [selected, setSelected] = useState<string | null>(a.live || a.body.steps.length ? null : "trigger");
  const [picking, setPicking] = useState<At | null>(null);
  const [missing, setMissing] = useState<{ id: string; text: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  // Undo changes what the boxes hold, so the panel starts again.
  const [epoch, setEpoch] = useState(0);
  const typing = useRef("");

  const select = (id: string | null) => {
    setPicking(null);
    setSelected(id);
    typing.current = "";
  };

  // Saving -------------------------------------------------------------------------------------------------------------
  const [edits, setEdits] = useState(0);
  const [saved, setSaved] = useState(0);
  const [failed, setFailed] = useState(0);
  const [conflict, setConflict] = useState(false);
  const latest = useRef({ name, body, edits });
  const done = useRef({ edits: 0, revision: a.revision, gone: false });
  const flying = useRef<Promise<boolean> | null>(null);
  useEffect(() => {
    latest.current = { name, body, edits };
  });
  /** Saves what's there now. One at a time: a second call waits, then saves what changed since. */
  const save = useCallback(async (): Promise<boolean> => {
    while (flying.current) await flying.current;
    const cur = latest.current;
    if (cur.edits === done.current.edits || done.current.gone) return true;
    const p = saveAutomation(a.id, cur.name, cur.body, done.current.revision)
      .catch(() => ({ error: "offline" }) as Awaited<ReturnType<typeof saveAutomation>>)
      .then((r) => {
        if (r.revision != null) {
          done.current = { ...done.current, edits: cur.edits, revision: r.revision };
          setSaved(cur.edits);
          setFailed(0);
          return true;
        }
        if (r.conflict) setConflict(true);
        else setFailed((n) => n + 1);
        return false;
      });
    flying.current = p;
    try {
      return await p;
    } finally {
      flying.current = null;
    }
  }, [a.id]);
  const dirty = edits !== saved;
  useEffect(() => {
    if (!dirty || conflict) return;
    const t = setTimeout(() => void save(), failed ? Math.min(RETRY.most, RETRY.first * 2 ** (failed - 1)) : SAVE_AFTER);
    return () => clearTimeout(t);
  }, [edits, dirty, failed, conflict, save]);
  useEffect(() => {
    const leaving = (e: BeforeUnloadEvent) => {
      if (latest.current.edits !== done.current.edits && !done.current.gone) e.preventDefault();
    };
    window.addEventListener("beforeunload", leaving);
    return () => {
      window.removeEventListener("beforeunload", leaving);
      void save();
    };
  }, [save]);

  // Editing ------------------------------------------------------------------------------------------------------------
  /** Changes the draft. `box` names the box being typed in: a word there is one undo, not one a letter. */
  const edit = (next: Body, box = "") => {
    if (!box || box !== typing.current) {
      setPast((p) => [...p.slice(1 - UNDOS), body]);
      setFuture([]);
    }
    typing.current = box;
    setBody(next);
    setEdits((n) => n + 1);
  };
  const step = (from: Body[], setFrom: (b: Body[]) => void, to: Body[], setTo: (b: Body[]) => void) => {
    const next = from[from.length - 1];
    if (!next) return;
    setFrom(from.slice(0, -1));
    setTo([...to, body]);
    setBody(next);
    setEdits((n) => n + 1);
    setEpoch((n) => n + 1);
    typing.current = "";
    if (selected && selected !== "trigger" && !find(next.steps, selected)) setSelected(null);
    setPicking(null);
  };
  const undo = () => step(past, setPast, future, setFuture);
  const redo = () => step(future, setFuture, past, setPast);

  const full = stepCount(body.steps) >= LIMITS.steps;
  const add = (at: At) => {
    if (full) return void tell("Step limit reached", `An automation holds up to ${LIMITS.steps} steps.`);
    setSelected(null);
    setPicking(at);
  };
  const pick = (kind: StepKind) => {
    if (!picking) return;
    const s = newStep(kind, body.trigger.kind);
    edit({ ...body, steps: insert(body.steps, picking, s) });
    select(s.id);
  };
  const editOf = (id: string): Edit => ({
    up: () => edit({ ...body, steps: nudge(body.steps, id, -1) }),
    down: () => edit({ ...body, steps: nudge(body.steps, id, 1) }),
    copy: () => {
      const w = find(body.steps, id);
      if (!w) return;
      const c = copyStep(w.step, newStepId);
      if (stepCount(body.steps) + stepCount([c]) > LIMITS.steps) return void tell("Step limit reached", `An automation holds up to ${LIMITS.steps} steps.`);
      edit({ ...body, steps: insert(body.steps, { parent: w.parent?.step.id ?? null, path: w.parent?.path, index: w.index + 1 }, c) });
      select(c.id);
    },
    remove: async () => {
      const s = find(body.steps, id)?.step;
      // Undo brings a step back, so only a Branch with steps inside asks.
      if (s?.kind === "branch" && s.yes.length + s.no.length && !(await askConfirm("Delete this branch?", { body: "The steps inside it will be deleted too.", ok: "Delete", danger: true }))) return;
      edit({ ...body, steps: remove(body.steps, id) });
      select(null);
    },
  });

  // Going live ---------------------------------------------------------------------------------------------------------
  const networks = [...new Set(channels.filter((c) => body.trigger.channelIds.includes(c.id)).map((c) => c.network))];
  const work = async (what: string, fn: () => Promise<{ error?: string }>, then: () => void) => {
    setBusy(true);
    const r = await fn().catch(() => ({ error: "Check your connection and try again." }));
    setBusy(false);
    if (r.error) await tell(what, r.error);
    else then();
  };
  const turnOn = async () => {
    const wrong = problems(body, networks, metaMessages);
    if (wrong.length) return setMissing(wrong);
    await work(
      live ? "Unable to publish the changes" : "Unable to turn on the automation",
      async () => ((await save()) ? turnOnAutomation(a.id) : { error: "The latest changes aren't saved yet. Try again in a moment." }),
      () => {
        setStatus("live");
        setLive(body);
      },
    );
  };
  const toggle = async () => {
    const on = status !== "live";
    if (!on && !(await askConfirm("Pause this automation?", { body: "Runs in progress will stop.", ok: "Pause" }))) return;
    await work(on ? "Unable to resume the automation" : "Unable to pause the automation", () => switchAutomation(a.id, on), () => setStatus(on ? "live" : "paused"));
  };
  const del = async () => {
    if (!(await askConfirm(`Delete ${name}?`, { body: "Its runs will be deleted too. Replies already sent will remain.", ok: "Delete", danger: true }))) return;
    await work("Unable to delete the automation", () => removeAutomation(a.id), () => {
      done.current.gone = true;
      router.push("/automations");
    });
  };
  const changed = !live || JSON.stringify(cleanBody(live)) !== JSON.stringify(cleanBody(body));

  const chosen = selected && selected !== "trigger" ? find(body.steps, selected) : null;
  const open = !!picking || selected === "trigger" || !!chosen;
  const note = conflict ? "" : failed ? "Not saved. Retrying" : dirty ? "Saving" : edits ? "Saved" : "";
  return (
    <Page
      flush
      icon={<Zap />}
      title={name}
      back={{ label: "Automations", onClick: () => router.push("/automations") }}
      onRename={(v) => {
        setName(v.slice(0, 80));
        setEdits((n) => n + 1);
      }}
      tabs={
        <TabNav
          label="Automation"
          value={tab}
          tabs={[
            { value: "build", label: "Build" },
            { value: "runs", label: "Runs" },
          ]}
          onChange={(t) => {
            setTab(t);
            window.history.replaceState(null, "", t === "runs" ? "?tab=runs" : window.location.pathname);
          }}
        />
      }
      actions={
        <>
          {note ? (
            <span role="status" className={`text-[12px] ${failed ? "text-danger" : "text-muted max-sm:sr-only"}`}>
              {note}
            </span>
          ) : null}
          {tab === "build" ? (
            <span className="flex">
              <IconButton label="Undo" onClick={undo} disabled={!past.length}>
                <Undo2 />
              </IconButton>
              <IconButton label="Redo" onClick={redo} disabled={!future.length}>
                <Redo2 />
              </IconButton>
            </span>
          ) : null}
          {live ? (
            <IconButton label={status === "live" ? "Pause" : "Resume"} disabled={busy} onClick={() => void toggle()}>
              {status === "live" ? <Pause /> : <Play />}
            </IconButton>
          ) : null}
          <IconButton label="Delete automation" align="end" disabled={busy} onClick={() => void del()}>
            <Trash2 />
          </IconButton>
          {changed ? (
            <Button disabled={busy || conflict} onClick={() => void turnOn()}>
              {busy ? <Loader /> : null}
              {live ? "Publish changes" : "Turn on"}
            </Button>
          ) : null}
        </>
      }
    >
      <div className="flex h-full min-h-0 flex-col">
        {conflict ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 border-b border-line bg-warning-soft px-4 py-2 text-[13px]">
            <span className="flex-1">Someone else changed this automation.</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                done.current.gone = true;
                window.location.reload();
              }}
            >
              Load the latest version
            </Button>
          </div>
        ) : null}
        {tab === "runs" ? (
          <Runs id={a.id} channels={channels} />
        ) : (
          <div className="flex min-h-0 flex-1">
            <CanvasPane
              className={open ? "max-md:hidden" : ""}
              onPaneClick={() => select(null)}
              corner={
                <>
                  <Badge tone={STATUS[status][1]}>{STATUS[status][0]}</Badge>
                  {live && changed ? <Badge tone="yellow">Unpublished changes</Badge> : null}
                </>
              }
            >
              <Flow body={body} selected={selected} onSelect={select} picking={picking} onAdd={add} edit={editOf} />
            </CanvasPane>
            {picking ? (
              <SidePanel key="picking" title="Add a step" onClose={() => select(null)}>
                <StepList trigger={body.trigger.kind} branches={depthOf(body.steps, picking.parent) < LIMITS.depth} onPick={pick} />
              </SidePanel>
            ) : selected === "trigger" ? (
              <SidePanel icon={TRIGGER_ICON[body.trigger.kind]} kind="Trigger" title={triggerWords(body.trigger)} onClose={() => select(null)}>
                <TriggerPanel key={epoch} trigger={body.trigger} channels={channels} metaMessages={metaMessages} onChange={(trigger, box) => edit({ ...body, trigger }, box && `trigger:${box}`)} />
              </SidePanel>
            ) : chosen ? (
              <SidePanel
                icon={STEP_ICON[chosen.step.kind]}
                tone={STEP_TONE[chosen.step.kind]}
                kind={stepWords(chosen.step) === stepLabel(chosen.step.kind) ? "Step" : stepLabel(chosen.step.kind)}
                title={stepWords(chosen.step)}
                onClose={() => select(null)}
                footer={
                  <>
                    <MenuButton label="More" placement="top-end">
                      <StepMenu edit={editOf(chosen.step.id)} first={chosen.index === 0} last={chosen.index === chosen.list.length - 1} />
                    </MenuButton>
                    <Button variant="danger" onClick={editOf(chosen.step.id).remove}>
                      <Trash2 /> Delete
                    </Button>
                  </>
                }
              >
                <StepPanel key={`${chosen.step.id}:${epoch}`} step={chosen.step} body={body} networks={networks} onChange={(patch: Partial<Step>, box) => edit({ ...body, steps: update(body.steps, chosen.step.id, patch) }, box && `${chosen.step.id}:${box}`)} />
              </SidePanel>
            ) : null}
          </div>
        )}
      </div>
      {missing ? (
        <Modal title="Complete the setup" onClose={() => setMissing(null)}>
          <ul className="divide-y divide-line rounded-lg shadow-card">
            {missing.map((m, i) => {
              const s = find(body.steps, m.id)?.step;
              return (
                <li key={i} className="flex min-h-12 items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] text-muted">{s ? stepLabel(s.kind) : "Trigger"}</span>
                    <span className="block text-[13px] font-medium">{m.text}</span>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setMissing(null);
                      setTab("build");
                      if (m.text === "Add at least one step") add({ parent: null, index: 0 });
                      else select(m.id);
                    }}
                  >
                    Fix
                  </Button>
                </li>
              );
            })}
          </ul>
        </Modal>
      ) : null}
    </Page>
  );
}
