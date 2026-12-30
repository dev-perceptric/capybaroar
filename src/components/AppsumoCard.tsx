"use client";

import { useEffect, useState, useTransition } from "react";
import { addLicense, openLicense } from "@/app/appsumo/actions";
import { Loader } from "./Loader";
import { PublicCard } from "./PublicCard";
import { Select } from "./Select";
import { Button, ErrorNote, Field } from "./ui";

/** Swaps AppSumo's one-time code in the address for the ticket, so a refresh keeps the license. */
export function CleanAddress({ ticket }: { ticket: string }) {
  useEffect(() => window.history.replaceState(null, "", `/appsumo?t=${encodeURIComponent(ticket)}`), [ticket]);
  return null;
}

/** A signed-in buyer: pick the workspace the plan goes to, or open the one that has it (`done`). */
export function AppsumoCard({ title, line, ticket, workspaces = [], first, done }: { title: string; line: string; ticket: string; workspaces?: { id: string; name: string }[]; first?: string; done?: string }) {
  const [ws, setWs] = useState(first ?? "");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const go = () =>
    start(async () => {
      const r = await (done ? openLicense(ticket) : addLicense(ticket, ws));
      if (r?.error) setError(r.error);
    });
  return (
    <PublicCard title={title} line={line}>
      <CleanAddress ticket={ticket} />
      <ErrorNote message={error} className="mt-6" />
      <div className="mt-6 flex flex-col gap-4 max-sm:[&_button]:h-11">
        {workspaces.length > 1 ? (
          <Field label="Workspace">
            <Select ariaLabel="Workspace" value={ws} onChange={setWs} options={workspaces.map((w) => ({ value: w.id, label: w.name }))} />
          </Field>
        ) : null}
        <Button className="w-full" disabled={busy} onClick={go}>
          {busy ? <Loader /> : null}
          {done ? "Open workspace" : workspaces.length > 1 ? "Add plan" : `Add to ${workspaces[0]?.name}`}
        </Button>
      </div>
    </PublicCard>
  );
}
