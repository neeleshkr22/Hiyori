import { deliverReminders, pushConfig } from "../../../../server/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response("Unauthorized", { status: 401 });
  if (!pushConfig()) return new Response("Push unavailable", { status: 503 });
  const result = await deliverReminders(new Date());
  return Response.json(result, {
    status: result.failed ? 502 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
