"use client";

import { useState } from "react";
import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import {
  Button,
  Input,
  Panel,
  PanelTitle,
  Select,
  Toggle,
} from "@/components/ui/primitives";

export function SettingsView() {
  const {
    settings,
    updateSettings,
    enablePush,
    exportData,
    push,
  } = useCitadel();
  const lang = settings.language;
  const [pushMsg, setPushMsg] = useState("");
  const [lat, setLat] = useState(String(settings.weatherLat ?? ""));
  const [lon, setLon] = useState(String(settings.weatherLon ?? ""));
  const [label, setLabel] = useState(settings.weatherLabel);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Panel>
        <PanelTitle>{t(lang, "language")}</PanelTitle>
        <Select
          value={settings.language}
          onChange={(e) =>
            void updateSettings({ language: e.target.value as Lang })
          }
        >
          <option value="nl">Nederlands</option>
          <option value="en">English</option>
        </Select>
      </Panel>

      <Panel>
        <PanelTitle>{lang === "nl" ? "Tijdzone" : "Timezone"}</PanelTitle>
        <Input
          value={settings.timezone}
          onChange={(e) => void updateSettings({ timezone: e.target.value })}
          placeholder="Europe/Amsterdam"
        />
        <div className="mt-3">
          <Toggle
            checked={settings.timeFormat24}
            onChange={(v) => void updateSettings({ timeFormat24: v })}
            label={lang === "nl" ? "24-uurs klok" : "24-hour time"}
          />
        </div>
      </Panel>

      <Panel>
        <PanelTitle>{t(lang, "companion")}</PanelTitle>
        <Toggle
          checked={settings.companionEnabled}
          onChange={(v) => void updateSettings({ companionEnabled: v })}
          label={
            settings.companionEnabled
              ? t(lang, "companionOn")
              : t(lang, "companionOff")
          }
        />
      </Panel>

      <Panel>
        <PanelTitle>{t(lang, "briefing")}</PanelTitle>
        <div className="space-y-3">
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
            label={lang === "nl" ? "Gesproken briefing" : "Spoken briefing"}
          />
        </div>
      </Panel>

      <Panel>
        <PanelTitle>{t(lang, "weather")}</PanelTitle>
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
        <Button
          className="mt-3"
          size="sm"
          onClick={() =>
            void updateSettings({
              weatherLabel: label,
              weatherLat: lat ? Number(lat) : null,
              weatherLon: lon ? Number(lon) : null,
            })
          }
        >
          {t(lang, "save")}
        </Button>
      </Panel>

      <Panel>
        <PanelTitle>{t(lang, "notifications")}</PanelTitle>
        <div className="space-y-3">
          <Toggle
            checked={settings.notifyReminders}
            onChange={(v) => void updateSettings({ notifyReminders: v })}
            label={t(lang, "reminders")}
          />
          <Toggle
            checked={settings.notifyTasks}
            onChange={(v) => void updateSettings({ notifyTasks: v })}
            label={t(lang, "tasks")}
          />
          <Toggle
            checked={settings.notifyAlarms}
            onChange={(v) => void updateSettings({ notifyAlarms: v })}
            label={t(lang, "alarms")}
          />
        </div>
        <div className="mt-4">
          <p className="mb-2 text-xs text-slate-500">{t(lang, "pushHint")}</p>
          <Button
            onClick={async () => {
              const ok = await enablePush();
              setPushMsg(
                ok
                  ? lang === "nl"
                    ? "Push ingeschakeld"
                    : "Push enabled"
                  : lang === "nl"
                    ? "Push niet beschikbaar"
                    : "Push unavailable",
              );
            }}
            disabled={!push.configured}
          >
            {t(lang, "pushEnable")}
          </Button>
          {pushMsg && (
            <p className="mt-2 text-xs text-cyan-300">{pushMsg}</p>
          )}
        </div>
      </Panel>

      <Panel>
        <PanelTitle>{t(lang, "export")}</PanelTitle>
        <Button variant="ghost" onClick={() => void exportData()}>
          {t(lang, "export")}
        </Button>
      </Panel>

      <Panel>
        <PanelTitle>{t(lang, "installTitle")}</PanelTitle>
        <p className="text-sm text-slate-300">{t(lang, "installSteps")}</p>
      </Panel>
    </div>
  );
}
