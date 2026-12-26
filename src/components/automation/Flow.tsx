"use client";

import { AtSign, CheckCheck, ChevronDown, ChevronUp, CircleStop, Clock, Copy, EyeOff, GitBranch, Heart, Mail, MessageCircle, MessageCircleReply, MessageSquarePlus, Send, ThumbsUp, Trash2, TrendingUp } from "lucide-react";
import { STEPS, fits, stepLabel, stepWords, triggerWords, type Body, type Mark, type Step, type StepKind, type TriggerKind } from "@/lib/automationRules";
import { ends, pathsOf, type At, type PathName } from "@/lib/automationTree";
import { MenuItem, MenuLine } from "../Menu";
import { AddBelow, CanvasEdge, CanvasNode, EmptyNode, StepTile, type IconTone } from "./Canvas";

// A workflow drawn top to bottom: the trigger, then each step, with a Branch's two paths side by side.

export const TRIGGER_ICON: Record<TriggerKind, React.ReactNode> = { comment: <MessageCircle />, mention: <AtSign />, message: <Mail />, published: <Send />, engagement: <TrendingUp /> };
export const STEP_ICON: Record<StepKind, React.ReactNode> = { reply: <MessageCircleReply />, like: <ThumbsUp />, hide: <EyeOff />, done: <CheckCheck />, comment: <MessageSquarePlus />, notify: <Mail />, wait: <Clock />, branch: <GitBranch />, stop: <CircleStop /> };
export const STEP_TONE: Record<StepKind, IconTone> = { reply: "blue", like: "pink", hide: "red", done: "green", comment: "blue", notify: "purple", wait: "orange", branch: "gray", stop: "gray" };
export const ENGAGEMENT_ICON = <Heart />;

export type Edit = { up: () => void; down: () => void; copy: () => void; remove: () => void };
type Props = {
  body: Body;
  /** "trigger" or a step's id. */
  selected: string | null;
  onSelect: (id: string) => void;
  picking?: At | null;
  /** Without it the flow can only be looked at (a run). */
  onAdd?: (at: At) => void;
  edit?: (id: string) => Edit;
  marks?: Record<string, Mark>;
};

const same = (a: At | null | undefined, b: At) => !!a && a.parent === b.parent && a.path === b.path && a.index === b.index;

export function Flow(p: Props) {
  return (
    <>
      <CanvasNode icon={TRIGGER_ICON[p.body.trigger.kind]} tone="gray" label="Trigger" title={triggerWords(p.body.trigger)} selected={p.selected === "trigger"} mark={p.marks?.trigger} onClick={() => p.onSelect("trigger")} />
      <List {...p} steps={p.body.steps} parent={null} />
    </>
  );
}

function List({ steps, parent, path, ...p }: Props & { steps: Step[]; parent: string | null; path?: PathName }) {
  const { onAdd } = p;
  const spot = (index: number): At => ({ parent, path, index });
  return (
    <>
      {steps.map((s, i) => (
        <div key={s.id} className="flex flex-col items-center">
          {same(p.picking, spot(i)) ? (
            <>
              <CanvasEdge />
              <EmptyNode />
            </>
          ) : null}
          <CanvasEdge onInsert={onAdd ? () => onAdd(spot(i)) : undefined} />
          <CanvasNode
            icon={STEP_ICON[s.kind]}
            tone={STEP_TONE[s.kind]}
            label={stepLabel(s.kind)}
            title={stepWords(s)}
            selected={p.selected === s.id}
            mark={p.marks?.[s.id]}
            onClick={() => p.onSelect(s.id)}
            options={p.edit ? { label: `More for ${stepLabel(s.kind)}`, children: <StepMenu edit={p.edit(s.id)} first={i === 0} last={i === steps.length - 1} /> } : undefined}
          />
          {s.kind === "branch" ? <Paths {...p} branch={s} joins={i < steps.length - 1 || !!onAdd} /> : null}
        </div>
      ))}
      {same(p.picking, spot(steps.length)) ? (
        <>
          <CanvasEdge />
          <EmptyNode />
        </>
      ) : onAdd && !ends(steps) ? (
        <AddBelow onAdd={() => onAdd(spot(steps.length))} />
      ) : null}
    </>
  );
}

/** If on the left, Else on the right. The lines come back together above what follows; a path that
 *  ends in Stop doesn't. */
function Paths({ branch, joins, ...p }: Props & { branch: Step; joins: boolean }) {
  const line = "bg-line-strong";
  return (
    <>
      <span className={`h-5 w-px ${line}`} />
      <div className="flex items-stretch">
        {pathsOf(branch).map(([path, list]) => {
          // The half of the crossbar that reaches from this path's middle to the Branch.
          const half = path === "yes" ? "left-1/2 right-0" : "left-0 right-1/2";
          return (
            <div key={path} className="relative flex min-w-[260px] flex-col items-center px-6">
              <span className={`absolute top-0 h-px ${half} ${line}`} />
              <span className={`h-4 w-px ${line}`} />
              <span className="flex h-5 items-center rounded-full bg-panel px-2 text-[11.5px] font-medium text-body shadow-card">{path === "yes" ? "If" : "Else"}</span>
              <List {...p} steps={list} parent={branch.id} path={path} />
              {joins && !ends(list) ? (
                <>
                  <span className={`min-h-5 w-px flex-1 ${line}`} />
                  <span className={`absolute bottom-0 h-px ${half} ${line}`} />
                </>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}

export function StepMenu({ edit, first, last }: { edit: Edit; first: boolean; last: boolean }) {
  return (
    <>
      <MenuItem icon={<ChevronUp />} disabled={first} onClick={edit.up}>
        Move up
      </MenuItem>
      <MenuItem icon={<ChevronDown />} disabled={last} onClick={edit.down}>
        Move down
      </MenuItem>
      <MenuItem icon={<Copy />} onClick={edit.copy}>
        Duplicate
      </MenuItem>
      <MenuLine />
      <MenuItem icon={<Trash2 />} danger onClick={edit.remove}>
        Delete
      </MenuItem>
    </>
  );
}

/** The steps to add for this trigger, in groups. */
export function StepList({ trigger, branches, onPick }: { trigger: TriggerKind; branches: boolean; onPick: (k: StepKind) => void }) {
  const groups = [...new Set(STEPS.map((s) => s.group))];
  return groups.map((g) => {
    const items = STEPS.filter((s) => s.group === g && fits(s.kind, trigger) && (branches || s.kind !== "branch"));
    return items.length ? (
      <section key={g}>
        <h3 className="mb-1 px-2 text-[12px] font-medium text-muted">{g}</h3>
        {items.map((s) => (
          <button key={s.kind} type="button" onClick={() => onPick(s.kind)} className="flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left text-[13px] font-medium hover:bg-hover">
            <StepTile tone={STEP_TONE[s.kind]}>{STEP_ICON[s.kind]}</StepTile>
            {s.label}
          </button>
        ))}
      </section>
    ) : null;
  });
}
