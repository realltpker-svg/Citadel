export type Lang = "nl" | "en";

export type Priority = "low" | "medium" | "high" | "critical";

export type IdeaStatus =
  | "new"
  | "exploring"
  | "planned"
  | "in_progress"
  | "completed"
  | "on_hold";

export type ProjectCategory = "personal" | "business" | "creative";

export type Recurrence =
  | { kind: "daily" }
  | { kind: "weekly"; days?: number[] }
  | { kind: "monthly"; day?: number }
  | { kind: "custom"; every: number; unit: "day" | "week" | "month" };

export type Note = {
  id: string;
  title: string;
  body: string;
  folder: string | null;
  tags: string[];
  checklist: { id: string; text: string; checked: boolean }[];
  pinned: boolean;
  archived: boolean;
  attachments: { id: string; name: string; mime: string; dataUrl: string }[];
  created_at: string;
  updated_at: string;
};

export type Task = {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  due_at: string | null;
  completed: boolean;
  completed_at: string | null;
  project_id: string | null;
  parent_id: string | null;
  recurrence: Recurrence | null;
  created_at: string;
  updated_at: string;
};

export type Reminder = {
  id: string;
  title: string;
  body: string;
  due_at: string;
  recurrence: Recurrence | null;
  snooze_until: string | null;
  completed: boolean;
  completed_at: string | null;
  nag: boolean;
  task_id: string | null;
  event_id: string | null;
  last_notified_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CalEvent = {
  id: string;
  title: string;
  description: string;
  location: string;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  recurrence: Recurrence | null;
  kind: "event" | "birthday" | "holiday";
  color: string;
  created_at: string;
  updated_at: string;
};

export type Alarm = {
  id: string;
  label: string;
  time_local: string;
  days: number[];
  enabled: boolean;
  sound: string;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  category: ProjectCategory;
  status: string;
  progress: number;
  color: string;
  linked: Record<string, string[]>;
  created_at: string;
  updated_at: string;
};

export type Idea = {
  id: string;
  title: string;
  body: string;
  category: string;
  status: IdeaStatus;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type List = {
  id: string;
  name: string;
  kind: string;
  reusable: boolean;
  created_at: string;
  updated_at: string;
  items?: ListItem[];
};

export type ListItem = {
  id: string;
  list_id: string;
  text: string;
  checked: boolean;
  position: number;
  created_at: string;
};

export type WorldClock = {
  id: string;
  city: string;
  timezone: string;
  position: number;
  created_at: string;
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  kind: string;
  read: boolean;
  related: Record<string, unknown>;
  created_at: string;
};

export type Timer = {
  id: string;
  name: string;
  kind: "countdown" | "stopwatch";
  duration_ms: number | null;
  remaining_ms: number | null;
  elapsed_ms: number;
  running: boolean;
  started_at: string | null;
  laps: number[];
  completed: boolean;
  updated_at: string;
};

export type DashboardModuleId =
  | "clock"
  | "calendar_stats"
  | "progress"
  | "weather"
  | "appointments"
  | "reminders"
  | "tasks"
  | "alarm"
  | "world_clocks"
  | "quick_capture"
  | "briefing";

export type UserSettings = {
  language: Lang;
  timezone: string;
  weatherLat: number | null;
  weatherLon: number | null;
  weatherLabel: string;
  companionEnabled: boolean;
  morningBriefing: boolean;
  eveningBriefing: boolean;
  spokenBriefing: boolean;
  notifyReminders: boolean;
  notifyTasks: boolean;
  notifyAlarms: boolean;
  timeFormat24: boolean;
  dashboardModules: DashboardModuleId[];
};

export const DEFAULT_SETTINGS: UserSettings = {
  language: "nl",
  timezone: "Europe/Amsterdam",
  weatherLat: 52.3676,
  weatherLon: 4.9041,
  weatherLabel: "Amsterdam",
  companionEnabled: true,
  morningBriefing: true,
  eveningBriefing: true,
  spokenBriefing: false,
  notifyReminders: true,
  notifyTasks: true,
  notifyAlarms: true,
  timeFormat24: true,
  dashboardModules: [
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
  ],
};

export type ViewId =
  | "command"
  | "notepad"
  | "notes"
  | "tasks"
  | "reminders"
  | "calendar"
  | "alarms"
  | "timers"
  | "projects"
  | "ideas"
  | "lists"
  | "worldclock"
  | "weather"
  | "notifications"
  | "assistant"
  | "search"
  | "briefing"
  | "settings";
