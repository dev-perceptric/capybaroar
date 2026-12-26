"use client";

import { useTransition, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Row, RowIcon, Switch, useLoad } from "./ui";
import { loadRequireTwoFactor, setRequireTwoFactor } from "@/app/(app)/settings/mfa-actions";

/** Workspace settings: owners require two-factor sign-in for everyone in the workspace. Others see it, switched off.
 *  A row for a `Rows` card. */
export function RequireTwoFactor() {
  const { data, error, set } = useLoad(loadRequireTwoFactor, "require-two-factor");
  const [msg, setMsg] = useState("");
  const [busy, start] = useTransition();
  const wrong = msg || error;
  const change = (on: boolean) =>
    data &&
    start(async () => {
      setMsg("");
      const r = await setRequireTwoFactor(on);
      if (r.error) return setMsg(r.error);
      set({ ...data, on });
    });
  return (
    <Row
      lead={
        <RowIcon>
          <ShieldCheck />
        </RowIcon>
      }
      title="Two-factor sign-in requirement"
      sub={
        wrong ? (
          <span role="alert" className="text-danger">
            {wrong}
          </span>
        ) : undefined
      }
    >
      <Switch on={!!data?.on} label="Require two-factor sign-in" disabled={busy || !data?.owner} onChange={change} />
    </Row>
  );
}
