"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import { dayOfYear, getIsoWeek, yearProgress } from "@/lib/holidays";
import type { DashboardModuleId } from "@/lib/types";
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Panel,
  PanelTitle,
  ProgressBar,
} from "@/components/ui/primitives";

const ALL_MODULES: DashboardModuleId[] = [
  "clock",
  "calendar_stats",
  "progress",
  "weather",
  "appointments",
  "reminders",
  "tasks",
  "alarm",
  "world_clocks",
  "quick_capture",
  "briefing",
];

const LABELS: Record<DashboardModuleId, { nl: string; en: string }> = {
  clock: { nl: "Klok", en: "Clock" },
  calendar_stats: { nl: "Kalenderstats", en: "Calendar stats" },
  progress: { nl: "Jaarvoortgang", en: "Annual progress" },
  weather: { nl: "Weer", en: "Weather" },
  appointments: { nl: "Afspraken", en: "Appointments" },
  reminders: { nl: "Herinneringen", en: "Reminders" },
  tasks: { nl: "Taken", en: "Tasks" },
  alarm: { nl: "Alarm", en: "Alarm" },
  world_clocks: { nl: "Wereldklokken", en: "World clocks" },
  quick_capture: { nl: "Snelle vastlegging", en: "Quick capture" },
  briefing: { nl: "Briefing", en: "Briefing" },
};

function formatTime(d: Date, tz: string, h24: boolean) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: !h24,
    timeZone: tz,
  }).format(d);
}

export function CommandCenter() {
  const {
    settings,
    updateSettings,
    events,
    holidays,
    reminders,
    tasks,
    alarms,
    worldClocks,
    weather,
    mutate,
    newId,
    setView,
  } = useCitadel();
  const lang = settings.language;
  const tz = settings.timezone || "Europe/Amsterdam";
  const [now, setNow] = useState(() => new Date());
  const [customize, setCustomize] = useState(false);
  const [capture, setCapture] = useState("");

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const ordered = settings.dashboardModules.length
    ? settings.dashboardModules
    : ALL_MODULES;

  const dateFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === "nl" ? "nl-NL" : "en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: tz,
      }),
    [lang, tz],
  );

  const upcomingEvents = useMemo(() => {
    const start = now.getTime();
    const end = start + 7 * 86400000;
    const evs = events
      .filter((e) => {
        const t0 = new Date(e.starts_at).getTime();
        return t0 >= start && t0 <= end;
      })
      .map((e) => ({
        id: e.id,
        title: e.title,
        at: e.starts_at,
        kind: e.kind,
      }));
    const hols = holidays
      .filter((h) => {
        const t0 = new Date(h.date + "T12:00:00").getTime();
        return t0 >= start && t0 <= end;
      })
      .map((h) => ({
        id: h.date,
        title: lang === "nl" ? h.nameNl : h.nameEn,
        at: h.date + "T00:00:00",
        kind: "holiday" as const,
      }));
    return [...evs, ...hols]
      .sort((a, b) => +new Date(a.at) - +new Date(b.at))
      .slice(0, 5);
  }, [events, holidays, now, lang]);

  const openReminders = reminders
    .filter((r) => !r.completed)
    .sort((a, b) => +new Date(a.due_at) - +new Date(b.due_at))
    .slice(0, 5);
  const openTasks = tasks
    .filter((t) => !t.completed && !t.parent_id)
    .slice(0, 5);

  const nextAlarm = useMemo(() => {
    const enabled = alarms.filter((a) => a.enabled);
    if (!enabled.length) return null;
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      weekday: "short",
    }).formatToParts(now);
    const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
    const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
    const nowMins = Number(hh) * 60 + Number(mm);
    const dow = now.getDay();
    let best: { label: string; time: string; mins: number } | null = null;
    for (let offset = 0; offset < 8; offset++) {
      const day = (dow + offset) % 7;
      for (const a of enabled) {
        if (a.days.length && !a.days.includes(day)) continue;
        const [ah, am] = a.time_local.split(":").map(Number);
        const mins = ah * 60 + am + offset * 1440;
        if (offset === 0 && mins <= nowMins) continue;
        const score = mins - nowMins;
        if (!best || score < best.mins) {
          best = { label: a.label || a.time_local, time: a.time_local, mins: score };
        }
      }
    }
    return best;
  }, [alarms, now, tz]);

  async function submitCapture() {
    const text = capture.trim();
    if (!text) return;
    await mutate("notes", {
      id: newId(),
      title: text.slice(0, 48),
      body: text,
      folder: null,
      tags: ["quick"],
      checklist: [],
      pinned: false,
      archived: false,
      attachments: [],
    });
    setCapture("");
  }

  function toggleModule(id: DashboardModuleId) {
    const cur = ordered.slice();
    const idx = cur.indexOf(id);
    let next: DashboardModuleId[];
    if (idx >= 0) next = cur.filter((x) => x !== id);
    else next = [...cur, id];
    void updateSettings({ dashboardModules: next });
  }

  function moveModule(id: DashboardModuleId, dir: -1 | 1) {
    const cur = ordered.slice();
    const idx = cur.indexOf(id);
    if (idx < 0) return;
    const j = idx + dir;
    if (j < 0 || j >= cur.length) return;
    [cur[idx], cur[j]] = [cur[j], cur[idx]];
    void updateSettings({ dashboardModules: cur });
  }

  const modules: Record<DashboardModuleId, ReactNode> = {
    clock: (
      <Panel key="clock" className="bg-gradient-to-br from-slate-950 to-cyan-950/30">
        <div className="font-mono text-4xl font-semibold tracking-tight text-cyan-100 sm:text-5xl">
          {formatTime(now, tz, settings.timeFormat24)}
        </div>
        <div className="mt-2 capitalize text-slate-300">{dateFmt.format(now)}</div>
      </Panel>
    ),
    calendar_stats: (
      <Panel key="calendar_stats">
        <PanelTitle>{t(lang, "isoWeek")} / {t(lang, "dayOfYear")}</PanelTitle>
        <div className="flex gap-6 font-mono text-2xl text-cyan-200">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">
              {t(lang, "isoWeek")}
            </div>
            {getIsoWeek(now)}
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-slate-500">
              {t(lang, "dayOfYear")}
            </div>
            {dayOfYear(now)}
          </div>
        </div>
      </Panel>
    ),
    progress: (
      <Panel key="progress">
        <PanelTitle>{t(lang, "annualProgress")}</PanelTitle>
        <div className="mb-2 font-mono text-xl text-cyan-200">
          {yearProgress(now).toFixed(1)}%
        </div>
        <ProgressBar value={yearProgress(now)} />
      </Panel>
    ),
    weather: (
      <Panel key="weather">
        <PanelTitle>{t(lang, "weather")}</PanelTitle>
        {weather ? (
          <button
            type="button"
            className="w-full text-left"
            onClick={() => setView("weather")}
          >
            <div className="text-3xl font-mono text-cyan-100">
              {Math.round(weather.current.temp)}°
            </div>
            <div className="text-sm text-slate-300">
              {weather.label} · {weather.current.description}
            </div>
          </button>
        ) : (
          <EmptyState>—</EmptyState>
        )}
      </Panel>
    ),
    appointments: (
      <Panel key="appointments">
        <PanelTitle>{t(lang, "upcoming")}</PanelTitle>
        {upcomingEvents.length === 0 ? (
          <EmptyState>{t(lang, "noAppointments")}</EmptyState>
        ) : (
          <ul className="space-y-2">
            {upcomingEvents.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate text-slate-200">{e.title}</span>
                <Badge tone={e.kind === "holiday" ? "amber" : "cyan"}>
                  {new Date(e.at).toLocaleDateString(lang === "nl" ? "nl-NL" : "en-GB", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    ),
    reminders: (
      <Panel key="reminders">
        <PanelTitle>{t(lang, "reminders")}</PanelTitle>
        {openReminders.length === 0 ? (
          <EmptyState>{t(lang, "noReminders")}</EmptyState>
        ) : (
          <ul className="space-y-2">
            {openReminders.map((r) => (
              <li key={r.id} className="text-sm text-slate-200">
                {r.title}
                <span className="ml-2 text-xs text-slate-500">
                  {new Date(r.due_at).toLocaleString(lang === "nl" ? "nl-NL" : "en-GB", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: !settings.timeFormat24,
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    ),
    tasks: (
      <Panel key="tasks">
        <PanelTitle>{t(lang, "tasks")}</PanelTitle>
        {openTasks.length === 0 ? (
          <EmptyState>{t(lang, "noTasks")}</EmptyState>
        ) : (
          <ul className="space-y-2">
            {openTasks.map((task) => (
              <li key={task.id} className="flex items-center gap-2 text-sm">
                <Badge
                  tone={
                    task.priority === "critical" || task.priority === "high"
                      ? "rose"
                      : task.priority === "medium"
                        ? "amber"
                        : "slate"
                  }
                >
                  {task.priority}
                </Badge>
                <span className="truncate">{task.title}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    ),
    alarm: (
      <Panel key="alarm">
        <PanelTitle>{t(lang, "nextAlarm")}</PanelTitle>
        {nextAlarm ? (
          <div className="font-mono text-2xl text-cyan-100">
            {nextAlarm.time}
            <span className="ml-3 text-sm text-slate-400">{nextAlarm.label}</span>
          </div>
        ) : (
          <EmptyState>—</EmptyState>
        )}
      </Panel>
    ),
    world_clocks: (
      <Panel key="world_clocks">
        <PanelTitle>{t(lang, "worldclock")}</PanelTitle>
        {worldClocks.length === 0 ? (
          <EmptyState>{t(lang, "empty")}</EmptyState>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {worldClocks.slice(0, 6).map((c) => (
              <div key={c.id}>
                <div className="text-xs text-slate-500">{c.city}</div>
                <div className="font-mono text-lg text-cyan-100">
                  {formatTime(now, c.timezone, settings.timeFormat24).slice(0, 5)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    ),
    quick_capture: (
      <Panel key="quick_capture">
        <PanelTitle>{t(lang, "quickCapture")}</PanelTitle>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submitCapture();
          }}
        >
          <Input
            value={capture}
            onChange={(e) => setCapture(e.target.value)}
            placeholder={lang === "nl" ? "Typ en enter…" : "Type and enter…"}
          />
          <Button type="submit">{t(lang, "add")}</Button>
        </form>
      </Panel>
    ),
    briefing: (
      <Panel key="briefing">
        <PanelTitle>{t(lang, "briefing")}</PanelTitle>
        <p className="mb-3 text-sm text-slate-300">
          {lang === "nl"
            ? `${openTasks.length} taken · ${openReminders.length} herinneringen · ${upcomingEvents.length} afspraken deze week`
            : `${openTasks.length} tasks · ${openReminders.length} reminders · ${upcomingEvents.length} appointments this week`}
        </p>
        <Button variant="ghost" size="sm" onClick={() => setView("briefing")}>
          {t(lang, "briefing")} →
        </Button>
      </Panel>
    ),
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-500/70">
          {t(lang, "command")}
        </p>
        <Button
          variant={customize ? "primary" : "ghost"}
          size="sm"
          onClick={() => setCustomize((v) => !v)}
        >
          {lang === "nl" ? "Aanpassen" : "Customize"}
        </Button>
      </div>

      {customize && (
        <Panel>
          <PanelTitle>{lang === "nl" ? "Modules" : "Modules"}</PanelTitle>
          <ul className="space-y-2">
            {ALL_MODULES.map((id) => {
              const on = ordered.includes(id);
              return (
                <li
                  key={id}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggleModule(id)}
                    />
                    {LABELS[id][lang]}
                  </label>
                  {on && (
                    <span className="flex gap-1">
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => moveModule(id, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        variant="subtle"
                        size="sm"
                        onClick={() => moveModule(id, 1)}
                      >
                        ↓
                      </Button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {ordered.map((id) => (
          <div
            key={id}
            className={
              id === "clock" || id === "quick_capture" || id === "briefing"
                ? "sm:col-span-2"
                : undefined
            }
          >
            {modules[id]}
          </div>
        ))}
      </div>
    </div>
  );
}
