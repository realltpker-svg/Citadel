"use client";

import { useMemo, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import { getIsoWeek } from "@/lib/holidays";
import { formatDate, isoDateInTz } from "@/lib/format";
import type { CalEvent } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Panel,
  Select,
  Textarea,
} from "@/components/ui/primitives";

type Mode = "day" | "week" | "month" | "year";

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function isoDate(d: Date) {
  return isoDateInTz(d);
}

export function CalendarView() {
  const { events, holidays, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [mode, setMode] = useState<Mode>("month");
  const [cursor, setCursor] = useState(() => startOfDay(new Date()));
  const [selectedDate, setSelectedDate] = useState(isoDate(new Date()));
  const [editing, setEditing] = useState<CalEvent | null>(null);
  const [draft, setDraft] = useState({
    title: "",
    description: "",
    location: "",
    starts_at: "",
    ends_at: "",
    all_day: false,
    kind: "event" as CalEvent["kind"],
  });

  const locale = lang === "nl" ? "nl-NL" : "en-GB";

  const rangeEvents = useMemo(() => {
    return events.filter((e) => {
      const d = isoDate(new Date(e.starts_at));
      return d === selectedDate;
    });
  }, [events, selectedDate]);

  const dayHolidays = holidays.filter((h) => h.date === selectedDate);

  const countdown = useMemo(() => {
    const target = startOfDay(new Date(selectedDate + "T00:00:00"));
    const today = startOfDay(new Date());
    return Math.round((target.getTime() - today.getTime()) / 86400000);
  }, [selectedDate]);

  function openNew(date = selectedDate) {
    const start = new Date(date + "T09:00:00");
    const end = new Date(date + "T10:00:00");
    setEditing(null);
    setDraft({
      title: "",
      description: "",
      location: "",
      starts_at: start.toISOString().slice(0, 16),
      ends_at: end.toISOString().slice(0, 16),
      all_day: false,
      kind: "event",
    });
  }

  async function saveEvent() {
    if (!draft.title.trim()) return;
    const id = editing?.id ?? newId();
    await mutate("events", {
      id,
      title: draft.title.trim(),
      description: draft.description,
      location: draft.location,
      starts_at: new Date(draft.starts_at).toISOString(),
      ends_at: new Date(draft.ends_at).toISOString(),
      all_day: draft.all_day,
      recurrence: editing?.recurrence ?? null,
      kind: draft.kind,
      color: editing?.color ?? "#38bdf8",
    });
    setDraft((d) => ({ ...d, title: "" }));
    setEditing(null);
  }

  function monthGrid() {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startPad = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < startPad; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);

    const weeks: (Date | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
  }

  function weekDays() {
    const dow = (cursor.getDay() + 6) % 7;
    const monday = addDays(cursor, -dow);
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }

  function eventsOn(date: string) {
    return events.filter((e) => isoDate(new Date(e.starts_at)) === date).length;
  }

  function holOn(date: string) {
    return holidays.find((h) => h.date === date);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["day", "week", "month", "year"] as Mode[]).map((m) => (
          <Button
            key={m}
            size="sm"
            variant={mode === m ? "primary" : "ghost"}
            onClick={() => setMode(m)}
          >
            {t(lang, m === "day" ? "today" : m)}
          </Button>
        ))}
        <div className="ml-auto flex gap-1">
          <Button
            size="sm"
            variant="subtle"
            onClick={() => {
              const n =
                mode === "year"
                  ? new Date(cursor.getFullYear() - 1, cursor.getMonth(), 1)
                  : mode === "month"
                    ? new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)
                    : mode === "week"
                      ? addDays(cursor, -7)
                      : addDays(cursor, -1);
              setCursor(n);
            }}
          >
            ‹
          </Button>
          <Button
            size="sm"
            variant="subtle"
            onClick={() => {
              const n = startOfDay(new Date());
              setCursor(n);
              setSelectedDate(isoDate(n));
            }}
          >
            {t(lang, "today")}
          </Button>
          <Button
            size="sm"
            variant="subtle"
            onClick={() => {
              const n =
                mode === "year"
                  ? new Date(cursor.getFullYear() + 1, cursor.getMonth(), 1)
                  : mode === "month"
                    ? new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
                    : mode === "week"
                      ? addDays(cursor, 7)
                      : addDays(cursor, 1);
              setCursor(n);
            }}
          >
            ›
          </Button>
        </div>
      </div>

      <Panel>
        {mode === "month" && (
          <div>
            <div className="mb-3 font-mono text-lg text-cyan-200">
              {cursor.toLocaleDateString(locale, { month: "long", year: "numeric" })}
            </div>
            <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider text-slate-500">
              {(lang === "nl"
                ? ["ma", "di", "wo", "do", "vr", "za", "zo"]
                : ["mo", "tu", "we", "th", "fr", "sa", "su"]
              ).map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            {monthGrid().map((week, wi) => (
              <div key={wi} className="mb-1 grid grid-cols-7 gap-1">
                {week.map((d, di) => {
                  if (!d)
                    return <div key={di} className="aspect-square rounded-lg bg-slate-950/40" />;
                  const date = isoDate(d);
                  const selected = date === selectedDate;
                  const count = eventsOn(date);
                  const hol = holOn(date);
                  return (
                    <button
                      key={di}
                      type="button"
                      onClick={() => {
                        setSelectedDate(date);
                        setCursor(d);
                      }}
                      className={`relative aspect-square rounded-lg border p-1 text-left text-sm transition ${
                        selected
                          ? "border-cyan-400/50 bg-cyan-500/15"
                          : "border-transparent bg-slate-900/50 hover:border-cyan-500/20"
                      }`}
                    >
                      <div className="flex justify-between text-xs">
                        <span>{d.getDate()}</span>
                        {di === 0 && (
                          <span className="text-[9px] text-slate-500">
                            W{getIsoWeek(d)}
                          </span>
                        )}
                      </div>
                      {hol && (
                        <div className="mt-0.5 truncate text-[9px] text-amber-300">
                          {lang === "nl" ? hol.nameNl : hol.nameEn}
                        </div>
                      )}
                      {count > 0 && (
                        <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        {mode === "week" && (
          <div className="grid gap-2 sm:grid-cols-7">
            {weekDays().map((d) => {
              const date = isoDate(d);
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  className={`rounded-lg border p-2 text-left ${
                    date === selectedDate
                      ? "border-cyan-400/50 bg-cyan-500/15"
                      : "border-cyan-500/10"
                  }`}
                >
                  <div className="text-[10px] uppercase text-slate-500">
                    {d.toLocaleDateString(locale, { weekday: "short" })} · W
                    {getIsoWeek(d)}
                  </div>
                  <div className="font-mono text-lg">{d.getDate()}</div>
                  <div className="text-xs text-cyan-400">{eventsOn(date)}</div>
                </button>
              );
            })}
          </div>
        )}

        {mode === "day" && (
          <div>
            <div className="font-mono text-xl text-cyan-100">
              {cursor.toLocaleDateString(locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              <span className="ml-3 text-sm text-slate-500">
                {t(lang, "isoWeek")} {getIsoWeek(cursor)}
              </span>
            </div>
          </div>
        )}

        {mode === "year" && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {Array.from({ length: 12 }, (_, m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setCursor(new Date(cursor.getFullYear(), m, 1));
                  setMode("month");
                }}
                className="rounded-lg border border-cyan-500/10 p-3 text-left hover:bg-cyan-500/10"
              >
                {new Date(cursor.getFullYear(), m, 1).toLocaleDateString(locale, {
                  month: "short",
                })}
              </button>
            ))}
          </div>
        )}
      </Panel>

      <Panel>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-display text-sm tracking-wide text-citadel-ice">
              {formatDate(selectedDate + "T12:00:00", {
                lang,
                style: "long",
              })}
            </div>
            <div className="text-xs text-citadel-mist">
              {countdown === 0
                ? t(lang, "today")
                : countdown > 0
                  ? lang === "nl"
                    ? `${countdown} dagen tot deze datum`
                    : `${countdown} days until this date`
                  : lang === "nl"
                    ? `${Math.abs(countdown)} dagen geleden`
                    : `${Math.abs(countdown)} days ago`}
            </div>
          </div>
          <Button size="sm" onClick={() => openNew()}>
            {t(lang, "add")}
          </Button>
        </div>

        {dayHolidays.map((h) => (
          <div key={h.date} className="mb-2 flex items-center gap-2 text-sm">
            <Badge tone="amber">holiday</Badge>
            {lang === "nl" ? h.nameNl : h.nameEn}
          </div>
        ))}

        {rangeEvents.length === 0 && dayHolidays.length === 0 ? (
          <EmptyState>{t(lang, "noAppointments")}</EmptyState>
        ) : (
          rangeEvents.map((e) => (
            <div
              key={e.id}
              className="mb-2 flex items-start justify-between gap-2 rounded-lg border border-cyan-500/10 p-2"
            >
              <button
                type="button"
                className="text-left"
                onClick={() => {
                  setEditing(e);
                  setDraft({
                    title: e.title,
                    description: e.description,
                    location: e.location,
                    starts_at: new Date(e.starts_at).toISOString().slice(0, 16),
                    ends_at: new Date(e.ends_at).toISOString().slice(0, 16),
                    all_day: e.all_day,
                    kind: e.kind,
                  });
                }}
              >
                <div className="font-medium">{e.title}</div>
                <div className="text-xs text-slate-500">
                  {e.kind} ·{" "}
                  {e.all_day
                    ? "all day"
                    : new Date(e.starts_at).toLocaleTimeString(locale, {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: !settings.timeFormat24,
                      })}
                </div>
              </button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => void remove("events", e.id)}
              >
                {t(lang, "delete")}
              </Button>
            </div>
          ))
        )}

        {(draft.title !== "" || editing) && (
          <div className="mt-4 space-y-2 border-t border-cyan-500/10 pt-4">
            <Input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder={lang === "nl" ? "Titel" : "Title"}
              autoFocus
            />
            <Textarea
              value={draft.description}
              onChange={(e) =>
                setDraft({ ...draft, description: e.target.value })
              }
              rows={2}
              placeholder="Description"
            />
            <Input
              value={draft.location}
              onChange={(e) => setDraft({ ...draft, location: e.target.value })}
              placeholder="Location"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                type="datetime-local"
                value={draft.starts_at}
                onChange={(e) =>
                  setDraft({ ...draft, starts_at: e.target.value })
                }
              />
              <Input
                type="datetime-local"
                value={draft.ends_at}
                onChange={(e) => setDraft({ ...draft, ends_at: e.target.value })}
              />
            </div>
            <Select
              value={draft.kind}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  kind: e.target.value as CalEvent["kind"],
                })
              }
            >
              <option value="event">event</option>
              <option value="birthday">birthday</option>
              <option value="holiday">holiday</option>
            </Select>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.all_day}
                onChange={(e) =>
                  setDraft({ ...draft, all_day: e.target.checked })
                }
              />
              All day
            </label>
            <div className="flex gap-2">
              <Button onClick={() => void saveEvent()}>{t(lang, "save")}</Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setEditing(null);
                  setDraft((d) => ({ ...d, title: "" }));
                }}
              >
                {t(lang, "cancel")}
              </Button>
            </div>
          </div>
        )}

        {!editing && draft.title === "" && (
          <Button
            className="mt-3"
            variant="ghost"
            size="sm"
            onClick={() => openNew()}
          >
            {t(lang, "create")}
          </Button>
        )}
      </Panel>
    </div>
  );
}
