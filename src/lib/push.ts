import { randomUUID } from "node:crypto";
import webpush from "web-push";
import { sql } from "./db";

export function vapidConfigured(): boolean {
  return Boolean(
    process.env.VAPID_PUBLIC_KEY?.trim() &&
      process.env.VAPID_PRIVATE_KEY?.trim(),
  );
}

export function getVapidPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY?.trim() || null;
}

function ensureVapid(): boolean {
  const pub = process.env.VAPID_PUBLIC_KEY?.trim();
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:citadel@localhost";
  if (!pub || !priv) return false;
  webpush.setVapidDetails(subject, pub, priv);
  return true;
}

export async function sendPushToOwner(
  owner: string,
  payload: { title: string; body: string; url?: string },
): Promise<number> {
  if (!ensureVapid()) return 0;
  const subs = await sql<{
    id: string;
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }>("select id, endpoint, keys from push_subscriptions where owner = $1", [
    owner,
  ]);
  let sent = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: sub.keys,
        },
        JSON.stringify(payload),
      );
      sent += 1;
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) {
        await sql("delete from push_subscriptions where id = $1", [sub.id]);
      }
    }
  }
  return sent;
}

export async function processDueReminders(
  now = new Date(),
  ownerFilter?: string,
): Promise<number> {
  const rows = await sql<{
    id: string;
    owner: string;
    title: string;
    body: string;
    due_at: string;
    nag: boolean;
    snooze_until: string | null;
  }>(
    `select id, owner, title, body, due_at, nag, snooze_until
     from reminders
     where completed = false
       and ($2::text is null or owner = $2)
       and coalesce(snooze_until, due_at) <= $1
       and (last_notified_at is null or (nag = true and last_notified_at < $1::timestamptz - interval '5 minutes'))
     limit 50`,
    [now.toISOString(), ownerFilter ?? null],
  );
  let n = 0;
  for (const r of rows) {
    await sendPushToOwner(r.owner, {
      title: r.title,
      body: r.body || "CITADEL reminder",
      url: "/?view=reminders",
    });
    await sql(
      `insert into notifications (id, owner, title, body, kind, related)
       values ($1, $2, $3, $4, 'reminder', $5::jsonb)`,
      [randomUUID(), r.owner, r.title, r.body, JSON.stringify({ reminderId: r.id })],
    );
    await sql(
      "update reminders set last_notified_at = now(), updated_at = now() where id = $1 and owner = $2",
      [r.id, r.owner],
    );
    n += 1;
  }
  return n;
}
