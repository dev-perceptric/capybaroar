"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "./Overlay";
import { Button } from "./ui";
import { Loader } from "./Loader";
import type { Policy } from "@/lib/policyRules";
import { acceptPolicies } from "@/app/(app)/policy-actions";

/** Shown once when the Terms, Privacy Policy or DPA changed (or were never accepted). Closing it isn't possible:
 *  accepting is how the app is used. */
export function PolicyNotice({ pending, first }: { pending: Policy[]; first: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const accept = () =>
    start(async () => {
      setError("");
      const r = await acceptPolicies(Object.fromEntries(pending.map((p) => [p.doc, p.version])));
      if (r.error) return setError(r.error);
      router.refresh();
    });
  return (
    <Modal
      title={first ? "Before you continue" : "We updated our terms"}
      onClose={() => undefined}
      footer={
        <>
          {error ? <span className="mr-auto text-[13px] text-danger">{error}</span> : null}
          <Button disabled={busy} onClick={accept}>
            {busy ? <Loader /> : null}
            Accept and continue
          </Button>
        </>
      }
    >
      <p className="text-[14px] text-muted">{first ? "Please accept these to use Capybaroar:" : "Please review and accept:"}</p>
      <ul className="mt-3 flex flex-col gap-2 text-[14px]">
        {pending.map((p) => (
          <li key={p.doc}>
            <a href={p.url} target="_blank" rel="noreferrer" className="text-ink underline decoration-line-strong decoration-1 underline-offset-4 hover:decoration-signal">
              {p.title}
            </a>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
