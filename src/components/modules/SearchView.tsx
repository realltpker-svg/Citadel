"use client";

import { useMemo, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { ViewId } from "@/lib/types";
import {
  Badge,
  EmptyState,
  Input,
  Panel,
} from "@/components/ui/primitives";

type Hit = {
  id: string;
  kind: string;
  title: string;
  snippet: string;
  view: ViewId;
};

export function SearchView() {
  const {
    notes,
    tasks,
    projects,
    ideas,
    lists,
    reminders,
    events,
    settings,
    setView,
  } = useCitadel();
  const lang = settings.language;
  const [q, setQ] = useState("");

  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [] as Hit[];
    const out: Hit[] = [];
    for (const n of notes) {
      if (
        n.title.toLowerCase().includes(s) ||
        n.body.toLowerCase().includes(s) ||
        n.tags.some((t) => t.toLowerCase().includes(s))
      ) {
        out.push({
          id: n.id,
          kind: "note",
          title: n.title || (lang === "nl" ? "Notitie" : "Note"),
          snippet: n.body.slice(0, 100),
          view: "notes",
        });
      }
    }
    for (const task of tasks) {
      if (
        task.title.toLowerCase().includes(s) ||
        task.notes.toLowerCase().includes(s)
      ) {
        out.push({
          id: task.id,
          kind: "task",
          title: task.title,
          snippet: task.notes.slice(0, 100),
          view: "tasks",
        });
      }
    }
    for (const p of projects) {
      if (
        p.name.toLowerCase().includes(s) ||
        p.description.toLowerCase().includes(s)
      ) {
        out.push({
          id: p.id,
          kind: "project",
          title: p.name,
          snippet: p.description.slice(0, 100),
          view: "projects",
        });
      }
    }
    for (const i of ideas) {
      if (
        i.title.toLowerCase().includes(s) ||
        i.body.toLowerCase().includes(s)
      ) {
        out.push({
          id: i.id,
          kind: "idea",
          title: i.title,
          snippet: i.body.slice(0, 100),
          view: "ideas",
        });
      }
    }
    for (const l of lists) {
      const itemHit = (l.items ?? []).some((it) =>
        it.text.toLowerCase().includes(s),
      );
      if (l.name.toLowerCase().includes(s) || itemHit) {
        out.push({
          id: l.id,
          kind: "list",
          title: l.name,
          snippet: l.kind,
          view: "lists",
        });
      }
    }
    for (const r of reminders) {
      if (
        r.title.toLowerCase().includes(s) ||
        r.body.toLowerCase().includes(s)
      ) {
        out.push({
          id: r.id,
          kind: "reminder",
          title: r.title,
          snippet: r.body.slice(0, 100),
          view: "reminders",
        });
      }
    }
    for (const e of events) {
      if (
        e.title.toLowerCase().includes(s) ||
        e.description.toLowerCase().includes(s) ||
        e.location.toLowerCase().includes(s)
      ) {
        out.push({
          id: e.id,
          kind: "event",
          title: e.title,
          snippet: e.description.slice(0, 100) || e.location,
          view: "calendar",
        });
      }
    }
    return out.slice(0, 80);
  }, [q, notes, tasks, projects, ideas, lists, reminders, events, lang]);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t(lang, "searchPlaceholder")}
        autoFocus
        className="text-base"
      />

      {!q.trim() ? (
        <EmptyState>
          {lang === "nl"
            ? "Zoek in notities, taken, projecten, ideeën, lijsten, herinneringen en agenda."
            : "Search notes, tasks, projects, ideas, lists, reminders and events."}
        </EmptyState>
      ) : hits.length === 0 ? (
        <EmptyState>{t(lang, "empty")}</EmptyState>
      ) : (
        <div className="space-y-2">
          {hits.map((h) => (
            <button
              key={`${h.kind}-${h.id}`}
              type="button"
              onClick={() => setView(h.view)}
              className="w-full text-left"
            >
              <Panel className="hover:border-cyan-400/30">
                <div className="flex items-center gap-2">
                  <Badge>{h.kind}</Badge>
                  <span className="font-medium">{h.title}</span>
                </div>
                {h.snippet && (
                  <p className="mt-1 truncate text-sm text-slate-500">
                    {h.snippet}
                  </p>
                )}
              </Panel>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
