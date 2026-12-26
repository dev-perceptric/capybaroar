"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";
import { Button, Switch } from "./ui";
import { consentCookie, consentHidden, readConsent } from "@/lib/consentRules";

/** The cookie banner, the same choice as the website's (one cookie on .capybaroar.com). Shows until someone picks. */
const subscribe = (fn: () => void) => {
  window.addEventListener("cb-consent", fn);
  return () => window.removeEventListener("cb-consent", fn);
};
// On the server we can't see cookies, so nothing renders there; the browser then shows the banner if no choice is saved.
const chosen = () => (readConsent(document.cookie) ? "yes" : "no");
const serverChosen = () => "yes";

export function CookieConsent() {
  const path = usePathname() ?? "/";
  const saved = useSyncExternalStore(subscribe, chosen, serverChosen);
  const [reopened, setReopened] = useState(false);
  const [details, setDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    const reopen = () => {
      setAnalytics(readConsent(document.cookie)?.analytics ?? false);
      setDetails(true);
      setReopened(true);
    };
    window.addEventListener("cb-consent-open", reopen);
    return () => window.removeEventListener("cb-consent-open", reopen);
  }, []);

  const open = saved === "no" || reopened;
  const shown = open && !consentHidden(path);

  // While the banner is up, --consent-space on <html> is its height plus its gap, so the signed-out cards
  // (PublicCard.tsx) can scroll their buttons out from under it on a phone.
  useEffect(() => {
    const el = box.current;
    if (!shown || !el) return;
    const root = document.documentElement;
    const fit = () => root.style.setProperty("--consent-space", `${Math.ceil(el.getBoundingClientRect().height) + 16}px`);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--consent-space");
    };
  }, [shown, details]);

  if (!shown) return null;

  const save = (a: boolean) => {
    document.cookie = consentCookie({ analytics: a }, location.hostname, location.protocol === "https:");
    window.dispatchEvent(new CustomEvent("cb-consent", { detail: { analytics: a } }));
    setReopened(false);
  };

  return (
    <section ref={box} role="dialog" aria-labelledby="cc-title" className="fixed right-4 bottom-4 left-4 z-[60] rounded-2xl bg-panel p-5 text-[13px] shadow-modal sm:right-auto sm:w-[380px]">
      <h2 id="cc-title" className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <Cookie size={16} className="text-muted" />
        Cookies
      </h2>
      <p className="mt-1 text-muted">Essential cookies keep the app working. Analytics cookies are optional and off by default.</p>
      {details ? (
        <div className="mt-3">
          <div className="flex items-start gap-3 border-t border-line py-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink">Essential</p>
              <p className="text-muted">Sign-in, security and your settings</p>
            </div>
            <span className="rounded-sm bg-shell px-2 py-0.5 text-[12px] font-medium text-muted">Always on</span>
          </div>
          <div className="flex items-start gap-3 border-t border-line py-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-ink">Analytics</p>
              <p className="text-muted">Visit counts used to improve the app</p>
            </div>
            <Switch on={analytics} label="Analytics" onChange={setAnalytics} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="ghost" onClick={() => save(false)}>
              Reject all
            </Button>
            <Button onClick={() => save(analytics)}>Save</Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button onClick={() => save(true)}>Accept all</Button>
          <Button variant="ghost" onClick={() => save(false)}>
            Reject all
          </Button>
          <button type="button" onClick={() => setDetails(true)} className="ml-auto min-h-[34px] px-1 font-medium text-ink underline underline-offset-2">
            Choose
          </button>
        </div>
      )}
    </section>
  );
}

/** Opens the banner again, with the choices shown (for a "Cookie settings" link). */
export const openCookieSettings = () => window.dispatchEvent(new Event("cb-consent-open"));
