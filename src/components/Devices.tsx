"use client";

import { useState, useTransition } from "react";
import { LogOut, Monitor, MonitorSmartphone, Smartphone, X } from "lucide-react";
import { Badge, Button, CardHead, ErrorNote, IconButton, Loading, Panel, Row, RowIcon, timeAgo, useLoad } from "./ui";
import { askConfirm } from "./Dialogs";
import { forgetDevice, loadDevices, signOutOthers } from "@/app/devices/actions";

// Settings › Your account: where this person is signed in (044_login_devices.sql), with Sign out other devices and a
// way to forget one. Rows come from sign-ins since the list started; the first device never sent an alert.
export function Devices() {
  const list = useLoad(loadDevices, "devices");
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError("");
      const r = await fn().catch((e: unknown) => ({ error: e instanceof Error ? e.message : String(e) }));
      if (r.error) setError(r.error);
      list.reload();
    });
  const rows = list.data;
  return (
    <Panel className="overflow-hidden">
      <CardHead label="Devices" icon={<MonitorSmartphone />}>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy || !rows}
          aria-label="Sign out other devices"
          onClick={async () => {
            if (await askConfirm("Sign out other devices?", { body: "Every device but this one is signed out.", ok: "Sign out" })) run(signOutOthers);
          }}
        >
          <LogOut />
          Sign out others
        </Button>
      </CardHead>
      {list.error ? <div className="px-4 py-3"><ErrorNote message={list.error} /></div> : null}
      {!rows ? (
        list.error ? null : <Loading />
      ) : rows.length === 0 ? (
        <p className="px-4 py-3 text-[13px] text-muted">Devices show here after your next sign-in.</p>
      ) : (
        <div className="divide-y divide-line">
          {rows.map((d) => (
            <Row key={d.id} lead={<RowIcon>{/iphone|ipad|android|phone/i.test(d.label) ? <Smartphone /> : <Monitor />}</RowIcon>} title={d.label} sub={timeAgo(d.lastSeen)}>
              {d.current ? (
                <Badge tone="green">This device</Badge>
              ) : (
                <IconButton label="Forget" align="end" disabled={busy} onClick={() => run(() => forgetDevice(d.id))}>
                  <X />
                </IconButton>
              )}
            </Row>
          ))}
        </div>
      )}
      {error ? <div className="px-4 py-3"><ErrorNote message={error} /></div> : null}
    </Panel>
  );
}
