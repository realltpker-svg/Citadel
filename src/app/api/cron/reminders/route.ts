import { processDueReminders } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET?.trim();
  // Allow Vercel Cron (no secret) or explicit bearer when configured
  if (secret && auth !== `Bearer ${secret}`) {
    const isVercelCron = request.headers.get("x-vercel-cron") === "1";
    if (!isVercelCron) {
      return Response.json({ error: "unauthorized" }, { status: 401 });
    }
  }
  const processed = await processDueReminders();
  return Response.json({ processed });
}
