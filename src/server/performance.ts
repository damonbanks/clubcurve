import {
  rollingWindow,
  summarizePerformance,
  type Period,
} from "@/domain/performance";
import type { Prisma, Shot } from "@/generated/prisma/client";
import {
  readSquareClubDelivery,
  squareClubDeliveryKeys,
} from "@/importers/square/metrics";
import { defaultTimezone } from "./config";
import { getDb, initializeDb } from "./db";
import { findImportReceipts } from "./import-receipts";

type ClubDeliverySource = Pick<
  Shot,
  | "sourceType"
  | "fileHash"
  | "rawValues"
  | "latestSource"
  | (typeof squareClubDeliveryKeys)[number]
>;

function isJsonObject(
  value: Prisma.JsonValue | undefined,
): value is Prisma.JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function legacyClubDelivery(shot: ClubDeliverySource) {
  if (
    shot.sourceType !== "square" ||
    !squareClubDeliveryKeys.some((key) => shot[key] === 0 || shot[key] === null)
  ) {
    return null;
  }

  const source = isJsonObject(shot.latestSource) ? shot.latestSource : shot;
  const { fileHash, rawValues } = source;
  if (typeof fileHash !== "string" || !isJsonObject(rawValues)) return null;

  const readings = readSquareClubDelivery(rawValues);
  if (readings?.kind === "all-zero") {
    return squareClubDeliveryKeys.some((key) => shot[key] === 0)
      ? { ...readings, fileHash }
      : null;
  }
  return readings?.zeroKeys.some((key) => shot[key] === null) ? readings : null;
}

export async function readPerformanceShots(
  clubId: string,
  start: Date,
  end: Date,
) {
  const db = getDb();
  const shots = await db.shot.findMany({
    where: { clubId, sessionStartedAtUtc: { gte: start, lt: end } },
    select: {
      sessionStartedAtUtc: true,
      carryDistanceYards: true,
      totalDistanceYards: true,
      offlineDistanceYards: true,
      ballSpeedMph: true,
      clubSpeedMph: true,
      smashFactor: true,
      clubPathDegrees: true,
      faceAngleDegrees: true,
      attackAngleDegrees: true,
      dynamicLoftDegrees: true,
      sourceType: true,
      fileHash: true,
      rawValues: true,
      latestSource: true,
    },
  });
  const corrections = shots.map(legacyClubDelivery);
  const receipts = await findImportReceipts(db, [
    ...new Set(
      corrections.flatMap((item) =>
        item?.kind === "all-zero" ? [item.fileHash] : [],
      ),
    ),
  ]);
  return shots.map((shot, index) => {
    const correction = corrections[index];
    if (!correction) return shot;

    const observation = { ...shot };
    if (correction.kind === "all-zero") {
      const confirmed = receipts.get(correction.fileHash)?.options
        ?.confirmedZeroMetrics;
      for (const key of squareClubDeliveryKeys) {
        if (!confirmed?.includes(key)) observation[key] = null;
      }
    } else {
      for (const key of correction.zeroKeys) observation[key] ??= 0;
    }
    return observation;
  });
}

export async function getPerformance(
  period: Period,
  clubId?: string,
  savedClubId?: string,
) {
  await initializeDb();
  const db = getDb();
  const clubs = await db.shot.findMany({
    select: { clubId: true, clubName: true },
    distinct: ["clubId"],
    orderBy: [{ clubName: "asc" }, { clubId: "asc" }],
  });
  const activeClub =
    clubs.find((club) => club.clubId === clubId) ??
    clubs.find((club) => club.clubId === savedClubId) ??
    clubs[0];
  const window = rollingWindow(period, defaultTimezone);
  const shots = activeClub
    ? await readPerformanceShots(
        activeClub.clubId,
        new Date(window.previous.start.getTime()),
        new Date(window.end.getTime()),
      )
    : [];
  return {
    clubs,
    activeClub,
    window,
    ...summarizePerformance(shots, period, defaultTimezone, window),
  };
}
