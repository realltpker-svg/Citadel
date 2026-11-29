/** Dutch public holidays for a given year (fixed + computed Easter-based). */
export function dutchHolidays(
  year: number,
): { date: string; nameNl: string; nameEn: string }[] {
  const easter = easterSunday(year);
  const add = (d: Date, days: number) => {
    const x = new Date(d);
    x.setDate(x.getDate() + days);
    return iso(x);
  };
  return [
    { date: `${year}-01-01`, nameNl: "Nieuwjaarsdag", nameEn: "New Year's Day" },
    {
      date: add(easter, -2),
      nameNl: "Goede Vrijdag",
      nameEn: "Good Friday",
    },
    { date: iso(easter), nameNl: "Eerste paasdag", nameEn: "Easter Sunday" },
    { date: add(easter, 1), nameNl: "Tweede paasdag", nameEn: "Easter Monday" },
    {
      date: kingsDay(year),
      nameNl: "Koningsdag",
      nameEn: "King's Day",
    },
    ...(year % 5 === 0
      ? [
          {
            date: `${year}-05-05`,
            nameNl: "Bevrijdingsdag",
            nameEn: "Liberation Day",
          },
        ]
      : [{ date: `${year}-05-05`, nameNl: "Bevrijdingsdag", nameEn: "Liberation Day" }]),
    {
      date: add(easter, 39),
      nameNl: "Hemelvaartsdag",
      nameEn: "Ascension Day",
    },
    {
      date: add(easter, 49),
      nameNl: "Eerste pinksterdag",
      nameEn: "Whit Sunday",
    },
    {
      date: add(easter, 50),
      nameNl: "Tweede pinksterdag",
      nameEn: "Whit Monday",
    },
    { date: `${year}-12-25`, nameNl: "Eerste kerstdag", nameEn: "Christmas Day" },
    {
      date: `${year}-12-26`,
      nameNl: "Tweede kerstdag",
      nameEn: "Boxing Day",
    },
  ];
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function kingsDay(year: number): string {
  // 27 April, or 26 if Sunday
  const d = new Date(Date.UTC(year, 3, 27));
  if (d.getUTCDay() === 0) d.setUTCDate(26);
  return iso(d);
}

export function getIsoWeek(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function dayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d.getTime() - start.getTime();
  return Math.floor(diff / 86400000);
}

export function yearProgress(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 1).getTime();
  const end = new Date(d.getFullYear() + 1, 0, 1).getTime();
  return ((d.getTime() - start) / (end - start)) * 100;
}
