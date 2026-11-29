"use client";

import { useMemo } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import { dayOfYear, getIsoWeek, yearProgress } from "@/lib/holidays";
import { isoDateInTz } from "@/lib/format";
import {
  Button,
  Panel,
  PanelTitle,
  Toggle,
} from "@/components/ui/primitives";

export function BriefingView() {
  const {
    settings,
    updateSettings,
    tasks,
    reminders,
    events,
    holidays,
    weather,
    alarms,
  } = useCitadel();
  const lang = settings.language;
  const now = useMemo(() => new Date(), []);
  const hour = now.getHours();
  const isMorning = hour < 14;

  const openTasks = tasks.filter((x) => !x.completed && !x.parent_id);
  const overdue = openTasks.filter(
    (x) => x.due_at && +new Date(x.due_at) < Date.now(),
  );
  const openReminders = reminders
    .filter((r) => !r.completed)
    .sort((a, b) => +new Date(a.due_at) - +new Date(b.due_at))
    .slice(0, 5);
  const todayIso = isoDateInTz(now, settings.timezone || "Europe/Amsterdam");
  const todayEvents = events.filter(
    (e) => isoDateInTz(e.starts_at, settings.timezone || "Europe/Amsterdam") === todayIso,
  );
  const todayHolidays = holidays.filter((h) => h.date === todayIso);
  const nextAlarm = alarms.find((a) => a.enabled);

  const text = useMemo(() => {
    const lines: string[] = [];
    if (lang === "nl") {
      lines.push(
        isMorning
          ? `Goedemorgen. Week ${getIsoWeek(now)}, dag ${dayOfYear(now)} van het jaar (${yearProgress(now).toFixed(0)}%).`
          : `Goedenavond. Week ${getIsoWeek(now)}, dag ${dayOfYear(now)} van het jaar (${yearProgress(now).toFixed(0)}%).`,
      );
      if (weather) {
        lines.push(
          `Weer in ${weather.label}: ${Math.round(weather.current.temp)}°, ${weather.current.description}.`,
        );
      }
      lines.push(
        overdue.length
          ? `${overdue.length} achterstallige taken.`
          : "Geen achterstallige taken.",
      );
      lines.push(`${openTasks.length} openstaande taken.`);
      if (todayEvents.length || todayHolidays.length) {
        lines.push(
          `Vandaag: ${[
            ...todayHolidays.map((h) => h.nameNl),
            ...todayEvents.map((e) => e.title),
          ].join(", ")}.`,
        );
      } else {
        lines.push("Geen afspraken vandaag.");
      }
      if (openReminders[0]) {
        lines.push(`Volgende herinnering: ${openReminders[0].title}.`);
      }
      if (nextAlarm) {
        lines.push(`Volgend alarm: ${nextAlarm.time_local} ${nextAlarm.label}.`);
      }
    } else {
      lines.push(
        isMorning
          ? `Good morning. Week ${getIsoWeek(now)}, day ${dayOfYear(now)} of the year (${yearProgress(now).toFixed(0)}%).`
          : `Good evening. Week ${getIsoWeek(now)}, day ${dayOfYear(now)} of the year (${yearProgress(now).toFixed(0)}%).`,
      );
      if (weather) {
        lines.push(
          `Weather in ${weather.label}: ${Math.round(weather.current.temp)}°, ${weather.current.description}.`,
        );
      }
      lines.push(
        overdue.length
          ? `${overdue.length} overdue tasks.`
          : "No overdue tasks.",
      );
      lines.push(`${openTasks.length} open tasks.`);
      if (todayEvents.length || todayHolidays.length) {
        lines.push(
          `Today: ${[
            ...todayHolidays.map((h) => h.nameEn),
            ...todayEvents.map((e) => e.title),
          ].join(", ")}.`,
        );
      } else {
        lines.push("No appointments today.");
      }
      if (openReminders[0]) {
        lines.push(`Next reminder: ${openReminders[0].title}.`);
      }
      if (nextAlarm) {
        lines.push(`Next alarm: ${nextAlarm.time_local} ${nextAlarm.label}.`);
      }
    }
    return lines.join("\n");
  }, [
    lang,
    isMorning,
    now,
    weather,
    overdue.length,
    openTasks.length,
    todayEvents,
    todayHolidays,
    openReminders,
    nextAlarm,
  ]);

  function speak() {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "nl" ? "nl-NL" : "en-US";
    window.speechSynthesis.speak(u);
  }

  const show =
    (isMorning && settings.morningBriefing) ||
    (!isMorning && settings.eveningBriefing);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Panel>
        <div className="flex flex-wrap gap-4">
          <Toggle
            checked={settings.morningBriefing}
            onChange={(v) => void updateSettings({ morningBriefing: v })}
            label={t(lang, "morningBrief")}
          />
          <Toggle
            checked={settings.eveningBriefing}
            onChange={(v) => void updateSettings({ eveningBriefing: v })}
            label={t(lang, "eveningBrief")}
          />
          <Toggle
            checked={settings.spokenBriefing}
            onChange={(v) => void updateSettings({ spokenBriefing: v })}
            label={lang === "nl" ? "Gesproken" : "Spoken"}
          />
        </div>
      </Panel>

      {show ? (
        <Panel className="bg-gradient-to-br from-slate-950 to-cyan-950/30">
          <PanelTitle>
            {isMorning ? t(lang, "morningBrief") : t(lang, "eveningBrief")}
          </PanelTitle>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-200">
            {text}
          </pre>
          <Button className="mt-4" variant="ghost" onClick={speak}>
            {t(lang, "voice")}
          </Button>
        </Panel>
      ) : (
        <Panel>
          <p className="text-sm text-slate-400">
            {lang === "nl"
              ? "Briefing voor dit moment is uitgeschakeld in instellingen."
              : "Briefing for this time of day is disabled in settings."}
          </p>
        </Panel>
      )}
    </div>
  );
}
