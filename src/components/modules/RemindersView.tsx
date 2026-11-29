"use client";

import { useMemo, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Reminder } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Panel,
  Select,
  Toggle,
} from "@/components/ui/primitives";

function snoozeIso(mins: number) {
  return new Date(Date.now() + mins * 60_000).toISOString();
}

export function RemindersView() {
  const { reminders, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(() => {
    const d = new Date(Date.now() + 3600_000);
    d.setMinutes(0, 0, 0);
    return d.toISOString().slice(0, 16);
  });

  const open = useMemo(
    () =>
      reminders
        .filter((r) => !r.completed)
        .sort((a, b) => +new Date(a.due_at) - +new Date(b.due_at)),
    [reminders],
  );
  const done = reminders.filter((r) => r.completed).slice(0, 20);

  async function add() {
    if (!title.trim()) return;
    await mutate("reminders", {
      id: newId(),
      title: title.trim(),
      body: "",
      due_at: new Date(due).toISOString(),
      recurrence: null,
      snooze_until: null,
      completed: false,
      completed_at: null,
      nag: false,
      task_id: null,
      event_id: null,
      last_notified_at: null,
    });
    setTitle("");
  }

  async function save(r: Reminder, partial: Partial<Reminder>) {
    await mutate("reminders", {
      ...r,
      ...partial,
      updated_at: new Date().toISOString(),
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Panel>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={lang === "nl" ? "Herinnering…" : "Reminder…"}
            className="flex-1"
          />
          <Input
            type="datetime-local"
            value={due}
            onChange={(e) => setDue(e.target.value)}
            className="sm:w-48"
          />
          <Button type="submit">{t(lang, "add")}</Button>
        </form>
      </Panel>

      <Panel>
        <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan-400/80">
          {t(lang, "upcoming")}
        </div>
        {open.length === 0 ? (
          <EmptyState>{t(lang, "noReminders")}</EmptyState>
        ) : (
          <ul className="space-y-3">
            {open.map((r) => {
              const effective = r.snooze_until ?? r.due_at;
              const overdue = +new Date(effective) < Date.now();
              return (
                <li
                  key={r.id}
                  className="rounded-lg border border-cyan-500/10 bg-slate-900/40 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-100">{r.title}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge tone={overdue ? "rose" : "cyan"}>
                          {new Date(effective).toLocaleString(
                            lang === "nl" ? "nl-NL" : "en-GB",
                            {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: !settings.timeFormat24,
                            },
                          )}
                        </Badge>
                        {r.nag && <Badge tone="amber">nag</Badge>}
                        {r.recurrence && (
                          <Badge tone="slate">{r.recurrence.kind}</Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void save(r, {
                          completed: true,
                          completed_at: new Date().toISOString(),
                        })
                      }
                    >
                      {t(lang, "complete")}
                    </Button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500">{t(lang, "snooze")}</span>
                    <Button
                      size="sm"
                      variant="subtle"
                      onClick={() => void save(r, { snooze_until: snoozeIso(10) })}
                    >
                      +10m
                    </Button>
                    <Button
                      size="sm"
                      variant="subtle"
                      onClick={() => void save(r, { snooze_until: snoozeIso(60) })}
                    >
                      +1h
                    </Button>
                    <Button
                      size="sm"
                      variant="subtle"
                      onClick={() =>
                        void save(r, { snooze_until: snoozeIso(1440) })
                      }
                    >
                      +1d
                    </Button>
                    <Toggle
                      checked={r.nag}
                      onChange={(v) => void save(r, { nag: v })}
                      label="Nag"
                    />
                    <Select
                      className="w-auto"
                      value={r.recurrence?.kind ?? ""}
                      onChange={(e) => {
                        const kind = e.target.value;
                        void save(r, {
                          recurrence: kind
                            ? ({ kind } as Reminder["recurrence"])
                            : null,
                        });
                      }}
                    >
                      <option value="">one-time</option>
                      <option value="daily">daily</option>
                      <option value="weekly">weekly</option>
                      <option value="monthly">monthly</option>
                    </Select>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => void remove("reminders", r.id)}
                    >
                      {t(lang, "delete")}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      {done.length > 0 && (
        <Panel>
          <div className="mb-2 text-xs uppercase tracking-wider text-slate-500">
            {t(lang, "complete")}
          </div>
          {done.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between py-1 text-sm text-slate-500 line-through"
            >
              {r.title}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  void save(r, { completed: false, completed_at: null })
                }
              >
                ↺
              </Button>
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}
