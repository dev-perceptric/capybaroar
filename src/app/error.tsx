"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { isStaleError, reloadOnce } from "@/components/StaleTab";

// The page for an error nothing nearer caught. The error's own message stays out of sight: in production a server
// error's message is a long note for developers, and a client error's can be anything. The digest is the id that
// matches the server log, so support can find it.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const stale = isStaleError(error.message);
  useEffect(() => {
    if (stale) reloadOnce();
  }, [stale]);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-shell px-6 py-10 text-center">
      <Logo className="mb-3 h-7 w-auto" />
      <h1 className="text-[22px] leading-[1.2] font-medium tracking-[-0.025em] text-balance">{stale ? "Capybaroar was updated" : "Something went wrong"}</h1>
      <p className="max-w-sm text-[13px] text-muted">{stale ? "Loading the new version." : "Reload the page to try again."}</p>
      {!stale && error.digest ? (
        <p className="text-[12px] text-muted">
          Error id <code className="font-mono text-body select-all">{error.digest}</code>
        </p>
      ) : null}
      <div className="mt-2 flex flex-wrap justify-center gap-2 max-sm:[&>*]:h-11">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        {!stale ? (
          <Button variant="ghost" onClick={reset}>
            Try again
          </Button>
        ) : null}
      </div>
    </main>
  );
}
