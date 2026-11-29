import { noStore, requireViewer } from "@/lib/auth";
import { fetchWeather } from "@/lib/weather";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const url = new URL(request.url);
  const lat = Number(url.searchParams.get("lat") ?? "52.3676");
  const lon = Number(url.searchParams.get("lon") ?? "4.9041");
  const label = url.searchParams.get("label") ?? "Amsterdam";
  const lang = (url.searchParams.get("lang") === "en" ? "en" : "nl") as "nl" | "en";
  const weather = await fetchWeather(lat, lon, label, lang);
  return Response.json(weather, { headers: noStore });
}
