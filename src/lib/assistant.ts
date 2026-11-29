import type { Lang } from "./types";

export type AssistantAction =
  | { type: "create_task"; title: string; due_at?: string }
  | { type: "create_reminder"; title: string; due_at: string }
  | { type: "create_note"; body: string }
  | { type: "create_project"; name: string }
  | { type: "create_timer"; minutes: number; name?: string }
  | { type: "query"; topic: "tasks" | "schedule" | "reminders" | "overdue" }
  | { type: "unknown"; message: string };

/** Deterministic NL/EN command parser — no external AI. */
export function parseCommand(input: string, lang: Lang): AssistantAction {
  const text = input.trim();
  const lower = text.toLowerCase();

  const timer =
    lower.match(/(?:timer|countdown)\s+(\d+)\s*(?:min|minuten|minutes?)?/i) ||
    lower.match(/(?:zet|start|set)\s+(?:een\s+)?timer\s+(?:van\s+)?(\d+)/i);
  if (timer) {
    return {
      type: "create_timer",
      minutes: Number(timer[1]),
      name: lang === "nl" ? "Timer" : "Timer",
    };
  }

  const reminder = lower.match(
    /(?:herinner(?:ing)?|remind(?:er)?(?:\s+me)?)\s+(.+)/i,
  );
  if (reminder) {
    const { title, due } = extractWhen(reminder[1], lang);
    return {
      type: "create_reminder",
      title,
      due_at: due.toISOString(),
    };
  }

  const task = lower.match(
    /(?:taak|task|todo|doe|do)\s+(.+)/i,
  );
  if (task) {
    const { title, due } = extractWhen(task[1], lang);
    return {
      type: "create_task",
      title,
      due_at: due ? due.toISOString() : undefined,
    };
  }

  const note = lower.match(/(?:notitie|note|schrijf|write)\s+(.+)/i);
  if (note) {
    return { type: "create_note", body: note[1].trim() };
  }

  const project = lower.match(/(?:project)\s+(.+)/i);
  if (project) {
    return { type: "create_project", name: project[1].trim() };
  }

  if (
    /(?:welke|what|show|toon).*(?:taken|tasks)/i.test(lower) ||
    /(?:openstaande taken|open tasks)/i.test(lower)
  ) {
    return { type: "query", topic: "tasks" };
  }
  if (
    /(?:schema|agenda|schedule|afspraken|appointments)/i.test(lower)
  ) {
    return { type: "query", topic: "schedule" };
  }
  if (/(?:herinneringen|reminders)/i.test(lower)) {
    return { type: "query", topic: "reminders" };
  }
  if (/(?:achterstallig|overdue)/i.test(lower)) {
    return { type: "query", topic: "overdue" };
  }

  return {
    type: "unknown",
    message:
      lang === "nl"
        ? "Ik begreep dat niet. Probeer: 'taak bel Jan', 'herinnering vergadering morgen 9:00', 'timer 25', 'notitie idee X'."
        : "I didn't catch that. Try: 'task call Jan', 'remind me meeting tomorrow 9:00', 'timer 25', 'note idea X'.",
  };
}

function extractWhen(
  raw: string,
  lang: Lang,
): { title: string; due: Date } {
  let title = raw.trim();
  const due = new Date();
  due.setSeconds(0, 0);

  const tomorrow = /(morgen|tomorrow)/i.exec(title);
  if (tomorrow) {
    due.setDate(due.getDate() + 1);
    title = title.replace(tomorrow[0], "").trim();
  }

  const today = /(vandaag|today)/i.exec(title);
  if (today) {
    title = title.replace(today[0], "").trim();
  }

  const time = /(\d{1,2})[:.](\d{2})/.exec(title);
  if (time) {
    due.setHours(Number(time[1]), Number(time[2]), 0, 0);
    title = title.replace(time[0], "").trim();
  } else if (tomorrow || !today) {
    // default morning if date keyword without time
    if (tomorrow) due.setHours(9, 0, 0, 0);
  }

  const inHours = /(?:over|in)\s+(\d+)\s*(?:uur|uren|hours?|h)/i.exec(title);
  if (inHours) {
    due.setTime(Date.now() + Number(inHours[1]) * 3600000);
    title = title.replace(inHours[0], "").trim();
  }

  const inMins = /(?:over|in)\s+(\d+)\s*(?:min|minuten|minutes?)/i.exec(title);
  if (inMins) {
    due.setTime(Date.now() + Number(inMins[1]) * 60000);
    title = title.replace(inMins[0], "").trim();
  }

  title = title.replace(/^(om|at|voor|for)\s+/i, "").replace(/\s+/g, " ").trim();
  if (!title) title = lang === "nl" ? "Herinnering" : "Reminder";
  // Preserve intentional casing; only tidy whitespace
  title = title.replace(/\s+/g, " ");
  if (title === title.toLowerCase() && title.length > 0) {
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }
  return { title, due };
}
