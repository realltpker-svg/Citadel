import { noStore, ownerKey, requireViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { DEFAULT_SETTINGS, type UserSettings } from "@/lib/types";
import { fetchWeather } from "@/lib/weather";
import { dutchHolidays } from "@/lib/holidays";
import { processDueReminders, getVapidPublicKey, vapidConfigured } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const owner = ownerKey(viewer);

  // Best-effort due reminder processing for this viewer only
  try {
    await processDueReminders(new Date(), owner);
  } catch {
    /* ignore locally */
  }

  const settingsRows = await sql<{ value: UserSettings }>(
    "select value from settings where owner = $1 and key = 'prefs'",
    [owner],
  );
  const settings: UserSettings = {
    ...DEFAULT_SETTINGS,
    ...(settingsRows[0]?.value ?? {}),
  };

  const [
    notes,
    folders,
    tasks,
    reminders,
    events,
    alarms,
    projects,
    ideas,
    lists,
    listItems,
    worldClocks,
    notifications,
    timers,
    quickNotes,
  ] = await Promise.all([
    sql("select * from notes where owner = $1 order by pinned desc, updated_at desc", [owner]),
    sql("select * from note_folders where owner = $1 order by name", [owner]),
    sql("select * from tasks where owner = $1 order by completed asc, due_at nulls last, updated_at desc", [owner]),
    sql("select * from reminders where owner = $1 order by completed asc, due_at asc", [owner]),
    sql("select * from events where owner = $1 order by starts_at asc", [owner]),
    sql("select * from alarms where owner = $1 order by time_local", [owner]),
    sql("select * from projects where owner = $1 order by updated_at desc", [owner]),
    sql("select * from ideas where owner = $1 order by updated_at desc", [owner]),
    sql("select * from lists where owner = $1 order by updated_at desc", [owner]),
    sql("select * from list_items where owner = $1 order by position asc", [owner]),
    sql("select * from world_clocks where owner = $1 order by position asc", [owner]),
    sql("select * from notifications where owner = $1 order by created_at desc limit 100", [owner]),
    sql("select * from timers where owner = $1 order by updated_at desc", [owner]),
    sql("select * from quick_notes where owner = $1 order by updated_at desc limit 1", [owner]),
  ]);

  const year = new Date().getFullYear();
  const holidays = dutchHolidays(year).concat(dutchHolidays(year + 1));

  const weather = await fetchWeather(
    settings.weatherLat ?? 52.3676,
    settings.weatherLon ?? 4.9041,
    settings.weatherLabel || "Amsterdam",
    settings.language,
  );

  return Response.json(
    {
      viewer: { name: viewer.name, email: viewer.email, simulated: false },
      settings,
      notes,
      folders,
      tasks,
      reminders,
      events,
      alarms,
      projects,
      ideas,
      lists: lists.map((l) => ({
        ...l,
        items: listItems.filter((i) => (i as { list_id: string }).list_id === (l as { id: string }).id),
      })),
      worldClocks,
      notifications,
      timers,
      quickNote: quickNotes[0] ?? null,
      holidays,
      weather,
      push: {
        configured: vapidConfigured(),
        publicKey: getVapidPublicKey(),
      },
      serverNow: new Date().toISOString(),
    },
    { headers: noStore },
  );
}
