"use client";

import { useEffect, useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import {
  Button,
  EmptyState,
  Panel,
  Select,
} from "@/components/ui/primitives";

const PRESETS: { city: string; timezone: string }[] = [
  { city: "Amsterdam", timezone: "Europe/Amsterdam" },
  { city: "London", timezone: "Europe/London" },
  { city: "Paris", timezone: "Europe/Paris" },
  { city: "Berlin", timezone: "Europe/Berlin" },
  { city: "New York", timezone: "America/New_York" },
  { city: "Los Angeles", timezone: "America/Los_Angeles" },
  { city: "Chicago", timezone: "America/Chicago" },
  { city: "Toronto", timezone: "America/Toronto" },
  { city: "São Paulo", timezone: "America/Sao_Paulo" },
  { city: "Dubai", timezone: "Asia/Dubai" },
  { city: "Mumbai", timezone: "Asia/Kolkata" },
  { city: "Singapore", timezone: "Asia/Singapore" },
  { city: "Hong Kong", timezone: "Asia/Hong_Kong" },
  { city: "Tokyo", timezone: "Asia/Tokyo" },
  { city: "Sydney", timezone: "Australia/Sydney" },
  { city: "Auckland", timezone: "Pacific/Auckland" },
];

function clockParts(date: Date, tz: string, h24: boolean) {
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: !h24,
    timeZone: tz,
  }).format(date);
  const dateStr = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: tz,
  }).format(date);
  let offset = "";
  try {
    offset =
      new Intl.DateTimeFormat(undefined, {
        timeZone: tz,
        timeZoneName: "shortOffset",
      })
        .formatToParts(date)
        .find((p) => p.type === "timeZoneName")?.value ?? "";
  } catch {
    offset = "";
  }
  return { time, dateStr, offset };
}

export function WorldClockView() {
  const { worldClocks, mutate, remove, newId, settings } = useCitadel();
  const lang = settings.language;
  const [now, setNow] = useState(() => new Date());
  const [pick, setPick] = useState(PRESETS[0].timezone);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  async function add() {
    const preset = PRESETS.find((p) => p.timezone === pick) ?? PRESETS[0];
    if (worldClocks.some((c) => c.timezone === preset.timezone)) return;
    await mutate("world_clocks", {
      id: newId(),
      city: preset.city,
      timezone: preset.timezone,
      position: worldClocks.length,
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Panel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select
            value={pick}
            onChange={(e) => setPick(e.target.value)}
            className="flex-1"
          >
            {PRESETS.map((p) => (
              <option key={p.timezone} value={p.timezone}>
                {p.city} ({p.timezone})
              </option>
            ))}
          </Select>
          <Button onClick={() => void add()}>{t(lang, "add")}</Button>
        </div>
      </Panel>

      {worldClocks.length === 0 && <EmptyState>{t(lang, "empty")}</EmptyState>}

      <div className="grid gap-3 sm:grid-cols-2">
        {worldClocks.map((c) => {
          const parts = clockParts(now, c.timezone, settings.timeFormat24);
          return (
            <Panel key={c.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm text-slate-400">{c.city}</div>
                  <div className="mt-1 font-mono text-3xl text-cyan-100">
                    {parts.time}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {parts.dateStr} · {parts.offset || c.timezone}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => void remove("world_clocks", c.id)}
                >
                  {t(lang, "delete")}
                </Button>
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
