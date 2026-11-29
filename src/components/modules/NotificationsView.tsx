"use client";

import { useCitadel } from "@/lib/store";
import { t } from "@/lib/i18n";
import {
  Badge,
  Button,
  EmptyState,
  Panel,
} from "@/components/ui/primitives";

export function NotificationsView() {
  const { notifications, reminders, mutate, remove, settings } = useCitadel();
  const lang = settings.language;

  async function markRead(id: string, read = true) {
    const n = notifications.find((x) => x.id === id);
    if (!n) return;
    await mutate("notifications", { ...n, read });
  }

  async function snoozeRelated(n: {
    related: Record<string, unknown>;
  }) {
    const reminderId = n.related?.reminder_id ?? n.related?.reminderId;
    if (typeof reminderId !== "string") return;
    const r = reminders.find((x) => x.id === reminderId);
    if (!r) return;
    await mutate("reminders", {
      ...r,
      snooze_until: new Date(Date.now() + 10 * 60_000).toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  async function completeRelated(n: {
    related: Record<string, unknown>;
  }) {
    const reminderId = n.related?.reminder_id ?? n.related?.reminderId;
    if (typeof reminderId !== "string") return;
    const r = reminders.find((x) => x.id === reminderId);
    if (!r) return;
    await mutate("reminders", {
      ...r,
      completed: true,
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <Badge tone="cyan">
          {unread.length} {lang === "nl" ? "ongelezen" : "unread"}
        </Badge>
        {unread.length > 0 && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              for (const n of unread) void markRead(n.id, true);
            }}
          >
            {lang === "nl" ? "Alles gelezen" : "Mark all read"}
          </Button>
        )}
      </div>

      {notifications.length === 0 && (
        <EmptyState>{t(lang, "empty")}</EmptyState>
      )}

      {[...unread, ...read].map((n) => (
        <Panel
          key={n.id}
          className={n.read ? "opacity-60" : "border-cyan-400/30"}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-medium text-slate-100">{n.title}</div>
              {n.body && (
                <p className="mt-1 text-sm text-slate-400">{n.body}</p>
              )}
              <div className="mt-2 flex gap-1">
                <Badge tone="slate">{n.kind}</Badge>
                <span className="text-[11px] text-slate-500">
                  {new Date(n.created_at).toLocaleString(
                    lang === "nl" ? "nl-NL" : "en-GB",
                  )}
                </span>
              </div>
            </div>
            {!n.read && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void markRead(n.id)}
              >
                ✓
              </Button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {Boolean(n.related?.reminder_id || n.related?.reminderId) && (
              <>
                <Button
                  size="sm"
                  variant="subtle"
                  onClick={() => void snoozeRelated(n)}
                >
                  {t(lang, "snooze")} +10m
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void completeRelated(n)}
                >
                  {t(lang, "complete")}
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="danger"
              onClick={() => void remove("notifications", n.id)}
            >
              {t(lang, "delete")}
            </Button>
          </div>
        </Panel>
      ))}
    </div>
  );
}
