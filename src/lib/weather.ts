export type WeatherPayload = {
  label: string;
  lat: number;
  lon: number;
  current: {
    temp: number;
    feelsLike: number;
    humidity: number;
    wind: number;
    code: number;
    description: string;
  };
  hourly: { time: string; temp: number; code: number }[];
  daily: {
    date: string;
    tMax: number;
    tMin: number;
    code: number;
    precipProb: number;
  }[];
  source: "open-meteo" | "sample";
};

const WMO: Record<number, { nl: string; en: string }> = {
  0: { nl: "Helder", en: "Clear" },
  1: { nl: "Overwegend helder", en: "Mainly clear" },
  2: { nl: "Gedeeltelijk bewolkt", en: "Partly cloudy" },
  3: { nl: "Bewolkt", en: "Overcast" },
  45: { nl: "Mist", en: "Fog" },
  48: { nl: "Aanvriezende mist", en: "Rime fog" },
  51: { nl: "Lichte motregen", en: "Light drizzle" },
  61: { nl: "Lichte regen", en: "Slight rain" },
  63: { nl: "Regen", en: "Rain" },
  65: { nl: "Zware regen", en: "Heavy rain" },
  71: { nl: "Lichte sneeuw", en: "Slight snow" },
  80: { nl: "Regenbuien", en: "Rain showers" },
  95: { nl: "Onweer", en: "Thunderstorm" },
};

export function weatherLabel(code: number, lang: "nl" | "en"): string {
  return WMO[code]?.[lang] ?? WMO[Math.floor(code / 10) * 10]?.[lang] ?? (lang === "nl" ? "Onbekend" : "Unknown");
}

export async function fetchWeather(
  lat: number,
  lon: number,
  label: string,
  lang: "nl" | "en",
): Promise<WeatherPayload> {
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(lat));
    url.searchParams.set("longitude", String(lon));
    url.searchParams.set(
      "current",
      "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
    );
    url.searchParams.set("hourly", "temperature_2m,weather_code");
    url.searchParams.set(
      "daily",
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    );
    url.searchParams.set("timezone", "auto");
    url.searchParams.set("forecast_days", "7");
    const res = await fetch(url.toString(), { next: { revalidate: 600 } });
    if (!res.ok) throw new Error("weather_http");
    const data = await res.json();
    const hourly = (data.hourly?.time ?? [])
      .slice(0, 24)
      .map((time: string, i: number) => ({
        time,
        temp: data.hourly.temperature_2m[i],
        code: data.hourly.weather_code[i],
      }));
    const daily = (data.daily?.time ?? []).map((date: string, i: number) => ({
      date,
      tMax: data.daily.temperature_2m_max[i],
      tMin: data.daily.temperature_2m_min[i],
      code: data.daily.weather_code[i],
      precipProb: data.daily.precipitation_probability_max[i] ?? 0,
    }));
    return {
      label,
      lat,
      lon,
      current: {
        temp: data.current.temperature_2m,
        feelsLike: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        wind: data.current.wind_speed_10m,
        code: data.current.weather_code,
        description: weatherLabel(data.current.weather_code, lang),
      },
      hourly,
      daily,
      source: "open-meteo",
    };
  } catch {
    return {
      label,
      lat,
      lon,
      current: {
        temp: 12,
        feelsLike: 11,
        humidity: 70,
        wind: 12,
        code: 2,
        description: weatherLabel(2, lang),
      },
      hourly: [],
      daily: [],
      source: "sample",
    };
  }
}
