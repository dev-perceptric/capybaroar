import { useEffect, useRef } from "react";

/** In a browser, only to look at screens while building. */
export function Page({ html, onReady }: { html: string; onReady: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const hear = (e: MessageEvent) => e.source === frame.current?.contentWindow && onReady();
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  });
  return <iframe ref={frame} srcDoc={html} sandbox="allow-scripts" title="" tabIndex={-1} style={{ border: 0, width: "100%", height: "100%", background: "transparent", colorScheme: "normal" }} />;
}
