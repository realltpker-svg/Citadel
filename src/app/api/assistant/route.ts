import { randomUUID } from "node:crypto";
import { noStore, ownerKey, requireViewer } from "@/lib/auth";
import { parseCommand } from "@/lib/assistant";
import { sql } from "@/lib/db";
import { DEFAULT_SETTINGS, type UserSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const owner = ownerKey(viewer);
  const { text } = (await request.json()) as { text?: string };
  if (!text?.trim()) {
    return Response.json({ error: "empty" }, { status: 400, headers: noStore });
  }

  const prefs = await sql<{ value: UserSettings }>(
    "select value from settings where owner = $1 and key = 'prefs'",
    [owner],
  );
  const lang = prefs[0]?.value?.language ?? DEFAULT_SETTINGS.language;
  const action = parseCommand(text, lang);
  const replies: string[] = [];
  let created: Record<string, unknown> | null = null;

  if (action.type === "create_task") {
    const id = randomUUID();
    const rows = await sql(
      `insert into tasks (id, owner, title, due_at, updated_at)
       values ($1,$2,$3,$4,now()) returning *`,
      [id, owner, action.title, action.due_at ?? null],
    );
    created = { entity: "tasks", row: rows[0] };
    replies.push(lang === "nl" ? `Taak aangemaakt: ${action.title}` : `Task created: ${action.title}`);
  } else if (action.type === "create_reminder") {
    const id = randomUUID();
    const rows = await sql(
      `insert into reminders (id, owner, title, due_at, updated_at)
       values ($1,$2,$3,$4,now()) returning *`,
      [id, owner, action.title, action.due_at],
    );
    created = { entity: "reminders", row: rows[0] };
    replies.push(
      lang === "nl" ? `Herinnering gezet: ${action.title}` : `Reminder set: ${action.title}`,
    );
  } else if (action.type === "create_note") {
    const id = randomUUID();
    const rows = await sql(
      `insert into notes (id, owner, title, body, updated_at)
       values ($1,$2,$3,$4,now()) returning *`,
      [id, owner, action.body.slice(0, 48), action.body],
    );
    created = { entity: "notes", row: rows[0] };
    replies.push(lang === "nl" ? "Notitie opgeslagen." : "Note saved.");
  } else if (action.type === "create_project") {
    const id = randomUUID();
    const rows = await sql(
      `insert into projects (id, owner, name, updated_at) values ($1,$2,$3,now()) returning *`,
      [id, owner, action.name],
    );
    created = { entity: "projects", row: rows[0] };
    replies.push(lang === "nl" ? `Project: ${action.name}` : `Project: ${action.name}`);
  } else if (action.type === "create_timer") {
    const id = randomUUID();
    const ms = action.minutes * 60_000;
    const rows = await sql(
      `insert into timers (id, owner, name, kind, duration_ms, remaining_ms, running, started_at, updated_at)
       values ($1,$2,$3,'countdown',$4,$4,true,now(),now()) returning *`,
      [id, owner, action.name ?? "Timer", ms],
    );
    created = { entity: "timers", row: rows[0] };
    replies.push(
      lang === "nl"
        ? `Timer van ${action.minutes} min gestart.`
        : `${action.minutes}-minute timer started.`,
    );
  } else if (action.type === "query") {
    if (action.topic === "tasks" || action.topic === "overdue") {
      const tasks = await sql<{ title: string; due_at: string | null }>(
        `select title, due_at from tasks where owner = $1 and completed = false
         order by due_at nulls last limit 8`,
        [owner],
      );
      const overdue = tasks.filter(
        (t) => t.due_at && new Date(t.due_at).getTime() < Date.now(),
      );
      if (action.topic === "overdue") {
        replies.push(
          overdue.length
            ? overdue.map((t) => `• ${t.title}`).join("\n")
            : lang === "nl"
              ? "Geen achterstallige taken."
              : "No overdue tasks.",
        );
      } else {
        replies.push(
          tasks.length
            ? tasks.map((t) => `• ${t.title}`).join("\n")
            : lang === "nl"
              ? "Geen openstaande taken."
              : "No open tasks.",
        );
      }
    } else if (action.topic === "reminders") {
      const rows = await sql<{ title: string; due_at: string }>(
        `select title, due_at from reminders where owner = $1 and completed = false
         order by due_at asc limit 8`,
        [owner],
      );
      replies.push(
        rows.length
          ? rows.map((r) => `• ${r.title}`).join("\n")
          : lang === "nl"
            ? "Geen openstaande herinneringen."
            : "No open reminders.",
      );
    } else {
      const events = await sql<{ title: string; starts_at: string }>(
        `select title, starts_at from events where owner = $1 and starts_at >= now()
         order by starts_at asc limit 8`,
        [owner],
      );
      replies.push(
        events.length
          ? events.map((e) => `• ${e.title}`).join("\n")
          : lang === "nl"
            ? "Geen aankomende afspraken."
            : "No upcoming appointments.",
      );
    }
  } else {
    replies.push(action.message);
  }

  return Response.json({ action, reply: replies.join("\n"), created }, { headers: noStore });
}
