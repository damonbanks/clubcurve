import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ImportOptions } from "@/domain/import-api";
import { sessionTime } from "@/server/session-time";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`Redirected to ${path}`);
  },
}));

const header =
  "Club,Index,Ball Speed(mph),Launch Direction,Launch Angle,Spin Rate,Spin Axis,Back Spin,Side Spin,Apex(yd),Carry(yd),Total(yd),Offline(yd),Landing Angle,Club Path,Face Angle,Attack Angle,Dynamic Loft,ImpactHorizontal,ImpactVertical,ClubSpeed,SmashFactor";

function request({
  day = "1",
  club = "7 Iron",
  carry = "150.0",
  filename = "session.csv",
  options = {},
  includeNewClub = false,
}: {
  day?: string;
  club?: string;
  carry?: string;
  filename?: string;
  options?: ImportOptions;
  includeNewClub?: boolean;
} = {}) {
  const shot = (label: string, value: string) =>
    `${label},0,113.1,L1.7,13.0,3910,0.0,3910,0,61.0,${value},182.0,L4.5,34.7,L0.0,L0.0,0.0,0.0,0.0,0.0,0.0,0.0`;
  const lines = [
    `Dates,20:08 ${day} Dec. 2026,Place,Driving Ranges\r`,
    "",
    header,
    shot(club, carry),
  ];
  if (includeNewClub) lines.push(shot("Utility Iron", "130.1"));
  return {
    bytes: new TextEncoder().encode(lines.join("\n")),
    filename,
    options,
  };
}

describe("Square import persistence", () => {
  let dir: string;
  let imports: typeof import("@/server/imports");
  let db: typeof import("@/server/db");
  let sessions: typeof import("@/server/sessions");

  beforeAll(async () => {
    dir = await mkdtemp(
      join(
        process.platform === "darwin" ? "/tmp" : tmpdir(),
        "golf-integration-",
      ),
    );
    const database = join(dir, "db", "test.db");
    await mkdir(join(dir, "db"));
    const env = {
      ...process.env,
      RUST_LOG: "info",
      DATABASE_URL: `file:${database}`,
      DATA_DIRECTORY: dir,
    };
    process.env.DATABASE_URL = env.DATABASE_URL;
    process.env.DATA_DIRECTORY = dir;
    execFileSync("node_modules/.bin/prisma", ["migrate", "deploy"], {
      env,
      stdio: "ignore",
    });
    imports = await import("@/server/imports");
    db = await import("@/server/db");
    sessions = await import("@/server/sessions");
  });

  afterAll(async () => {
    if (db) await db.getDb().$disconnect();
    if (dir) await rm(dir, { recursive: true, force: true });
    delete process.env.DATABASE_URL;
    delete process.env.DATA_DIRECTORY;
  });

  it("keeps preview read-only, replays exact bytes and resolves overlapping keys explicitly", async () => {
    const first = request({ includeNewClub: true });
    const preview = await imports.previewImport(first);
    expect(preview.shotCount).toBe(2);
    expect(await db.getDb().shot.count()).toBe(0);

    const results = await Promise.all([
      imports.commitImport(first),
      imports.commitImport({ ...first, filename: "renamed.csv" }),
    ]);
    expect(results).toMatchObject([
      { status: 200, report: { added: 2, unchanged: 0 } },
      { status: 200, report: { added: 0, updated: 0, unchanged: 2 } },
    ]);
    const before = await db.getDb().shot.findMany({ orderBy: { id: "asc" } });
    expect(before).toHaveLength(2);
    const archiveName = (await readdir(join(dir, "imports")))[0];
    expect(await readFile(join(dir, "imports", archiveName))).toEqual(
      Buffer.from(first.bytes),
    );
    const sameReceipt = await imports.commitImport({
      ...first,
      options: { startedAtLocal: "2026-12-02T16:30" },
    });
    expect(sameReceipt).toMatchObject({
      status: 200,
      report: { added: 0, updated: 0, unchanged: 2 },
    });
    expect(await db.getDb().shot.findMany({ orderBy: { id: "asc" } })).toEqual(
      before,
    );

    const overlap = request({ carry: "155.0" });
    expect((await imports.previewImport(overlap)).conflicts).toMatchObject([
      {
        sourceShotIndex: 0,
        differences: [
          { key: "carryDistanceYards", current: 150, incoming: 155 },
        ],
      },
    ]);
    expect(await imports.commitImport(overlap)).toMatchObject({ status: 409 });
    const approved = {
      ...overlap,
      options: { acceptPossibleDuplicate: true, overwriteConflicts: true },
    };
    expect(await imports.commitImport(approved)).toMatchObject({
      status: 200,
      report: { added: 0, updated: 1 },
    });
    expect(await imports.commitImport(approved)).toMatchObject({
      status: 200,
      report: { updated: 0, unchanged: 1 },
    });
    expect(await imports.commitImport(first)).toMatchObject({
      status: 200,
      report: { updated: 0, unchanged: 2 },
    });
    expect(
      await db.getDb().shot.findFirst({ where: { clubName: "7 Iron" } }),
    ).toMatchObject({ carryDistanceYards: 155 });

    const next = await imports.commitImport(
      request({ day: "2", includeNewClub: true, club: "Driver" }),
    );
    expect(next).toMatchObject({ status: 200, report: { added: 2 } });
    const saved = await sessions.listSessions();
    expect(saved).toHaveLength(2);
    expect(saved[0].clubs.map((club) => club.name)).toEqual([
      "Driver",
      "Utility Iron",
    ]);
    const utility = saved[1].clubs.find((club) => club.name === "Utility Iron");
    expect(saved[0].clubs).toContainEqual(utility);
    expect((await sessions.getSession(saved[1].id))?.shotCount).toBe(2);
  });

  it("keeps rows intact after an archive error or a SQLite write failure", async () => {
    const directory = join(dir, "imports");
    await rm(directory, { recursive: true });
    await writeFile(directory, "simulate unavailable archive directory");
    const initialCount = await db.getDb().shot.count();
    await expect(imports.commitImport(request({ day: "3" }))).rejects.toThrow();
    expect(await db.getDb().shot.count()).toBe(initialCount);

    await rm(directory);
    await db.getDb()
      .$executeRawUnsafe(`CREATE TRIGGER force_failure BEFORE INSERT ON "Shot"
      WHEN NEW."clubName" = 'Utility Iron'
      BEGIN SELECT RAISE(ABORT, 'integration-test failure'); END`);
    const incoming = request({ day: "3", includeNewClub: true });
    await expect(imports.commitImport(incoming)).rejects.toThrow();
    expect(await db.getDb().shot.count()).toBe(initialCount);
    await db.getDb().$executeRawUnsafe("DROP TRIGGER force_failure");
    expect(await imports.commitImport(incoming)).toMatchObject({
      status: 200,
      report: { added: 2 },
    });
    expect(await readdir(directory)).toHaveLength(1);
  });

  it("compares shots from the selected club across two adjacent windows", async () => {
    const { getPerformance } = await import("@/server/performance");
    for (const [date, carry] of [
      ["2026-10-08", "190"],
      ["2026-10-09", "140"],
      ["2026-11-08", "150"],
    ]) {
      expect(
        await imports.commitImport(
          request({
            club: "Comparison Iron",
            carry,
            includeNewClub: true,
            options: { startedAtLocal: `${date}T00:00` },
          }),
        ),
      ).toMatchObject({ status: 200 });
    }
    const club = await db.getDb().shot.findFirstOrThrow({
      where: { clubName: "Comparison Iron" },
      select: { clubId: true },
    });
    vi.setSystemTime(new Date("2026-12-07T19:00:00Z"));
    try {
      const performance = await getPerformance("1m", club.clubId);
      expect(performance.activeClub?.clubName).toBe("Comparison Iron");
      expect(performance.shotCount).toBe(1);
      expect(performance.previous.shotCount).toBe(1);
      expect(performance.metrics.carryDistanceYards.value).toBe(150);
      expect(performance.previous.metrics.carryDistanceYards.value).toBe(140);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reads saved Square club measurements using the effective import's confirmations", async () => {
    const { readPerformanceShots } = await import("@/server/performance");
    const delivery = (rows: string[], options: ImportOptions = {}) => ({
      bytes: new TextEncoder().encode(
        [
          "Dates,20:08 4 Dec. 2026,Place,Range",
          "Club,Index,Ball Speed(mph),Club Path,Face Angle,Attack Angle,Dynamic Loft",
          ...rows,
        ].join("\n"),
      ),
      filename: "club-data.csv",
      options,
    });
    const original = delivery(
      ["7 Iron,0,100,L0.0,R0.0,0,0", "7 Iron,1,110,R0.0,L3.0,-5,21"],
      { confirmedZeroMetrics: ["clubPathDegrees"] },
    );
    expect((await imports.previewImport(original)).issues).toContainEqual(
      expect.objectContaining({
        code: "club_delivery_placeholder",
        message: expect.stringContaining("1 shot"),
      }),
    );
    const result = await imports.commitImport(original);
    if (!("report" in result))
      throw new Error("Expected the import to succeed");
    const store = db.getDb().shot;
    const [first, second] = await store.findMany({
      where: { sessionId: result.report.sessionId },
      orderBy: { sourceShotIndex: "asc" },
    });
    expect(first).toMatchObject({
      clubPathDegrees: 0,
      faceAngleDegrees: null,
      rawValues: { "Face Angle": "R0.0" },
    });

    const legacyZeros = {
      clubPathDegrees: 0,
      faceAngleDegrees: 0,
      attackAngleDegrees: 0,
      dynamicLoftDegrees: 0,
    };
    await store.update({ where: { id: first.id }, data: legacyZeros });
    await store.update({
      where: { id: second.id },
      data: { clubPathDegrees: null },
    });
    const observations = async () =>
      readPerformanceShots(
        first.clubId,
        new Date("2026-12-05T00:00:00Z"),
        new Date("2026-12-06T00:00:00Z"),
      );
    expect(
      (await observations()).find((shot) => shot.ballSpeedMph === 100),
    ).toMatchObject({ clubPathDegrees: 0, faceAngleDegrees: null });
    expect(
      (await observations()).find((shot) => shot.ballSpeedMph === 110),
    ).toMatchObject({ clubPathDegrees: 0, faceAngleDegrees: -3 });

    const overwrite = delivery(
      ["7 Iron,0,100,R2.0,L1.0,-3,20", "7 Iron,1,110,L0.0,R0.0,0,0"],
      { acceptPossibleDuplicate: true, overwriteConflicts: true },
    );
    expect(await imports.commitImport(overwrite)).toMatchObject({
      status: 200,
      report: { updated: 2 },
    });
    await store.update({ where: { id: second.id }, data: legacyZeros });
    expect(await observations()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ballSpeedMph: 100,
          clubPathDegrees: 2,
          faceAngleDegrees: -1,
        }),
        expect.objectContaining({
          ballSpeedMph: 110,
          clubPathDegrees: null,
          faceAngleDegrees: null,
          attackAngleDegrees: null,
          dynamicLoftDegrees: null,
        }),
      ]),
    );
    expect(await store.findUnique({ where: { id: second.id } })).toMatchObject(
      legacyZeros,
    );
  });
  it("deletes only the selected session and allows its archived CSV to be re-imported", async () => {
    const removed = request({ day: "20", club: "Deletion Iron", carry: "140" });
    const kept = request({ day: "21", club: "Deletion Iron", carry: "160" });
    const first = await imports.commitImport(removed);
    const second = await imports.commitImport(kept);
    if (!("report" in first) || !("report" in second))
      throw new Error("Expected both imports to succeed");

    const removedId = first.report.sessionId;
    const keptId = second.report.sessionId;
    const store = db.getDb().shot;
    const keptRows = await store.findMany({ where: { sessionId: keptId } });
    const { readPerformanceShots } = await import("@/server/performance");
    const observations = () =>
      readPerformanceShots(
        keptRows[0].clubId,
        new Date("2026-12-20T00:00:00Z"),
        new Date("2026-12-23T00:00:00Z"),
      );
    expect(await observations()).toHaveLength(2);
    await expect(sessions.deleteSession("")).rejects.toThrow(
      "A session ID is required",
    );
    expect(await sessions.deleteSession(removedId)).toEqual({ count: 1 });
    expect(await sessions.deleteSession(removedId)).toEqual({ count: 0 });
    expect(await sessions.getSession(removedId)).toBeNull();
    expect((await sessions.listSessions()).map(({ id }) => id)).not.toContain(
      removedId,
    );
    expect(await store.findMany({ where: { sessionId: keptId } })).toEqual(
      keptRows,
    );
    expect(await observations()).toMatchObject([{ carryDistanceYards: 160 }]);

    const hash = createHash("sha256").update(removed.bytes).digest("hex");
    expect(await readFile(join(dir, "imports", `${hash}.csv`))).toEqual(
      Buffer.from(removed.bytes),
    );
    expect((await imports.previewImport(removed)).existingImport).toBeNull();
    const restored = await imports.commitImport(removed);
    expect(restored).toMatchObject({ status: 200, report: { added: 1 } });
    if (!("report" in restored))
      throw new Error("Expected re-import to succeed");
    expect(restored.report.sessionId).not.toBe(removedId);
    expect(await observations()).toHaveLength(2);
  });

  it("reports a failed deletion and can safely retry the action", async () => {
    const imported = await imports.commitImport(
      request({ day: "22", includeNewClub: true }),
    );
    if (!("report" in imported)) throw new Error("Expected import to succeed");
    const { sessionId } = imported.report;
    const client = db.getDb();
    const { confirmSessionDeletion } =
      await import("@/app/sessions/[sessionId]/actions");

    await client.$executeRaw`
      CREATE TEMP TRIGGER reject_test_deletion BEFORE DELETE ON "Shot"
      WHEN OLD."sourceClubName" = 'Utility Iron'
      BEGIN SELECT RAISE(ABORT, 'Test deletion failure'); END
    `;
    try {
      await expect(confirmSessionDeletion(sessionId)).resolves.toContain(
        "Please try again",
      );
      expect(await sessions.getSession(sessionId)).toMatchObject({
        shotCount: 2,
      });
    } finally {
      await client.$executeRaw`DROP TRIGGER reject_test_deletion`;
    }
    await expect(confirmSessionDeletion(sessionId)).rejects.toThrow(
      "Redirected to /sessions",
    );
    expect(await sessions.getSession(sessionId)).toBeNull();
    await expect(confirmSessionDeletion(sessionId)).rejects.toThrow(
      "Redirected to /sessions",
    );
  });
});

describe("session time", () => {
  it("converts Denver time to UTC and detects missing or ambiguous times", () => {
    expect(
      sessionTime("2026-12-04T20:08", "America/Denver").toISOString(),
    ).toBe("2026-12-05T03:08:00.000Z");
    expect(() => sessionTime("2026-03-08T02:30", "America/Denver")).toThrow(
      "does not exist",
    );
    expect(() => sessionTime("2026-11-01T01:30", "America/Denver")).toThrow(
      "occurs twice",
    );
  });
});
