"use client";

import { useEffect, useRef, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Alarm } from "@/lib/types";
import {
  Button,
  EmptyState,
  Input,
  Panel,
  Toggle,
} from "@/components/ui/primitives";

const DAY_LABELS_NL = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const DAY_LABELS_EN = ["su", "mo", "tu", "we", "th", "fr", "sa"];

export function AlarmsView() {
  const { alarms, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const days = lang === "nl" ? DAY_LABELS_NL : DAY_LABELS_EN;
  const [time, setTime] = useState("07:00");
  const [label, setLabel] = useState("");
  const fired = useRef<Set<string>>(new Set());

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!settings.notifyAlarms) return;
      const now = new Date();
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: settings.timezone || "Europe/Amsterdam",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        weekday: "short",
      }).formatToParts(now);
      const hh = parts.find((p) => p.type === "hour")?.value ?? "00";
      const mm = parts.find((p) => p.type === "minute")?.value ?? "00";
      const current = `${hh}:${mm}`;
      const dow = now.getDay();
      const keyPrefix = `${isoDay(now)}-`;

      for (const a of alarms) {
        if (!a.enabled) continue;
        if (a.days.length && !a.days.includes(dow)) continue;
        if (a.time_local.slice(0, 5) !== current) continue;
        const key = keyPrefix + a.id;
        if (fired.current.has(key)) continue;
        fired.current.add(key);
        if (Notification.permission === "granted") {
          new Notification(a.label || "CITADEL Alarm", {
            body: a.time_local,
            icon: "/icons/icon-192.png",
          });
        } else if (Notification.permission === "default") {
          void Notification.requestPermission();
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [alarms, settings.notifyAlarms, settings.timezone]);

  async function add() {
    await mutate("alarms", {
      id: newId(),
      label: label.trim() || (lang === "nl" ? "Alarm" : "Alarm"),
      time_local: time,
      days: [1, 2, 3, 4, 5],
      enabled: true,
      sound: "pulse",
    });
    setLabel("");
  }

  async function save(a: Alarm, partial: Partial<Alarm>) {
    await mutate("alarms", {
      ...a,
      ...partial,
      updated_at: new Date().toISOString(),
    });
  }

  function toggleDay(a: Alarm, day: number) {
    const set = new Set(a.days);
    if (set.has(day)) set.delete(day);
    else set.add(day);
    void save(a, { days: Array.from(set).sort() });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Panel className="border-amber-500/20 bg-amber-950/20">
        <p className="text-sm text-amber-100/90">{t(lang, "alarmLimit")}</p>
      </Panel>

      <Panel>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <Input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="sm:w-36"
          />
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={lang === "nl" ? "Label" : "Label"}
            className="flex-1"
          />
          <Button type="submit">{t(lang, "add")}</Button>
        </form>
      </Panel>

      <div className="space-y-3">
        {alarms.length === 0 && <EmptyState>{t(lang, "empty")}</EmptyState>}
        {alarms.map((a) => (
          <Panel key={a.id}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-3xl text-cyan-100">
                  {a.time_local.slice(0, 5)}
                </div>
                <Input
                  value={a.label}
                  onChange={(e) => void save(a, { label: e.target.value })}
                  className="mt-1 border-0 bg-transparent px-0 text-sm"
                />
              </div>
              <Toggle
                checked={a.enabled}
                onChange={(v) => void save(a, { enabled: v })}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {days.map((labelDay, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggleDay(a, i)}
                  className={`h-8 w-8 rounded-full text-[10px] uppercase ${
                    a.days.includes(i)
                      ? "bg-cyan-500 text-slate-950"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {labelDay}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <Input
                type="time"
                value={a.time_local.slice(0, 5)}
                onChange={(e) => void save(a, { time_local: e.target.value })}
                className="w-36"
              />
              <Button
                size="sm"
                variant="danger"
                onClick={() => void remove("alarms", a.id)}
              >
                {t(lang, "delete")}
              </Button>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}
