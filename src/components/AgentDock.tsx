"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUp, Bot, Maximize2, SquarePen, X } from "lucide-react";
import { Chip, IconButton, IconLink } from "./ui";
import { Sheet } from "./Overlay";
import { Loader } from "./Loader";
import { Avatar, Bubble, type Shown } from "./AgentChat";
import { CHATS_EVENT } from "./AgentChats";
import { creditGate } from "./creditGate";
import { loadChat, send } from "@/app/(app)/agents/actions";
import { AGENT_DONE_EVENT, AGENT_OPEN_EVENT, HERE_EVENT, pageOf, suggestionsFor, type Here, type HereDetail } from "@/lib/agentHere";

// The agent beside every page, like Omniscient's Otto: a box floats at the bottom of the page with a chip naming
// what's on screen (the Calendar's week, the post open in the editor). Sending opens a panel on the right and the
// page makes room; the panel stays open from page to page while the chip follows. Pages say what they show with
// showHere (agentHere.ts); the dock tells them when the agent saved or changed posts (AGENT_DONE_EVENT), so they load
// them again.

/** The panel's width, and the room the page leaves for it (the panel plus its edge). */
const PANEL_W = 380;
const PANEL_EDGE = 8;
const PANEL_ROOM = PANEL_W + PANEL_EDGE;
/** How far an area must reach under the box to need room. */
const UNDER_MIN = 4;
// An overflow-y that scrolls: accepts "auto" and "scroll", rejects "hidden" and "visible".
// https://regex101.com/?regex=auto%7Cscroll&testString=auto
const SCROLLS = /auto|scroll/;
/** The open chat is kept for this tab, so a reload finds it. */
const CHAT_KEY = "cb_dock_chat";
/** The tallest the box's text grows before it scrolls. */
const BOX_MAX = 160;

const WIDE = "(min-width: 768px)";
const subscribeWide = (cb: () => void) => {
  const m = window.matchMedia(WIDE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useWide = () => useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => true);

/** Gives scrolling areas under the box room at their end, so the box never covers the last row. */
function useRoom(area: React.RefObject<HTMLElement | null>, box: React.RefObject<HTMLElement | null>, showing: boolean) {
  useEffect(() => {
    const root = area.current;
    if (!root) return;
    const clear = () => {
      root.style.removeProperty("--agent-h");
      root.querySelectorAll("[data-agent-pad]").forEach((el) => el.removeAttribute("data-agent-pad"));
    };
    if (!showing) return clear();
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const dock = box.current;
        if (!dock) return;
        const b = dock.getBoundingClientRect();
        const room = `${Math.ceil(b.height)}px`;
        // Set only on a change: the style change would wake this check again.
        if (root.style.getPropertyValue("--agent-h") !== room) root.style.setProperty("--agent-h", room);
        root.querySelectorAll<HTMLElement>('[class*="overflow"]').forEach((el) => {
          if (dock.contains(el)) return;
          const r = el.getBoundingClientRect();
          const under = r.height > 0 && r.top < b.top && r.bottom > b.top + UNDER_MIN && r.right > b.left && r.left < b.right && SCROLLS.test(getComputedStyle(el).overflowY);
          el.toggleAttribute("data-agent-pad", under);
        });
      });
    };
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(root);
    if (box.current) sizes.observe(box.current);
    const changes = new MutationObserver(fit);
    changes.observe(root, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      changes.disconnect();
      clear();
    };
  }, [area, box, showing]);
}

export function AgentDock({ on, children }: { on: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const wide = useWide();
  const base = pageOf(path);
  // What pages said they show: their own view (kept for the path it came from) and a post open over it.
  const [view, setView] = useState<{ path: string; here: Here } | null>(null);
  const [post, setPost] = useState<Here | null>(null);
  // The chip can be taken off for the next message; a new page brings it back.
  const [dropped, setDropped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [messages, setMessages] = useState<Shown[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const area = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLFormElement>(null);
  const end = useRef<HTMLDivElement>(null);

  const own: Here | null = base ? { page: base.page, label: base.label } : null;
  const pageHere = view?.path === path ? view.here : own;
  const here = post ?? pageHere;
  const hereKey = here ? `${here.page}:${here.label}:${here.postId ?? ""}` : "";
  const about = here && dropped !== hereKey ? here : null;

  useEffect(() => {
    const listen = (e: Event) => {
      const d = (e as CustomEvent<HereDetail>).detail;
      if (d.layer === "post") setPost(d.here);
      else setView(d.here ? { path: window.location.pathname, here: d.here } : null);
    };
    const openPanel = () => setOpen(true);
    window.addEventListener(HERE_EVENT, listen);
    window.addEventListener(AGENT_OPEN_EVENT, openPanel);
    return () => {
      window.removeEventListener(HERE_EVENT, listen);
      window.removeEventListener(AGENT_OPEN_EVENT, openPanel);
    };
  }, []);

  // The chat kept for this tab comes back after a reload.
  useEffect(() => {
    let id: string | null = null;
    try {
      id = sessionStorage.getItem(CHAT_KEY);
    } catch {
      // nothing kept
    }
    if (!id) return;
    const kept = id;
    void (async () => {
      const c = await loadChat(kept).catch(() => null);
      if (!c) return;
      setChatId(kept);
      setTitle(c.title);
      setMessages(c.messages);
    })();
  }, []);
  const keepChat = (id: string | null) => {
    setChatId(id);
    try {
      if (id) sessionStorage.setItem(CHAT_KEY, id);
      else sessionStorage.removeItem(CHAT_KEY);
    } catch {
      // kept for this visit only
    }
  };

  // The page leaves room for the panel, the post editor included (it covers the screen up to --agent-dock).
  const showPanel = on && open && path !== "/agents";
  useEffect(() => {
    const root = document.documentElement;
    if (showPanel && wide) root.style.setProperty("--agent-dock", `${PANEL_ROOM}px`);
    else root.style.removeProperty("--agent-dock");
    return () => {
      root.style.removeProperty("--agent-dock");
    };
  }, [showPanel, wide]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length, pending, showPanel]);

  const showBox = on && !showPanel && !post && !!base;
  useRoom(area, box, showBox);

  const submit = useCallback(
    (t: string) => {
      const msg = t.trim();
      if (!msg || busy) return;
      setText("");
      setError("");
      setPending(msg);
      setOpen(true);
      start(async () => {
        const r = await send(chatId, msg, "auto", [], undefined, about ?? undefined);
        if (r.error || !r.chatId) {
          setPending(null);
          if (!(await creditGate(r.error))) setError(r.error ?? "Couldn't send");
          setText(msg);
          return;
        }
        const c = await loadChat(r.chatId).catch(() => null);
        setPending(null);
        if (r.chatId !== chatId) window.dispatchEvent(new Event(CHATS_EVENT));
        keepChat(r.chatId);
        if (c) {
          setTitle(c.title);
          setMessages(c.messages);
        }
        window.dispatchEvent(new CustomEvent(AGENT_DONE_EVENT, { detail: { posts: r.posts ?? [] } }));
        router.refresh();
      });
    },
    [busy, chatId, about, router],
  );

  const newChat = () => {
    keepChat(null);
    setTitle("");
    setMessages([]);
    setError("");
  };

  const suggestions = about && !messages.length ? suggestionsFor(about.page) : [];
  const chip = about ? (
    <span className="inline-flex h-6 max-w-full items-center gap-1 rounded-full bg-signal-soft pr-0.5 pl-2.5 text-[12px] font-medium text-ink shadow-picked">
      <span className="min-w-0 break-words">{about.label}</span>
      <button type="button" aria-label={`Don't send ${about.label}`} onClick={() => setDropped(hereKey)} className="flex size-5 shrink-0 items-center justify-center rounded-full text-muted hover:bg-signal hover:text-on-signal">
        <X size={12} />
      </button>
    </span>
  ) : null;

  const thread = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 px-4 py-5">
          {messages.map((m, i) => (
            <Bubble key={m.key} m={m} first={m.role !== "user" && m.role !== "files" && (i === 0 || ["user", "files"].includes(messages[i - 1].role))} last={i === messages.length - 1} />
          ))}
          {pending ? (
            <>
              <Bubble m={{ key: "p", role: "user", text: pending }} first={false} last={false} />
              <div className="grid grid-cols-[28px_minmax(0,1fr)] gap-3">
                <Avatar />
                <span className="flex h-7 items-center" aria-label="Working">
                  <Loader />
                </span>
              </div>
            </>
          ) : null}
          {!messages.length && !pending ? <p className="px-1 text-[13px] text-muted">Ask about what&apos;s on screen</p> : null}
          <div ref={end} />
        </div>
      </div>
      <div className="shrink-0 px-3 pb-3">
        <Box text={text} setText={setText} chip={chip} suggestions={suggestions} busy={busy} error={error} onSend={submit} autoFocus />
      </div>
    </div>
  );

  const head = (
    <div className="flex h-[52px] shrink-0 items-center gap-1 border-b border-line pr-2 pl-4">
      <Bot size={16} className="shrink-0 text-muted" />
      <h2 className="min-w-0 flex-1 text-[14px] font-medium break-words text-ink">{title || "Agent"}</h2>
      {chatId ? (
        <IconLink href={`/agents?chat=${chatId}`} label="Open in Agents">
          <Maximize2 size={15} />
        </IconLink>
      ) : null}
      <IconButton label="New chat" onClick={newChat} disabled={busy}>
        <SquarePen size={15} />
      </IconButton>
      <IconButton label="Close" align="end" onClick={() => setOpen(false)}>
        <X size={15} />
      </IconButton>
    </div>
  );

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
      <div ref={area} className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {children}
        {showBox ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-4 md:pr-6 md:pb-6">
            <Box ref={box} text={text} setText={setText} chip={chip} suggestions={suggestions} busy={busy} error={error} onSend={submit} floating />
          </div>
        ) : null}
      </div>
      {showPanel && wide ? (
        <aside aria-label="Agent" className="relative z-[81] my-2 mr-2 flex min-h-0 shrink-0 flex-col overflow-hidden rounded-lg bg-panel shadow-card" style={{ width: PANEL_W }}>
          {head}
          {thread}
        </aside>
      ) : null}
      {!wide ? (
        <Sheet open={showPanel} onClose={() => setOpen(false)} label="Agent">
          {head}
          {thread}
        </Sheet>
      ) : null}
    </div>
  );
}

/** The message box: the chip and suggestions over the text, send on the right. */
function Box({ ref, text, setText, chip, suggestions, busy, error, onSend, floating = false, autoFocus = false }: { ref?: React.Ref<HTMLFormElement>; text: string; setText: (v: string) => void; chip: React.ReactNode; suggestions: string[]; busy: boolean; error: string; onSend: (t: string) => void; floating?: boolean; autoFocus?: boolean }) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, BOX_MAX)}px`;
  }, [text]);
  const offer = suggestions.length && !text && (focused || !floating) ? suggestions : [];
  return (
    <form
      ref={ref}
      onSubmit={(e) => {
        e.preventDefault();
        onSend(text);
      }}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      className={`pointer-events-auto w-full rounded-2xl bg-panel transition-shadow duration-[var(--duration-fast)] focus-within:shadow-focus ${floating ? "max-w-[680px] shadow-menu" : "shadow-input"}`}
    >
      {chip || offer.length ? (
        <div className="flex flex-wrap items-center gap-1.5 px-3 pt-2.5">
          {chip}
          {offer.map((s) => (
            <Chip key={s} size="sm" onClick={() => onSend(s)} disabled={busy}>
              {s}
            </Chip>
          ))}
        </div>
      ) : null}
      <div className="flex items-end gap-1.5 py-1.5 pr-1.5 pl-3.5">
        <textarea
          ref={input}
          aria-label="Ask the agent"
          rows={1}
          value={text}
          autoFocus={autoFocus}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onSend(text);
            }
          }}
          placeholder="Ask the agent"
          className="block min-w-0 flex-1 resize-none bg-transparent py-1.5 text-[14px] leading-normal text-ink outline-none placeholder:text-faint"
          style={{ maxHeight: BOX_MAX }}
        />
        <IconButton type="submit" variant="primary" tip="top" align="end" label="Send" disabled={!text.trim() || busy}>
          {busy ? <Loader /> : <ArrowUp size={16} />}
        </IconButton>
      </div>
      {error ? (
        <p role="alert" className="px-3.5 pb-2 text-[12px] text-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
}
