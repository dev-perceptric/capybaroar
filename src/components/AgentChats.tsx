"use client";

import Link from "next/link";
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Search,
  SquarePen,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
import { Floating, type Placement } from "./Floating";
import { askConfirm, tell } from "./Dialogs";
import { IconButton } from "./ui";
import {
  deleteChat,
  renameChat,
  starChat,
  type ChatRow,
} from "@/app/(app)/agents/actions";
import { groupChats, searchChats } from "@/lib/chatGroups";
import { read } from "@/lib/read";

// The Agent's chats, like Claude's: a second panel beside the main sidebar on computers (New chat, search, Starred,
// then Recents by day), and the same list in a menu on phones. Each chat can be starred, renamed or deleted from its
// "..." menu. The chat page tells every list to look again with CHATS_EVENT after a message starts or renames a chat.
export const CHATS_EVENT = "capybaroar:chats";

function useChats() {
  const [chats, setChats] = useState<ChatRow[] | null>(null);
  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const c = await read("recentChats");
        if (live) setChats(c);
      } catch {
        if (live) setChats((x) => x ?? []);
      }
    };
    load();
    window.addEventListener(CHATS_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(CHATS_EVENT, load);
    };
  }, []);
  return [chats, setChats] as const;
}

/** Tells every chat list on the page to load again. */
export const chatsChanged = () => window.dispatchEvent(new Event(CHATS_EVENT));

// Whether the panel is open, kept in this browser.
const PANEL_KEY = "capybaroar:chat-panel";
const PANEL_EVENT = "capybaroar:chat-panel";
const panelOpen = () => localStorage.getItem(PANEL_KEY) !== "closed";
const watchPanel = (cb: () => void) => {
  window.addEventListener(PANEL_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PANEL_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

/** The panel's open state, the same in the panel and in the page's "show chats" button. */
export function useChatPanel() {
  const open = useSyncExternalStore(watchPanel, panelOpen, () => true);
  const set = (on: boolean) => {
    localStorage.setItem(PANEL_KEY, on ? "open" : "closed");
    window.dispatchEvent(new Event(PANEL_EVENT));
  };
  return [open, set] as const;
}

const row =
  "relative flex h-8 w-full items-center rounded-md pr-8 pl-2.5 text-left text-[13px] transition-colors";
const item =
  "flex h-8 w-full items-center gap-2 rounded-sm px-2.5 text-left hover:bg-hover";

function ChatItem({
  c,
  current,
  onPick,
  onChange,
}: {
  c: ChatRow;
  current: string | null;
  onPick?: () => void;
  onChange: (next: ChatRow | null) => void;
}) {
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const [, start] = useTransition();
  const on = c.id === current;
  const star = () => {
    setMenu(false);
    onChange({ ...c, starred: !c.starred });
    start(async () => {
      const r = await starChat(c.id, !c.starred);
      if (r.error) await tell("Couldn't change the star", r.error);
      chatsChanged();
    });
  };
  const rename = (name: string) => {
    setEditing(false);
    const title = name.trim();
    if (!title || title === c.title) return;
    onChange({ ...c, title });
    start(async () => {
      const r = await renameChat(c.id, title);
      if (r.error) await tell("Couldn't rename the chat", r.error);
      chatsChanged();
      if (on) router.refresh();
    });
  };
  const remove = async () => {
    setMenu(false);
    if (
      !(await askConfirm(`Delete "${c.title}"?`, {
        body: "The chat and its messages go for good.",
        ok: "Delete",
        danger: true,
      }))
    )
      return;
    onChange(null);
    start(async () => {
      const r = await deleteChat(c.id);
      if (r.error) await tell("Couldn't delete the chat", r.error);
      chatsChanged();
      if (on) router.push("/agents");
    });
  };
  if (editing)
    return (
      <input
        autoFocus
        defaultValue={c.title}
        aria-label="Chat name"
        onFocus={(e) => e.currentTarget.select()}
        onBlur={(e) => rename(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className="h-8 w-full rounded-md bg-panel px-2.5 text-[13px] text-ink shadow-input outline-none focus:shadow-focus"
      />
    );
  return (
    <div className="group/chat relative">
      <Link
        href={`/agents?chat=${c.id}`}
        onClick={onPick}
        onDoubleClick={(e) => {
          e.preventDefault();
          setEditing(true);
        }}
        aria-current={on ? "page" : undefined}
        className={`${row} ${on ? "bg-paper-deep font-medium text-ink" : "text-body hover:bg-hover hover:text-ink"}`}
        title={c.title}
      >
        <span className="truncate">{c.title}</span>
      </Link>
      <button
        ref={anchor}
        type="button"
        aria-label={`More for ${c.title}`}
        aria-haspopup="menu"
        aria-expanded={menu}
        onClick={() => setMenu(!menu)}
        className={`absolute top-1 right-1 size-6 items-center justify-center rounded-sm text-muted hover:bg-hover hover:text-ink ${on || menu ? "flex" : "hidden group-hover/chat:flex focus-visible:flex"}`}
      >
        <MoreHorizontal size={14} />
      </button>
      {menu ? (
        <Floating
          anchor={anchor}
          placement="bottom-end"
          onClose={() => setMenu(false)}
          role="menu"
          className="min-w-40 rounded-lg bg-panel p-1.5 text-[13px] shadow-menu"
        >
          <button type="button" role="menuitem" onClick={star} className={item}>
            {c.starred ? <StarOff size={14} /> : <Star size={14} />}{" "}
            {c.starred ? "Unstar" : "Star"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(false);
              setEditing(true);
            }}
            className={item}
          >
            <Pencil size={14} /> Rename
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={remove}
            className={`${item} text-danger hover:bg-danger-soft`}
          >
            <Trash2 size={14} /> Delete
          </button>
        </Floating>
      ) : null}
    </div>
  );
}

/** New chat, a search box, then every chat in its group. */
function ChatList({
  onPick,
  autoFocus = false,
}: {
  onPick?: () => void;
  autoFocus?: boolean;
}) {
  const [chats, setChats] = useChats();
  const [q, setQ] = useState("");
  const current = useSearchParams().get("chat");
  // Shows a star, a new name or a deletion at once; the list loads again after the save.
  const change = (id: string) => (next: ChatRow | null) =>
    setChats((all) => {
      const rest = all ?? [];
      if (!next) return rest.filter((x) => x.id !== id);
      return rest.map((x) => (x.id === id ? next : x));
    });
  const groups = groupChats(searchChats(chats ?? [], q));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <Link
        href="/agents"
        onClick={onPick}
        className={`${row} gap-2 font-medium text-ink hover:bg-hover`}
      >
        <SquarePen size={14} className="shrink-0 text-muted" />
        New chat
      </Link>
      <label className="flex h-8 items-center gap-2 rounded-md bg-panel px-2.5 shadow-input focus-within:shadow-focus">
        <Search size={14} className="shrink-0 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search chats"
          aria-label="Search chats"
          autoFocus={autoFocus}
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-faint"
        />
      </label>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        {chats && !groups.length ? (
          <p className="px-2.5 py-2 text-[12.5px] text-muted">
            {q.trim() ? "No chats match" : "No chats yet"}
          </p>
        ) : null}
        {groups.map((g) => (
          <section
            key={g.label}
            className="mt-2 flex flex-col gap-0.5 first:mt-0"
          >
            <h3 className="label-mono px-2.5 pt-1 pb-1">{g.label}</h3>
            {g.chats.map((c) => (
              <ChatItem
                key={c.id}
                c={c}
                current={current}
                onPick={onPick}
                onChange={change(c.id)}
              />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

/** The second panel beside the main sidebar on Agents (computers). Collapses to the page's "show chats" button. */
export function ChatPanel() {
  const [open, setOpen] = useChatPanel();
  if (!open) return null;
  return (
    <aside
      aria-label="Chats"
      className="hidden w-[264px] shrink-0 flex-col gap-2 border-r border-line bg-paper px-2.5 pt-2.5 md:flex"
    >
      <div className="flex h-8 items-center justify-between pl-2.5">
        <span className="text-[13px] font-medium text-ink">Chats</span>
        <IconButton label="Hide chats" onClick={() => setOpen(false)}>
          <PanelLeftClose size={16} />
        </IconButton>
      </div>
      <Suspense fallback={null}>
        <ChatList />
      </Suspense>
    </aside>
  );
}

/** The same list for phones, opened from the Agents header. */
export function ChatsMenu({
  anchor,
  onClose,
  placement = "bottom-end",
}: {
  anchor: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  placement?: Placement;
}) {
  return (
    <Floating
      anchor={anchor}
      placement={placement}
      onClose={onClose}
      className="flex max-h-[70vh] w-72 flex-col rounded-lg bg-panel p-1.5 shadow-menu"
    >
      <Suspense fallback={null}>
        <ChatList onPick={onClose} autoFocus />
      </Suspense>
    </Floating>
  );
}
