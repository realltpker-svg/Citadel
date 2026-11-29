"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { WeatherPayload } from "@/lib/weather";
import {
  DEFAULT_SETTINGS,
  type Alarm,
  type AppNotification,
  type CalEvent,
  type Idea,
  type List,
  type ListItem,
  type Note,
  type Project,
  type Reminder,
  type Task,
  type Timer,
  type UserSettings,
  type ViewId,
  type WorldClock,
} from "@/lib/types";

export type NoteFolder = {
  id: string;
  name: string;
  color: string;
  created_at: string;
};

export type QuickNote = {
  id: string;
  body: string;
  updated_at: string;
};

export type Holiday = {
  date: string;
  nameNl: string;
  nameEn: string;
};

export type MutateTable =
  | "notes"
  | "note_folders"
  | "tasks"
  | "reminders"
  | "events"
  | "alarms"
  | "projects"
  | "ideas"
  | "lists"
  | "list_items"
  | "world_clocks"
  | "notifications"
  | "timers"
  | "quick_notes";

export type BootstrapState = {
  viewer: { name: string; email: string; simulated: boolean } | null;
  settings: UserSettings;
  notes: Note[];
  folders: NoteFolder[];
  tasks: Task[];
  reminders: Reminder[];
  events: CalEvent[];
  alarms: Alarm[];
  projects: Project[];
  ideas: Idea[];
  lists: List[];
  worldClocks: WorldClock[];
  notifications: AppNotification[];
  timers: Timer[];
  quickNote: QuickNote | null;
  holidays: Holiday[];
  weather: WeatherPayload | null;
  push: { configured: boolean; publicKey: string | null };
  serverNow: string | null;
};

const EMPTY: BootstrapState = {
  viewer: null,
  settings: DEFAULT_SETTINGS,
  notes: [],
  folders: [],
  tasks: [],
  reminders: [],
  events: [],
  alarms: [],
  projects: [],
  ideas: [],
  lists: [],
  worldClocks: [],
  notifications: [],
  timers: [],
  quickNote: null,
  holidays: [],
  weather: null,
  push: { configured: false, publicKey: null },
  serverNow: null,
};

const VIEWS = new Set<ViewId>([
  "command",
  "notepad",
  "notes",
  "tasks",
  "reminders",
  "calendar",
  "alarms",
  "timers",
  "projects",
  "ideas",
  "lists",
  "worldclock",
  "weather",
  "notifications",
  "assistant",
  "search",
  "briefing",
  "settings",
]);

export function newId(): string {
  return crypto.randomUUID();
}

function viewFromUrl(): ViewId {
  if (typeof window === "undefined") return "command";
  const v = new URLSearchParams(window.location.search).get("view");
  if (v && VIEWS.has(v as ViewId)) return v as ViewId;
  return "command";
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

type CitadelContextValue = BootstrapState & {
  loading: boolean;
  error: string | null;
  online: boolean;
  view: ViewId;
  setView: (v: ViewId) => void;
  refresh: () => Promise<void>;
  mutate: (table: MutateTable, data: Record<string, unknown>) => Promise<unknown>;
  remove: (table: MutateTable, id: string) => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  runAssistant: (text: string) => Promise<{ reply: string; created: unknown }>;
  enablePush: () => Promise<boolean>;
  exportData: () => Promise<void>;
  newId: typeof newId;
};

const CitadelContext = createContext<CitadelContextValue | null>(null);

function applyUpsert(
  prev: BootstrapState,
  table: MutateTable,
  row: Record<string, unknown>,
): BootstrapState {
  const replace = <T extends { id: string }>(arr: T[], item: T): T[] => {
    const i = arr.findIndex((x) => x.id === item.id);
    if (i < 0) return [item, ...arr];
    const next = arr.slice();
    next[i] = { ...arr[i], ...item };
    return next;
  };

  switch (table) {
    case "notes":
      return { ...prev, notes: replace(prev.notes, row as unknown as Note) };
    case "note_folders":
      return {
        ...prev,
        folders: replace(prev.folders, row as unknown as NoteFolder),
      };
    case "tasks":
      return { ...prev, tasks: replace(prev.tasks, row as unknown as Task) };
    case "reminders":
      return {
        ...prev,
        reminders: replace(prev.reminders, row as unknown as Reminder),
      };
    case "events":
      return {
        ...prev,
        events: replace(prev.events, row as unknown as CalEvent),
      };
    case "alarms":
      return { ...prev, alarms: replace(prev.alarms, row as unknown as Alarm) };
    case "projects":
      return {
        ...prev,
        projects: replace(prev.projects, row as unknown as Project),
      };
    case "ideas":
      return { ...prev, ideas: replace(prev.ideas, row as unknown as Idea) };
    case "lists": {
      const list = row as unknown as List;
      const existing = prev.lists.find((l) => l.id === list.id);
      const merged = {
        ...list,
        items: list.items ?? existing?.items ?? [],
      };
      return { ...prev, lists: replace(prev.lists, merged) };
    }
    case "list_items": {
      const item = row as unknown as ListItem;
      return {
        ...prev,
        lists: prev.lists.map((l) => {
          if (l.id !== item.list_id) return l;
          const items = l.items ?? [];
          const i = items.findIndex((x) => x.id === item.id);
          const nextItems =
            i < 0
              ? [...items, item].sort((a, b) => a.position - b.position)
              : items.map((x, idx) => (idx === i ? { ...x, ...item } : x));
          return { ...l, items: nextItems };
        }),
      };
    }
    case "world_clocks":
      return {
        ...prev,
        worldClocks: replace(prev.worldClocks, row as unknown as WorldClock).sort(
          (a, b) => a.position - b.position,
        ),
      };
    case "notifications":
      return {
        ...prev,
        notifications: replace(
          prev.notifications,
          row as unknown as AppNotification,
        ),
      };
    case "timers":
      return { ...prev, timers: replace(prev.timers, row as unknown as Timer) };
    case "quick_notes":
      return { ...prev, quickNote: row as unknown as QuickNote };
    default:
      return prev;
  }
}

function applyDelete(
  prev: BootstrapState,
  table: MutateTable,
  id: string,
): BootstrapState {
  const drop = <T extends { id: string }>(arr: T[]) =>
    arr.filter((x) => x.id !== id);
  switch (table) {
    case "notes":
      return { ...prev, notes: drop(prev.notes) };
    case "note_folders":
      return { ...prev, folders: drop(prev.folders) };
    case "tasks":
      return { ...prev, tasks: drop(prev.tasks) };
    case "reminders":
      return { ...prev, reminders: drop(prev.reminders) };
    case "events":
      return { ...prev, events: drop(prev.events) };
    case "alarms":
      return { ...prev, alarms: drop(prev.alarms) };
    case "projects":
      return { ...prev, projects: drop(prev.projects) };
    case "ideas":
      return { ...prev, ideas: drop(prev.ideas) };
    case "lists":
      return { ...prev, lists: drop(prev.lists) };
    case "list_items":
      return {
        ...prev,
        lists: prev.lists.map((l) => ({
          ...l,
          items: (l.items ?? []).filter((i) => i.id !== id),
        })),
      };
    case "world_clocks":
      return { ...prev, worldClocks: drop(prev.worldClocks) };
    case "notifications":
      return { ...prev, notifications: drop(prev.notifications) };
    case "timers":
      return { ...prev, timers: drop(prev.timers) };
    case "quick_notes":
      return {
        ...prev,
        quickNote: prev.quickNote?.id === id ? null : prev.quickNote,
      };
    default:
      return prev;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BootstrapState>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [view, setViewState] = useState<ViewId>("command");
  const dataRef = useRef(data);
  dataRef.current = data;

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrap", { cache: "no-store" });
      if (!res.ok) throw new Error(`bootstrap ${res.status}`);
      const json = (await res.json()) as BootstrapState;
      setData({
        ...EMPTY,
        ...json,
        settings: { ...DEFAULT_SETTINGS, ...(json.settings ?? {}) },
      });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setViewState(viewFromUrl());
    void refresh();
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onPop = () => setViewState(viewFromUrl());
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("popstate", onPop);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refresh]);

  const setView = useCallback((v: ViewId) => {
    setViewState(v);
    const url = new URL(window.location.href);
    if (v === "command") url.searchParams.delete("view");
    else url.searchParams.set("view", v);
    window.history.pushState({}, "", url.toString());
  }, []);

  const mutate = useCallback(
    async (table: MutateTable, dataIn: Record<string, unknown>) => {
      const id = String(dataIn.id ?? newId());
      const now = new Date().toISOString();
      const payload: Record<string, unknown> = {
        ...dataIn,
        id,
        updated_at: dataIn.updated_at ?? now,
        created_at: dataIn.created_at ?? now,
      };

      setData((prev) => applyUpsert(prev, table, payload));

      try {
        const res = await fetch("/api/mutate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table, action: "upsert", id, data: payload }),
        });
        if (!res.ok) throw new Error(`mutate ${res.status}`);
        const json = (await res.json()) as { row?: Record<string, unknown> };
        if (json.row) {
          setData((prev) => applyUpsert(prev, table, json.row!));
          return json.row;
        }
        return payload;
      } catch (e) {
        setError(e instanceof Error ? e.message : "mutate failed");
        void refresh();
        throw e;
      }
    },
    [refresh],
  );

  const remove = useCallback(
    async (table: MutateTable, id: string) => {
      setData((prev) => applyDelete(prev, table, id));
      try {
        const res = await fetch("/api/mutate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table, action: "delete", id }),
        });
        if (!res.ok) throw new Error(`delete ${res.status}`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "delete failed");
        void refresh();
        throw e;
      }
    },
    [refresh],
  );

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    const next = { ...dataRef.current.settings, ...partial };
    setData((prev) => ({ ...prev, settings: next }));
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    if (!res.ok) throw new Error(`settings ${res.status}`);
    const json = (await res.json()) as { settings: UserSettings };
    setData((prev) => ({
      ...prev,
      settings: { ...DEFAULT_SETTINGS, ...json.settings },
    }));
  }, []);

  const runAssistant = useCallback(
    async (text: string) => {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(`assistant ${res.status}`);
      const json = (await res.json()) as {
        reply: string;
        created?: { entity?: string; row?: Record<string, unknown> } | null;
      };
      if (json.created?.entity && json.created.row) {
        const table = json.created.entity as MutateTable;
        setData((prev) => applyUpsert(prev, table, json.created!.row!));
      }
      return { reply: json.reply, created: json.created ?? null };
    },
    [],
  );

  const enablePush = useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      return false;
    }
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return false;
    const reg = await navigator.serviceWorker.ready;
    let key = dataRef.current.push.publicKey;
    if (!key) {
      const vapid = await fetch("/api/push/vapid").then((r) => r.json());
      key = vapid.publicKey as string | null;
    }
    if (!key) return false;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key) as BufferSource,
    });
    const json = sub.toJSON();
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint: json.endpoint,
        keys: json.keys,
      }),
    });
    return res.ok;
  }, []);

  const exportData = useCallback(async () => {
    const res = await fetch("/api/export");
    if (!res.ok) throw new Error("export failed");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `citadel-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const value = useMemo<CitadelContextValue>(
    () => ({
      ...data,
      loading,
      error,
      online,
      view,
      setView,
      refresh,
      mutate,
      remove,
      updateSettings,
      runAssistant,
      enablePush,
      exportData,
      newId,
    }),
    [
      data,
      loading,
      error,
      online,
      view,
      setView,
      refresh,
      mutate,
      remove,
      updateSettings,
      runAssistant,
      enablePush,
      exportData,
    ],
  );

  return (
    <CitadelContext.Provider value={value}>{children}</CitadelContext.Provider>
  );
}

export function useCitadel(): CitadelContextValue {
  const ctx = useContext(CitadelContext);
  if (!ctx) throw new Error("useCitadel must be used within StoreProvider");
  return ctx;
}
