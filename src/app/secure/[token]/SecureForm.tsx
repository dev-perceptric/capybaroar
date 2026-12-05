"use client";

import { useActionState } from "react";
import { Button, ErrorNote, LinkButton } from "@/components/ui";
import { Loader } from "@/components/Loader";
import { PublicCard } from "@/components/PublicCard";
import { secureAccount, type SecureState } from "../actions";

export function SecureForm({ token }: { token: string }) {
  const [state, action, busy] = useActionState<SecureState, FormData>(secureAccount, {});
  return (
    <PublicCard title={state.done ? "Signed out everywhere." : "Secure your account."} sub={state.done ? "Now set a new password." : "Sign out on every device."}>
      {state.done ? (
        <div className="mt-6 flex flex-col gap-3">
          <p className="text-[13px] text-muted">Every device is signed out within the hour. Set a new password so the old one stops working, then turn on two-factor sign-in in Settings.</p>
          <LinkButton href="/reset" className="w-full justify-center max-sm:h-11">
            Set a new password
          </LinkButton>
        </div>
      ) : (
        <form action={action} className="mt-6 flex flex-col gap-3">
          <input type="hidden" name="token" value={token} />
          <ErrorNote message={state.error ?? ""} />
          <Button type="submit" disabled={busy} className="w-full justify-center max-sm:h-11">
            {busy ? <Loader /> : null}
            Sign out everywhere
          </Button>
        </form>
      )}
    </PublicCard>
  );
}
