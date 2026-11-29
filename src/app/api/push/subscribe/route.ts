import { randomUUID } from "node:crypto";
import { noStore, ownerKey, requireViewer } from "@/lib/auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const owner = ownerKey(viewer);
  const body = (await request.json()) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
  if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
    return Response.json({ error: "invalid" }, { status: 400, headers: noStore });
  }
  const rows = await sql(
    `insert into push_subscriptions (id, owner, endpoint, keys)
     values ($1,$2,$3,$4::jsonb)
     on conflict (endpoint) do update set keys = excluded.keys
     where push_subscriptions.owner = excluded.owner
     returning id`,
    [randomUUID(), owner, body.endpoint, JSON.stringify(body.keys)],
  );
  if (!rows[0]) {
    return Response.json({ error: "endpoint_taken" }, { status: 409, headers: noStore });
  }
  return Response.json({ ok: true }, { headers: noStore });
}

export async function DELETE(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const owner = ownerKey(viewer);
  const body = (await request.json()) as { endpoint?: string };
  if (body.endpoint) {
    await sql(
      "delete from push_subscriptions where owner = $1 and endpoint = $2",
      [owner, body.endpoint],
    );
  }
  return Response.json({ ok: true }, { headers: noStore });
}
