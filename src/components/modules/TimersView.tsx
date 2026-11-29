"use client";

import { useEffect, useMemo, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Timer } from "@/lib/types";
import {
  Button,
  EmptyState,
  Input,
  Panel,
} from "@/components/ui/primitives";

function effectiveElapsed(timer: Timer, now: number): number {
  if (!timer.running || !timer.started_at) return timer.elapsed_ms;
  return timer.elapsed_ms + (now - new Date(timer.started_at).getTime());
}

function effectiveRemaining(timer: Timer, now: number): number {
  if (timer.duration_ms == null) return 0;
  if (!timer.running || !timer.started_at) {
    return timer.remaining_ms ?? timer.duration_ms;
  }
  const left =
    (timer.remaining_ms ?? timer.duration_ms) -
    (now - new Date(timer.started_at).getTime());
  return Math.max(0, left);
}

function fmt(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TimersView() {
  const { timers, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [now, setNow] = useState(Date.now());
  const [mins, setMins] = useState("5");
  const [name, setName] = useState("");

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  // Auto-complete finished countdowns
  useEffect(() => {
    for (const timer of timers) {
      if (
        timer.kind === "countdown" &&
        timer.running &&
        !timer.completed &&
        effectiveRemaining(timer, now) <= 0
      ) {
        void mutate("timers", {
          ...timer,
          running: false,
          remaining_ms: 0,
          completed: true,
          started_at: null,
          updated_at: new Date().toISOString(),
        });
        if (Notification.permission === "granted") {
          new Notification(timer.name || "Timer", {
            body: lang === "nl" ? "Timer klaar" : "Timer done",
          });
        }
      }
    }
  }, [now, timers, mutate, lang]);

  const sorted = useMemo(
    () => [...timers].sort((a, b) => +new Date(b.updated_at) - +new Date(a.updated_at)),
    [timers],
  );

  async function addCountdown() {
    const duration = Math.max(1, Number(mins) || 1) * 60_000;
    await mutate("timers", {
      id: newId(),
      name: name.trim() || (lang === "nl" ? "Timer" : "Timer"),
      kind: "countdown",
      duration_ms: duration,
      remaining_ms: duration,
      elapsed_ms: 0,
      running: false,
      started_at: null,
      laps: [],
      completed: false,
    });
    setName("");
  }

  async function addStopwatch() {
    await mutate("timers", {
      id: newId(),
      name: name.trim() || (lang === "nl" ? "Stopwatch" : "Stopwatch"),
      kind: "stopwatch",
      duration_ms: null,
      remaining_ms: null,
      elapsed_ms: 0,
      running: false,
      started_at: null,
      laps: [],
      completed: false,
    });
    setName("");
  }

  async function save(timer: Timer, partial: Partial<Timer>) {
    await mutate("timers", {
      ...timer,
      ...partial,
      updated_at: new Date().toISOString(),
    });
  }

  async function toggle(timer: Timer) {
    if (timer.running) {
      if (timer.kind === "countdown") {
        await save(timer, {
          running: false,
          remaining_ms: effectiveRemaining(timer, Date.now()),
          started_at: null,
        });
      } else {
        await save(timer, {
          running: false,
          elapsed_ms: effectiveElapsed(timer, Date.now()),
          started_at: null,
        });
      }
    } else {
      await save(timer, {
        running: true,
        started_at: new Date().toISOString(),
        completed: false,
      });
    }
  }

  async function reset(timer: Timer) {
    await save(timer, {
      running: false,
      started_at: null,
      elapsed_ms: 0,
      remaining_ms: timer.duration_ms,
      laps: [],
      completed: false,
    });
  }

  async function lap(timer: Timer) {
    const elapsed = effectiveElapsed(timer, Date.now());
    await save(timer, { laps: [...(timer.laps ?? []), elapsed] });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Panel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={lang === "nl" ? "Naam" : "Name"}
            className="flex-1"
          />
          <Input
            type="number"
            min={1}
            value={mins}
            onChange={(e) => setMins(e.target.value)}
            className="sm:w-24"
            title="minutes"
          />
          <Button onClick={() => void addCountdown()}>
            {lang === "nl" ? "Timer" : "Timer"}
          </Button>
          <Button variant="ghost" onClick={() => void addStopwatch()}>
            Stopwatch
          </Button>
        </div>
      </Panel>

      {sorted.length === 0 && <EmptyState>{t(lang, "empty")}</EmptyState>}

      {sorted.map((timer) => {
        const display =
          timer.kind === "countdown"
            ? effectiveRemaining(timer, now)
            : effectiveElapsed(timer, now);
        return (
          <Panel key={timer.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs uppercase tracking-wider text-slate-500">
                  {timer.kind} · {timer.name}
                </div>
                <div
                  className={`mt-1 font-mono text-4xl ${
                    timer.completed ? "text-emerald-300" : "text-cyan-100"
                  }`}
                >
                  {fmt(display)}
                </div>
              </div>
              <Button
                size="sm"
                variant="danger"
                onClick={() => void remove("timers", timer.id)}
              >
                {t(lang, "delete")}
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => void toggle(timer)}>
                {timer.running
                  ? lang === "nl"
                    ? "Pauze"
                    : "Pause"
                  : lang === "nl"
                    ? "Start"
                    : "Start"}
              </Button>
              <Button variant="ghost" onClick={() => void reset(timer)}>
                Reset
              </Button>
              {timer.kind === "stopwatch" && timer.running && (
                <Button variant="subtle" onClick={() => void lap(timer)}>
                  Lap
                </Button>
              )}
            </div>
            {timer.laps?.length > 0 && (
              <ul className="mt-3 space-y-1 font-mono text-xs text-slate-400">
                {timer.laps.map((l, i) => (
                  <li key={i}>
                    #{i + 1} {fmt(l)}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
