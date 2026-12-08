import { getDb, initializeDb } from "@/server/db";

export async function GET() {
  try {
    await initializeDb();
    await getDb().shot.findFirst({ select: { id: true } });
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
