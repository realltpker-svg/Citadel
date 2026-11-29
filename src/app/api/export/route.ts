import { noStore, ownerKey, requireViewer } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const owner = ownerKey(viewer);
  const tables = [
    "settings",
    "notes",
    "note_folders",
    "tasks",
    "reminders",
    "events",
    "alarms",
    "projects",
    "ideas",
    "lists",
    "list_items",
    "world_clocks",
    "notifications",
    "timers",
    "quick_notes",
  ] as const;
  const dump: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    version: 1,
  };
  for (const table of tables) {
    dump[table] = await sql(`select * from ${table} where owner = $1`, [owner]);
  }
  return new Response(JSON.stringify(dump, null, 2), {
    headers: {
      ...noStore,
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="citadel-backup-${Date.now()}.json"`,
    },
  });
}
