"use client";

import { useState, useTransition } from "react";
import { Button, ErrorNote } from "./ui";
import { Loader } from "./Loader";
import { PublicCard } from "./PublicCard";
import { accept, signOutTo } from "@/app/invite/actions";

/** The invite page: who invited you to what, and the one button that joins. Also the card for a review or report
 *  link that was turned off. */
export function InviteCard({ title, line, token, mismatch, children }: { title: string; line?: string; token?: string; mismatch?: { invited: string; signedIn: string }; children?: React.ReactNode }) {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const actions = token || children;
  return (
    <PublicCard title={title} line={line}>
      {mismatch ? (
        <p role="alert" className="mt-6 rounded-lg bg-danger-soft px-3.5 py-2.5 text-[13px] text-danger">
          This invite is for <span className="font-medium break-all">{mismatch.invited}</span>. You are signed in as <span className="font-medium break-all">{mismatch.signedIn}</span>.
        </p>
      ) : null}
      <ErrorNote message={error} className="mt-6" />
      {actions ? (
        <div className="mt-6 flex flex-col gap-2 [&>*]:w-full max-sm:[&>*]:h-11">
          {token && mismatch ? (
            <Button disabled={busy} onClick={() => start(() => signOutTo(token))}>
              {busy ? <Loader /> : null}
              Switch account
            </Button>
          ) : token ? (
            <Button
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const r = await accept(token);
                  if (r?.error) setError(r.error);
                })
              }
            >
              {busy ? <Loader /> : null}
              Join
            </Button>
          ) : null}
          {children}
        </div>
      ) : null}
    </PublicCard>
  );
}
