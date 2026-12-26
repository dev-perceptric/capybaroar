"use client";

import { useEffect, useState, useTransition } from "react";
import { Cookie, Download } from "lucide-react";
import { openCookieSettings } from "./CookieConsent";
import { Badge, Button, LinkButton, Row, RowIcon, type Tone } from "./ui";
import { Loader } from "./Loader";
import { fmtDateTime } from "@/lib/format";
import { fmtBytes, type ExportView } from "@/lib/exportRules";
import { exportStatus, requestExport, type Exports } from "@/app/(app)/settings/export-actions";

export type DataExportProps = {
  /** This person's last "Personal data export" (lastExports in src/lib/exports.ts). */
  account: ExportView | null;
  /** The workspace's last export by this person; only shown to owners. */
  workspace: ExportView | null;
  owner: boolean;
  /** Show one part only, to place them in different panes (default: both). */
  only?: "account" | "workspace";
};

const STATE: Record<ExportView["status"], { label: string; tone: Tone }> = {
  queued: { label: "Preparing", tone: "amber" },
  running: { label: "Preparing", tone: "amber" },
  ready: { label: "Ready", tone: "green" },
  failed: { label: "Failed", tone: "red" },
};

const working = (v: ExportView | null) => v?.status === "queued" || v?.status === "running";

/** Settings: "Personal data export" for everyone, "Workspace data export" for owners. The link is also emailed.
 *  Rows for a `Rows` card. */
export function DataExport({ account, workspace, owner, only }: DataExportProps) {
  const [now, setNow] = useState<Exports>({ account, workspace });
  // New props from the server (a refresh) replace what was looked up here.
  const [given, setGiven] = useState<Exports>({ account, workspace });
  if (given.account !== account || given.workspace !== workspace) {
    setGiven({ account, workspace });
    setNow({ account, workspace });
  }
  const busy = working(now.account) || working(now.workspace);
  // While one is being made, look again every 5 seconds.
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void exportStatus().then((r) => r.exports && setNow(r.exports)).catch(() => {});
    }, 5000);
    return () => clearInterval(t);
  }, [busy]);
  return (
    <>
      {only !== "workspace" ? <Part title="Personal data export" kind="account" last={now.account} onChange={setNow} /> : null}
      {only !== "workspace" ? (
        <Row
          lead={
            <RowIcon>
              <Cookie />
            </RowIcon>
          }
          title="Cookies"
        >
          <Button variant="ghost" size="sm" aria-label="Cookie settings" onClick={openCookieSettings}>
            Change
          </Button>
        </Row>
      ) : null}
      {owner && only !== "account" ? <Part title="Workspace data export" kind="workspace" last={now.workspace} onChange={setNow} /> : null}
    </>
  );
}

function Part({ title, kind, last, onChange }: { title: string; kind: "account" | "workspace"; last: ExportView | null; onChange: (e: Exports) => void }) {
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const go = () =>
    start(async () => {
      setMsg("");
      const r = await requestExport(kind).catch(() => ({ error: "Unable to reach the export. Try again.", exports: undefined }));
      if (r.exports) onChange(r.exports);
      setMsg(r.error ?? "");
    });
  const state = last ? STATE[last.status] : null;
  return (
    <Row
      lead={
        <RowIcon>
          <Download />
        </RowIcon>
      }
      title={title}
      sub={
        msg ? (
          <span role="alert" className="text-danger">
            {msg}
          </span>
        ) : last ? (
          last.status === "ready" ? (
            [last.size != null ? fmtBytes(last.size) : "", last.expiresAt ? `until ${fmtDateTime(last.expiresAt)}` : ""].filter(Boolean).join(", ")
          ) : (
            fmtDateTime(last.createdAt)
          )
        ) : undefined
      }
    >
      {state && last?.status !== "ready" ? (
        <Badge tone={state.tone} dot>
          {state.label}
        </Badge>
      ) : null}
      {last?.status === "ready" ? (
        <LinkButton href={`/api/exports/${last.id}`} variant="ghost" size="sm" external>
          <Download /> Download
        </LinkButton>
      ) : null}
      <Button variant={last?.status === "ready" ? "plain" : "ghost"} size="sm" aria-label={title} disabled={pending || working(last)} onClick={go}>
        {pending ? <Loader /> : null}
        {last?.status === "ready" ? "Create new export" : kind === "workspace" ? "Export" : "Prepare"}
      </Button>
    </Row>
  );
}
