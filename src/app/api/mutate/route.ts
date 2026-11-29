import { randomUUID } from "node:crypto";
import { noStore, ownerKey, requireViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

const COLUMNS: Record<string, Set<string>> = {
  notes: new Set([
    "title",
    "body",
    "folder",
    "tags",
    "checklist",
    "pinned",
    "archived",
    "attachments",
    "created_at",
    "updated_at",
  ]),
  note_folders: new Set(["name", "color", "created_at"]),
  tasks: new Set([
    "title",
    "notes",
    "priority",
    "due_at",
    "completed",
    "completed_at",
    "project_id",
    "parent_id",
    "recurrence",
    "created_at",
    "updated_at",
  ]),
  reminders: new Set([
    "title",
    "body",
    "due_at",
    "recurrence",
    "snooze_until",
    "completed",
    "completed_at",
    "nag",
    "task_id",
    "event_id",
    "last_notified_at",
    "created_at",
    "updated_at",
  ]),
  events: new Set([
    "title",
    "description",
    "location",
    "starts_at",
    "ends_at",
    "all_day",
    "recurrence",
    "kind",
    "color",
    "created_at",
    "updated_at",
  ]),
  alarms: new Set([
    "label",
    "time_local",
    "days",
    "enabled",
    "sound",
    "created_at",
    "updated_at",
  ]),
  projects: new Set([
    "name",
    "description",
    "category",
    "status",
    "progress",
    "color",
    "linked",
    "created_at",
    "updated_at",
  ]),
  ideas: new Set([
    "title",
    "body",
    "category",
    "status",
    "tags",
    "created_at",
    "updated_at",
  ]),
  lists: new Set(["name", "kind", "reusable", "created_at", "updated_at"]),
  list_items: new Set([
    "list_id",
    "text",
    "checked",
    "position",
    "created_at",
  ]),
  world_clocks: new Set(["city", "timezone", "position", "created_at"]),
  notifications: new Set([
    "title",
    "body",
    "kind",
    "read",
    "related",
    "created_at",
  ]),
  timers: new Set([
    "name",
    "kind",
    "duration_ms",
    "remaining_ms",
    "elapsed_ms",
    "running",
    "started_at",
    "laps",
    "completed",
    "updated_at",
  ]),
  quick_notes: new Set(["body", "updated_at"]),
};

const JSON_COLS = new Set([
  "checklist",
  "attachments",
  "recurrence",
  "linked",
  "related",
  "keys",
  "laps",
]);
const TEXT_ARRAY_COLS = new Set(["tags"]);
const INT_ARRAY_COLS = new Set(["days"]);

const schema = z.object({
  table: z.string(),
  action: z.enum(["upsert", "delete"]),
  id: z.string().uuid().optional(),
  data: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const owner = ownerKey(viewer);
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json({ error: "invalid" }, { status: 400, headers: noStore });
  }
  const { table, action } = parsed.data;
  const allowed = COLUMNS[table];
  if (!allowed) {
    return Response.json({ error: "unknown_table" }, { status: 400, headers: noStore });
  }
  const id = parsed.data.id || randomUUID();

  if (action === "delete") {
    await sql(`delete from ${table} where id = $1 and owner = $2`, [id, owner]);
    return Response.json({ ok: true, id }, { headers: noStore });
  }

  const incoming = parsed.data.data ?? {};
  const payload: Record<string, unknown> = { id, owner };
  for (const [key, value] of Object.entries(incoming)) {
    if (!allowed.has(key)) continue;
    payload[key] = value;
  }
  if (allowed.has("updated_at") && payload.updated_at == null) {
    payload.updated_at = new Date().toISOString();
  }

  const cols = Object.keys(payload);
  const placeholders = cols.map((key, i) => {
    if (TEXT_ARRAY_COLS.has(key)) return `$${i + 1}::text[]`;
    if (INT_ARRAY_COLS.has(key)) return `$${i + 1}::int[]`;
    if (JSON_COLS.has(key)) return `$${i + 1}::jsonb`;
    return `$${i + 1}`;
  });
  const values = cols.map((key) => {
    const raw = payload[key];
    if (TEXT_ARRAY_COLS.has(key) || INT_ARRAY_COLS.has(key)) {
      return Array.isArray(raw) ? raw : [];
    }
    if (JSON_COLS.has(key)) {
      return JSON.stringify(raw ?? (key === "laps" ? [] : {}));
    }
    return raw;
  });

  const updates = cols
    .filter((c) => c !== "id" && c !== "owner")
    .map((c) => `${c} = excluded.${c}`)
    .join(", ");

  const rows = await sql(
    `insert into ${table} (${cols.join(", ")})
     values (${placeholders.join(", ")})
     on conflict (id) do update set ${updates}
     where ${table}.owner = excluded.owner
     returning *`,
    values,
  );

  if (!rows[0]) {
    return Response.json({ error: "forbidden" }, { status: 403, headers: noStore });
  }

  return Response.json({ row: rows[0] }, { headers: noStore });
}
