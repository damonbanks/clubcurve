import type { Shot } from "@/generated/prisma/client";
import { getDb, initializeDb, queueDbWrite } from "./db";

type ClubSummary = { id: string; name: string; shotCount: number };

export function deleteSession(sessionId: string) {
  return queueDbWrite(async () => {
    if (typeof sessionId !== "string" || sessionId.length === 0) {
      throw new Error("A session ID is required");
    }
    await initializeDb();
    return getDb().shot.deleteMany({ where: { sessionId } });
  });
}

function summarizeSession(
  shot: Pick<
    Shot,
    | "sessionId"
    | "sessionStartedAtUtc"
    | "sourceTimezone"
    | "location"
    | "sourceMode"
    | "notes"
    | "sourceName"
  >,
  clubs: ClubSummary[],
) {
  return {
    id: shot.sessionId,
    startedAt: shot.sessionStartedAtUtc.toISOString(),
    timezone: shot.sourceTimezone,
    location: shot.location,
    sourceMode: shot.sourceMode,
    notes: shot.notes,
    sourceName: shot.sourceName,
    shotCount: clubs.reduce((sum, club) => sum + club.shotCount, 0),
    clubs,
  };
}

export async function listSessions() {
  await initializeDb();
  const db = getDb();
  const groups = await db.shot.groupBy({
    by: [
      "sessionId",
      "sessionStartedAtUtc",
      "sourceTimezone",
      "location",
      "sourceMode",
      "notes",
      "sourceName",
      "clubId",
      "clubName",
    ],
    _count: { _all: true },
    _min: { sourceRowNumber: true },
    orderBy: [
      { sessionStartedAtUtc: "desc" },
      { sessionId: "asc" },
      { _min: { sourceRowNumber: "asc" } },
    ],
  });
  const sessions = new Map<string, ReturnType<typeof summarizeSession>>();
  for (const group of groups) {
    const session =
      sessions.get(group.sessionId) ?? summarizeSession(group, []);
    session.clubs.push({
      id: group.clubId,
      name: group.clubName,
      shotCount: group._count._all,
    });
    session.shotCount += group._count._all;
    sessions.set(group.sessionId, session);
  }
  return [...sessions.values()];
}

export async function getSession(sessionId: string) {
  await initializeDb();
  const db = getDb();
  const [session, groups] = await Promise.all([
    db.shot.findFirst({ where: { sessionId } }),
    db.shot.groupBy({
      by: ["clubId", "clubName"],
      where: { sessionId },
      _count: { _all: true },
      orderBy: { clubName: "asc" },
    }),
  ]);
  if (!session) return null;
  return summarizeSession(
    session,
    groups.map((group) => ({
      id: group.clubId,
      name: group.clubName,
      shotCount: group._count._all,
    })),
  );
}
