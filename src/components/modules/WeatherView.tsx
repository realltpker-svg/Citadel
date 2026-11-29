"use client";

import { useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import {
  Button,
  EmptyState,
  Input,
  Panel,
  PanelTitle,
} from "@/components/ui/primitives";

export function WeatherView() {
  const { weather, settings, updateSettings, refresh } = useCitadel();
  const lang = settings.language;
  const [label, setLabel] = useState(settings.weatherLabel);
  const [lat, setLat] = useState(String(settings.weatherLat ?? 52.3676));
  const [lon, setLon] = useState(String(settings.weatherLon ?? 4.9041));

  async function saveLocation() {
    await updateSettings({
      weatherLabel: label,
      weatherLat: Number(lat),
      weatherLon: Number(lon),
    });
    await refresh();
  }

  if (!weather) {
    return <EmptyState>{t(lang, "empty")}</EmptyState>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Panel className="bg-gradient-to-br from-slate-950 to-cyan-950/40">
        <div className="text-sm text-slate-400">{weather.label}</div>
        <div className="mt-1 font-mono text-5xl text-cyan-100">
          {Math.round(weather.current.temp)}°
        </div>
        <div className="mt-1 text-slate-300">{weather.current.description}</div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-sm text-slate-400">
          <div>
            Feels
            <div className="font-mono text-cyan-200">
              {Math.round(weather.current.feelsLike)}°
            </div>
          </div>
          <div>
            Humidity
            <div className="font-mono text-cyan-200">
              {weather.current.humidity}%
            </div>
          </div>
          <div>
            Wind
            <div className="font-mono text-cyan-200">
              {Math.round(weather.current.wind)}
            </div>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelTitle>
          {lang === "nl" ? "Komende uren" : "Next hours"}
        </PanelTitle>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {weather.hourly.slice(0, 12).map((h) => (
            <div
              key={h.time}
              className="min-w-[4.5rem] rounded-lg border border-cyan-500/10 bg-slate-900/50 p-2 text-center"
            >
              <div className="text-[10px] text-slate-500">
                {new Date(h.time).toLocaleTimeString(
                  lang === "nl" ? "nl-NL" : "en-GB",
                  { hour: "2-digit", minute: "2-digit", hour12: !settings.timeFormat24 },
                )}
              </div>
              <div className="mt-1 font-mono text-lg text-cyan-100">
                {Math.round(h.temp)}°
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelTitle>{lang === "nl" ? "7 dagen" : "7 days"}</PanelTitle>
        <ul className="space-y-2">
          {weather.daily.map((d) => (
            <li
              key={d.date}
              className="flex items-center justify-between text-sm"
            >
              <span className="w-28 text-slate-300">
                {new Date(d.date + "T12:00:00").toLocaleDateString(
                  lang === "nl" ? "nl-NL" : "en-GB",
                  { weekday: "short", day: "numeric", month: "short" },
                )}
              </span>
              <span className="text-slate-500">{d.precipProb}%</span>
              <span className="font-mono text-cyan-100">
                {Math.round(d.tMin)}° / {Math.round(d.tMax)}°
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <PanelTitle>
          {lang === "nl" ? "Locatie" : "Location"}
        </PanelTitle>
        <div className="grid gap-2 sm:grid-cols-3">
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label"
          />
          <Input
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            placeholder="Lat"
          />
          <Input
            value={lon}
            onChange={(e) => setLon(e.target.value)}
            placeholder="Lon"
          />
        </div>
        <Button className="mt-3" onClick={() => void saveLocation()}>
          {t(lang, "save")}
        </Button>
      </Panel>
    </div>
  );
}
