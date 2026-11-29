import { noStore, ownerKey, requireViewer } from "@/lib/auth";
import { sql } from "@/lib/db";
import { DEFAULT_SETTINGS, type UserSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const owner = ownerKey(viewer);
  const body = (await request.json()) as Partial<UserSettings>;
  const next = { ...DEFAULT_SETTINGS, ...body };
  await sql(
    `insert into settings (owner, key, value, updated_at)
     values ($1, 'prefs', $2::jsonb, now())
     on conflict (owner, key) do update set value = excluded.value, updated_at = now()`,
    [owner, JSON.stringify(next)],
  );
  return Response.json({ settings: next }, { headers: noStore });
}
