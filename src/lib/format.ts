import { format, formatDistanceToNow, isToday, isTomorrow, isYesterday } from "date-fns";
import { nl, enUS } from "date-fns/locale";
import { formatInTimeZone, toZonedTime } from "date-fns-tz";
import type { Lang } from "./types";

const TZ = "Europe/Amsterdam";

function localeFor(lang: Lang) {
  return lang === "nl" ? nl : enUS;
}

function asDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

/** Calendar day in a timezone (default Europe/Amsterdam). Avoids UTC off-by-one near midnight. */
export function isoDateInTz(
  value: Date | string | number = new Date(),
  timezone = TZ,
): string {
  return formatInTimeZone(asDate(value), timezone, "yyyy-MM-dd");
}

/** 24h by default; pass hour12=true for 12h. Amsterdam-aware when timezone given. */
export function formatTime(
  value: Date | string | number,
  opts?: { hour12?: boolean; timezone?: string; withSeconds?: boolean },
): string {
  const hour12 = opts?.hour12 ?? false;
  const tz = opts?.timezone ?? TZ;
  const pattern = opts?.withSeconds
    ? hour12
      ? "h:mm:ss a"
      : "HH:mm:ss"
    : hour12
      ? "h:mm a"
      : "HH:mm";
  return formatInTimeZone(asDate(value), tz, pattern);
}

export function formatDate(
  value: Date | string | number,
  opts?: {
    lang?: Lang;
    timezone?: string;
    style?: "short" | "medium" | "long" | "weekday";
  },
): string {
  const lang = opts?.lang ?? "nl";
  const tz = opts?.timezone ?? TZ;
  const zoned = toZonedTime(asDate(value), tz);
  const patterns = {
    short: "d-M-yyyy",
    medium: "d MMM yyyy",
    long: "d MMMM yyyy",
    weekday: "EEE d MMM",
  } as const;
  const pattern = patterns[opts?.style ?? "medium"];
  return format(zoned, pattern, { locale: localeFor(lang) });
}

export function formatRelative(
  value: Date | string | number,
  opts?: { lang?: Lang; timezone?: string; base?: Date },
): string {
  const lang = opts?.lang ?? "nl";
  const tz = opts?.timezone ?? TZ;
  const date = toZonedTime(asDate(value), tz);
  void opts?.base; // reserved for future calendar-day compare against a custom "now"

  if (isToday(date)) {
    return lang === "nl" ? `Vandaag ${format(date, "HH:mm")}` : `Today ${format(date, "HH:mm")}`;
  }
  if (isTomorrow(date)) {
    return lang === "nl" ? `Morgen ${format(date, "HH:mm")}` : `Tomorrow ${format(date, "HH:mm")}`;
  }
  if (isYesterday(date)) {
    return lang === "nl" ? `Gisteren ${format(date, "HH:mm")}` : `Yesterday ${format(date, "HH:mm")}`;
  }

  return formatDistanceToNow(date, {
    addSuffix: true,
    locale: localeFor(lang),
  });
}

export function formatDateTime(
  value: Date | string | number,
  opts?: { lang?: Lang; timezone?: string; hour12?: boolean },
): string {
  const lang = opts?.lang ?? "nl";
  const tz = opts?.timezone ?? TZ;
  const time = formatTime(value, { hour12: opts?.hour12, timezone: tz });
  const date = formatDate(value, { lang, timezone: tz, style: "weekday" });
  return `${date} · ${time}`;
}
