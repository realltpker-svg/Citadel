"use client";

import { useEffect, useState, type ReactNode } from "react";
import { StoreProvider, useCitadel } from "@/lib/store";
import { AppShell } from "@/components/shell/AppShell";
import { CommandCenter } from "@/components/modules/CommandCenter";
import { QuickNotepad } from "@/components/modules/QuickNotepad";
import { NotesView } from "@/components/modules/NotesView";
import { TasksView } from "@/components/modules/TasksView";
import { RemindersView } from "@/components/modules/RemindersView";
import { CalendarView } from "@/components/modules/CalendarView";
import { AlarmsView } from "@/components/modules/AlarmsView";
import { TimersView } from "@/components/modules/TimersView";
import { ProjectsView } from "@/components/modules/ProjectsView";
import { IdeasView } from "@/components/modules/IdeasView";
import { ListsView } from "@/components/modules/ListsView";
import { WorldClockView } from "@/components/modules/WorldClockView";
import { WeatherView } from "@/components/modules/WeatherView";
import { NotificationsView } from "@/components/modules/NotificationsView";
import { AssistantView } from "@/components/modules/AssistantView";
import { SearchView } from "@/components/modules/SearchView";
import { BriefingView } from "@/components/modules/BriefingView";
import { SettingsView } from "@/components/modules/SettingsView";
import type { ViewId } from "@/lib/types";
import { t } from "@/lib/i18n";

const VIEWS: Record<ViewId, () => ReactNode> = {
  command: () => <CommandCenter />,
  notepad: () => <QuickNotepad />,
  notes: () => <NotesView />,
  tasks: () => <TasksView />,
  reminders: () => <RemindersView />,
  calendar: () => <CalendarView />,
  alarms: () => <AlarmsView />,
  timers: () => <TimersView />,
  projects: () => <ProjectsView />,
  ideas: () => <IdeasView />,
  lists: () => <ListsView />,
  worldclock: () => <WorldClockView />,
  weather: () => <WeatherView />,
  notifications: () => <NotificationsView />,
  assistant: () => <AssistantView />,
  search: () => <SearchView />,
  briefing: () => <BriefingView />,
  settings: () => <SettingsView />,
};

function CitadelRouter() {
  const {
    view,
    setView,
    settings,
    notifications,
    loading,
    error,
    online,
  } = useCitadel();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const lang = settings.language;
  const unread = notifications.filter((n) => !n.read).length;
  const render = VIEWS[view] ?? VIEWS.command;
  const showBoot = !mounted || loading;

  return (
    <AppShell
      view={view}
      setView={setView}
      lang={lang}
      title={t(lang, view)}
      unread={unread}
      companionEnabled={settings.companionEnabled}
      companionMood={unread > 0 ? "alert" : "idle"}
    >
      {!online && mounted && (
        <p className="mb-3 rounded-[10px] border border-citadel-warn/30 bg-citadel-warn/10 px-3 py-2 text-xs text-citadel-warn">
          {t(lang, "offline")}
        </p>
      )}
      {showBoot ? (
        <div className="flex h-40 items-center justify-center font-display text-sm tracking-[0.2em] text-citadel-cyan/70">
          BOOTSTRAPPING…
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-citadel-alert/30 bg-citadel-alert/10 p-4 text-sm text-citadel-alert">
          {error}
        </div>
      ) : (
        render()
      )}
    </AppShell>
  );
}

export function CitadelApp() {
  return (
    <StoreProvider>
      <CitadelRouter />
    </StoreProvider>
  );
}
