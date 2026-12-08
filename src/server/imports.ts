import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, rm, writeFile, stat } from "node:fs/promises";
import { join } from "node:path";
import type {
  ImportOptions,
  ImportPreview,
  ImportReport,
} from "@/domain/import-api";
import { metricKeys } from "@/domain/metrics";
import { Prisma, type Shot } from "@/generated/prisma/client";
import { parseImport } from "@/importers/registry";
import type { NormalizedShot } from "@/importers/types";
import { dataDirectory, defaultTimezone } from "./config";
import { getDb, initializeDb } from "./db";
import { findImportReceipt, type ImportReceipt } from "./import-receipts";
import { ImportRequestError, type ImportRequest } from "./import-request";
import { logger } from "./logger";
import { formatSessionTime, sessionTime } from "./session-time";

type Database = Prisma.TransactionClient;
type Club = { id: string; name: string };

function hashBytes(bytes: Uint8Array) {
  return createHash("sha256").update(bytes).digest("hex");
}

function replayReport({ report }: ImportReceipt): ImportReport {
  return { ...report, added: 0, updated: 0, unchanged: report.shotCount };
}

function shotKey(clubId: string, index: number): string {
  return `${clubId}:${index}`;
}

function changedMeasurements(shot: NormalizedShot, row: Shot) {
  return metricKeys
    .filter((key) => shot.metrics[key] !== row[key])
    .map((key) => ({ key, current: row[key], incoming: shot.metrics[key] }));
}

async function prepareImport(
  db: Database,
  request: ImportRequest,
  fileHash: string,
  receipt: ImportReceipt | null,
) {
  const existingImport = receipt ? replayReport(receipt) : null;
  const options = receipt?.options ?? request.options;
  const parsed = parseImport(request.bytes, options);
  if (!parsed)
    throw new ImportRequestError(
      "This file is not a supported Square Golf CSV export.",
      422,
    );
  const existingSession = existingImport
    ? await db.shot.findFirst({
        where: { sessionId: existingImport.sessionId },
      })
    : null;
  const timezone =
    existingSession?.sourceTimezone ?? options.timezone ?? defaultTimezone;
  const wallTime = existingSession
    ? formatSessionTime(existingSession.sessionStartedAtUtc, timezone)
    : (options.startedAtLocal ?? parsed.session.sourceStartLocal);
  const issues = [...parsed.issues];
  let startedAt: Date | null = null;
  try {
    startedAt = wallTime ? sessionTime(wallTime, timezone) : null;
  } catch (error) {
    issues.push({
      severity: "error",
      code: "session_time",
      message: (error as Error).message,
      fatal: true,
    });
  }
  if (!wallTime) {
    issues.push({
      severity: "error",
      code: "session_time_missing",
      message: "Enter the session date and time.",
      fatal: true,
    });
  }

  const storedClubs = await db.shot.findMany({
    select: { clubId: true, clubName: true },
    distinct: ["clubId"],
    orderBy: [{ clubName: "asc" }, { clubId: "asc" }],
  });
  const choices = storedClubs.map(({ clubId, clubName }) => ({
    id: clubId,
    name: clubName,
  }));
  const clubsById = new Map(choices.map((choice) => [choice.id, choice]));

  const shotsByClubKey = new Map<string, NormalizedShot[]>();
  for (const shot of parsed.shots) {
    const group = shotsByClubKey.get(shot.sourceClubKey) ?? [];
    group.push(shot);
    shotsByClubKey.set(shot.sourceClubKey, group);
  }
  const priorMappings = await db.shot.findMany({
    where: {
      sourceType: parsed.sourceType,
      sourceClubKey: { in: [...shotsByClubKey.keys()] },
    },
    select: { sourceClubKey: true, clubId: true },
    orderBy: [{ importedAt: "desc" }, { id: "desc" }],
  });
  const lastMapping = new Map<string, string>();
  for (const row of priorMappings) {
    if (!lastMapping.has(row.sourceClubKey))
      lastMapping.set(row.sourceClubKey, row.clubId);
  }
  const resolvedClubs = new Map<string, Club>();
  const clubs: ImportPreview["clubs"] = [];
  for (const [key, shots] of shotsByClubKey) {
    const name = shots[0].clubName;
    const explicit = Object.hasOwn(options.clubMappings ?? {}, key)
      ? options.clubMappings?.[key]
      : undefined;
    const latestId = lastMapping.get(key);
    const nameMatches = choices.filter(
      (club) =>
        club.name.toLocaleLowerCase("en-US") ===
        name.toLocaleLowerCase("en-US"),
    );
    const suggestedClubId =
      latestId ?? (nameMatches.length === 1 ? nameMatches[0].id : null);
    const selected =
      explicit === "new"
        ? undefined
        : clubsById.get(explicit ?? suggestedClubId ?? "");
    if (
      (explicit && explicit !== "new" && !selected) ||
      (!explicit && !suggestedClubId && nameMatches.length > 1)
    ) {
      issues.push({
        severity: "error",
        code: "club_mapping",
        message: `Choose a club mapping for ${name}.`,
        fatal: true,
      });
    }
    clubs.push({
      sourceClubKey: key,
      name,
      shotCount: shots.length,
      suggestedClubId: receipt && selected ? selected.id : suggestedClubId,
      choices,
    });
    resolvedClubs.set(key, selected ?? { id: randomUUID(), name });
  }

  const dayRows = startedAt
    ? await db.shot.findMany({ where: { sessionStartedAtUtc: startedAt } })
    : [];
  const previousShots = new Map(
    dayRows.map((row) => [shotKey(row.clubId, row.sourceShotIndex), row]),
  );
  const conflicts: ImportPreview["conflicts"] = [];
  const seen = new Set<string>();
  const overlappingSessions = new Map<string, Shot>();
  const rows = parsed.shots.map((shot) => {
    const club = resolvedClubs.get(shot.sourceClubKey)!;
    const key = shotKey(club.id, shot.sourceShotIndex);
    if (seen.has(key)) {
      issues.push({
        severity: "error",
        code: "duplicate_shot_in_file",
        row: shot.sourceRowNumber,
        fatal: true,
        message: `Two rows are mapped to ${club.name} at shot index ${shot.sourceShotIndex}.`,
      });
    }
    seen.add(key);
    const existing = previousShots.get(key);
    const differences = existing ? changedMeasurements(shot, existing) : [];
    if (existing) overlappingSessions.set(existing.sessionId, existing);
    if (differences.length > 0) {
      conflicts.push({
        sourceRowNumber: shot.sourceRowNumber,
        clubName: club.name,
        sourceShotIndex: shot.sourceShotIndex,
        differences,
      });
    }
    return { shot, club, existing, changed: differences.length > 0 };
  });
  if (overlappingSessions.size > 1) {
    issues.push({
      severity: "error",
      code: "multiple_sessions",
      fatal: true,
      message:
        "This file overlaps multiple saved sessions. Check its timestamp and club mappings.",
    });
  }

  const preview: ImportPreview = {
    fileHash,
    sourceType: parsed.sourceType,
    sourceName: parsed.sourceName,
    session: {
      sourceStartLocal: wallTime,
      timezone,
      sourceMode: parsed.session.sourceMode,
      location: existingSession?.location ?? options.location ?? null,
      notes: existingSession?.notes ?? options.notes ?? null,
    },
    clubs,
    availableMetrics: metricKeys.filter((key) =>
      parsed.shots.some((shot) => shot.metrics[key] !== null),
    ),
    unavailableMetrics: parsed.unavailableMetrics,
    shotCount: parsed.shots.length,
    summaryRows: parsed.summaryRows,
    issues,
    conflicts: existingImport ? [] : conflicts,
    possibleDuplicate:
      !existingImport &&
      dayRows.some((row) => row.sourceType === parsed.sourceType),
    existingImport,
  };
  return {
    parsed,
    startedAt,
    preview,
    rows,
    matchingSession: overlappingSessions.values().next().value as
      Shot | undefined,
  };
}

async function archiveFile(bytes: Uint8Array, hash: string) {
  const directory = join(dataDirectory, "imports");
  await mkdir(directory, { recursive: true, mode: 0o750 });
  const finalPath = join(directory, `${hash}.csv`);
  try {
    await stat(finalPath);
    return;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const temporaryPath = join(directory, `.${hash}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryPath, bytes, {
      flag: "wx",
      mode: 0o640,
      flush: true,
    });
    await rename(temporaryPath, finalPath);
  } finally {
    await rm(temporaryPath, { force: true });
  }
}

export async function previewImport(
  request: ImportRequest,
): Promise<ImportPreview> {
  await initializeDb();
  const db = getDb();
  const fileHash = hashBytes(request.bytes);
  return (
    await prepareImport(
      db,
      request,
      fileHash,
      await findImportReceipt(db, fileHash),
    )
  ).preview;
}

type CommitResult =
  | { status: 200; report: ImportReport }
  | { status: 409 | 422; error: string; preview: ImportPreview };

let pendingCommit: Promise<unknown> = Promise.resolve();

export function commitImport(request: ImportRequest): Promise<CommitResult> {
  // A single write queue avoids SQLite lock inversion and makes club resolution
  // and receipt checks observe the preceding import inside the same container.
  const result = pendingCommit.then(() => persistImport(request));
  pendingCommit = result.catch(() => undefined);
  return result;
}

async function persistImport(request: ImportRequest): Promise<CommitResult> {
  await initializeDb();
  const db = getDb();
  const fileHash = hashBytes(request.bytes);
  const existing = await findImportReceipt(db, fileHash);
  if (existing) return { status: 200, report: replayReport(existing) };

  return db.$transaction(
    async (tx): Promise<CommitResult> => {
      const replay = await findImportReceipt(tx, fileHash);
      if (replay) return { status: 200, report: replayReport(replay) };
      const { startedAt, preview, rows, parsed, matchingSession } =
        await prepareImport(tx, request, fileHash, null);
      const { options } = request;
      const errorCount = preview.issues.filter(
        (issue) => issue.severity === "error",
      ).length;
      if (
        !startedAt ||
        !rows.length ||
        preview.issues.some((issue) => issue.fatal) ||
        (errorCount && !options.acceptRowErrors)
      ) {
        return {
          status: 422,
          error: "Review the import issues before continuing.",
          preview,
        };
      }
      if (
        (preview.possibleDuplicate && !options.acceptPossibleDuplicate) ||
        (preview.conflicts.length && !options.overwriteConflicts)
      ) {
        return {
          status: 409,
          error:
            "Review the possible duplicate session and any changed values before continuing.",
          preview,
        };
      }

      await archiveFile(request.bytes, fileHash);
      const sessionId = matchingSession?.sessionId ?? randomUUID();
      const freshRows: Prisma.ShotCreateManyInput[] = [];
      let updated = 0;
      const importedAt = new Date();
      for (const { shot, club, existing: priorRow, changed } of rows) {
        if (priorRow) {
          if (changed) {
            await tx.shot.update({
              where: { id: priorRow.id },
              data: {
                ...shot.metrics,
                latestSource: {
                  fileHash,
                  adapterVersion: parsed.adapterVersion,
                  sourceRowNumber: shot.sourceRowNumber,
                  rawValues: shot.rawValues,
                },
              },
            });
            updated++;
          }
          continue;
        }
        freshRows.push({
          id: randomUUID(),
          sessionId,
          sessionStartedAtUtc: startedAt,
          importedAt,
          sourceTimezone: matchingSession
            ? matchingSession.sourceTimezone
            : preview.session.timezone,
          sessionType: matchingSession
            ? matchingSession.sessionType
            : parsed.session.sessionType,
          sourceMode: matchingSession
            ? matchingSession.sourceMode
            : preview.session.sourceMode,
          location: matchingSession
            ? matchingSession.location
            : preview.session.location,
          notes: matchingSession
            ? matchingSession.notes
            : preview.session.notes,
          sourceType: parsed.sourceType,
          sourceName: matchingSession?.sourceName ?? parsed.sourceName,
          clubId: club.id,
          clubName: club.name,
          sourceClubKey: shot.sourceClubKey,
          sourceClubName: shot.sourceClubName,
          sourceShotIndex: shot.sourceShotIndex,
          sourceRowNumber: shot.sourceRowNumber,
          ...shot.metrics,
          fileHash,
          originalFilename: request.filename,
          adapterVersion: parsed.adapterVersion,
          rawValues: shot.rawValues,
        });
      }
      const report: ImportReport = {
        sessionId,
        sourceName: parsed.sourceName,
        filename: request.filename,
        shotCount: rows.length,
        added: freshRows.length,
        updated,
        unchanged: rows.length - freshRows.length - updated,
        summaryRows: parsed.summaryRows,
        warningCount: preview.issues.length - errorCount,
        errorCount,
        issues: preview.issues,
      };
      const savedOptions: ImportOptions = {
        ...options,
        clubMappings: Object.fromEntries(
          rows.map(({ shot, club }) => [shot.sourceClubKey, club.id]),
        ),
      };
      const receipt = JSON.parse(
        JSON.stringify({ fileHash, report, options: savedOptions }),
      ) as Prisma.InputJsonObject;
      if (freshRows.length) {
        freshRows[0].importReceipts = [receipt];
        await tx.shot.createMany({ data: freshRows });
      } else {
        const anchor = rows[0].existing!;
        const receipts = Array.isArray(anchor.importReceipts)
          ? anchor.importReceipts
          : [];
        await tx.shot.update({
          where: { id: anchor.id },
          data: {
            importReceipts: [...receipts, receipt] as Prisma.InputJsonArray,
          },
        });
      }
      logger.info(
        {
          sessionId,
          added: report.added,
          updated,
          unchanged: report.unchanged,
          warningCount: report.warningCount,
          errorCount,
        },
        "Import committed",
      );
      return { status: 200, report };
    },
    { timeout: 30000 },
  );
}
