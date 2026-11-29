import { noStore } from "@/lib/auth";
import { getVapidPublicKey, vapidConfigured } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    { configured: vapidConfigured(), publicKey: getVapidPublicKey() },
    { headers: noStore },
  );
}
