import { Logo } from "./Logo";
import { Hairline, type FigureName } from "./Hairline";

// The frame of the signed-out screens (sign-in, invites, connect links, the new-device link, app sign-in): the gray
// shell with one white card, the logo, a title, an optional gray line under it, then the screen's own parts.
// The bottom padding grows by --consent-space while the cookie banner is open (CookieConsent.tsx), so a phone can
// scroll the card's buttons out from under it.

/** On a phone, inputs and buttons on these screens are 44px tall; the app's own sizes from a tablet up. */
export const TOUCH = "max-sm:h-11";
/** A text link in a card's footer: 44px tall on a phone, a plain line from a tablet up. */
export const TOUCH_LINK = "max-sm:inline-flex max-sm:min-h-11 max-sm:items-center";

export function PublicCard({ title, sub, line, figure, wide = false, children }: { title: React.ReactNode; figure?: FigureName; sub?: React.ReactNode; line?: React.ReactNode; wide?: boolean; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-shell px-4 pt-10 pb-[calc(40px+var(--consent-space,0px))]">
      <div className={`w-full rounded-2xl bg-panel p-6 shadow-hover sm:p-7 ${wide ? "max-w-[440px]" : "max-w-[400px]"}`}>
        <div className="flex flex-col items-center text-center">
          <Logo className="h-9 w-auto" />
          {figure ? <Hairline name={figure} walk="once" className="mt-4 -mb-3 max-w-[190px]" /> : null}
          <h1 className="mt-6 text-[22px] leading-[1.2] font-medium tracking-[-0.025em] text-balance wrap-anywhere">
            {title}
            {sub ? <span className="mt-0.5 block text-muted">{sub}</span> : null}
          </h1>
          {line ? <p className="mt-2 text-[13px] text-muted wrap-anywhere">{line}</p> : null}
        </div>
        {children}
      </div>
    </div>
  );
}

/** A status line in a card: a sent email, a link that needs a new one. Gray, so yellow stays for focus and picks. */
export function CardNote({ children, alert = false, className = "" }: { children: React.ReactNode; alert?: boolean; className?: string }) {
  return (
    <p role={alert ? "alert" : "status"} className={`rounded-lg bg-paper px-3.5 py-3 text-[13px] text-body shadow-track ${className}`}>
      {children}
    </p>
  );
}
