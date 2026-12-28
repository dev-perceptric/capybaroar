import Link from "next/link";
import { Logo } from "./Logo";
import { Hairline, type FigureName } from "./Hairline";
import { PixelField } from "./PixelField";

// The frame of the signed-out screens (sign-in, invites, connect links, the new-device link, app sign-in), ruled like the
// homepage: the logo in a header, then a white card over a field of marks. With `aside` the page splits in two, the form
// on the left and the capybara in its hot spring on the right.
// The bottom padding grows by --consent-space while the cookie banner is open (CookieConsent.tsx), so a phone can
// scroll the card's buttons out from under it.

/** On a phone, inputs and buttons on these screens are 44px tall; the app's own sizes from a tablet up. */
export const TOUCH = "max-sm:h-11 sm:h-10";
/** A text link in a card's footer: 44px tall on a phone, a plain line from a tablet up. */
export const TOUCH_LINK = "max-sm:inline-flex max-sm:min-h-11 max-sm:items-center";

/** The ruled page: a header with the logo between two hairlines, and a plus where the lines cross. */
export function PublicFrame({ children, home = "/" }: { children: React.ReactNode; home?: string }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="border-b border-line">
        <div className="plus mx-auto flex h-[68px] w-[calc(100%-32px)] max-w-[1168px] items-center border-x border-line px-5 sm:px-8">
          <Link href={home} aria-label="Capybaroar">
            <Logo title="" className="h-6 w-auto" />
          </Link>
        </div>
      </header>
      <div className="relative flex flex-1 flex-col">{children}</div>
    </div>
  );
}

export function PublicCard({ title, sub, line, figure, wide = false, aside = false, children }: { title: React.ReactNode; figure?: FigureName; sub?: React.ReactNode; line?: React.ReactNode; wide?: boolean; aside?: boolean; children?: React.ReactNode }) {
  const head = (
    <>
      <h1 className={`leading-[1.1] text-balance wrap-anywhere ${aside ? "text-[40px]" : "text-[32px]"}`}>
        {title}
        {sub ? <span className="mt-1 block text-muted">{sub}</span> : null}
      </h1>
      {line ? <p className="mt-3 text-[15px] text-muted wrap-anywhere">{line}</p> : null}
    </>
  );
  if (aside)
    return (
      <PublicFrame>
        <div className="mx-auto grid w-[calc(100%-32px)] max-w-[1168px] flex-1 border-x border-line lg:grid-cols-[1fr_1.05fr]">
          <div className="flex items-center justify-center px-5 pt-12 pb-[calc(48px+var(--consent-space,0px))] sm:px-8">
            <div className="w-full max-w-[380px]">
              {head}
              {children}
            </div>
          </div>
          <div data-field="" className="relative hidden items-center justify-center overflow-hidden border-l border-line bg-chip lg:flex">
            <PixelField kind="rise" />
            <Hairline name="capybara" walk="loop" className="relative max-w-[560px]" />
          </div>
        </div>
      </PublicFrame>
    );
  return (
    <PublicFrame>
      <div data-field="" className="relative mx-auto flex w-[calc(100%-32px)] max-w-[1168px] flex-1 items-center justify-center border-x border-line px-3 pt-10 pb-[calc(40px+var(--consent-space,0px))]">
        <PixelField kind="rise" />
        <div className={`relative w-full rounded-lg bg-panel p-6 shadow-menu sm:p-8 ${wide ? "max-w-[480px]" : "max-w-[430px]"}`}>
          {figure ? <Hairline name={figure} walk="once" className="mx-auto -mt-3 mb-1 max-w-[230px]" /> : null}
          {head}
          {children}
        </div>
      </div>
    </PublicFrame>
  );
}

/** A status line in a card: a sent email, a link that needs a new one. */
export function CardNote({ children, alert = false, className = "" }: { children: React.ReactNode; alert?: boolean; className?: string }) {
  return (
    <p role={alert ? "alert" : "status"} className={`rounded-md bg-shell-deep px-3.5 py-3 text-[14px] text-body shadow-[inset_3px_0_0_var(--blue)] ${className}`}>
      {children}
    </p>
  );
}
