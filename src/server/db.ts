import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseUrl } from "./config";

const globalDatabase = globalThis as typeof globalThis & {
  golfDatabase?: PrismaClient;
};

export function getDb(): PrismaClient {
  if (!globalDatabase.golfDatabase) {
    const sqlitePath = databaseUrl.replace(/^file:/, "");
    if (sqlitePath !== ":memory:")
      mkdirSync(dirname(sqlitePath), { recursive: true });
    const adapter = new PrismaBetterSqlite3({
      url: databaseUrl,
      timeout: 5000,
    });
    globalDatabase.golfDatabase = new PrismaClient({ adapter });
  }
  return globalDatabase.golfDatabase;
}

let ready: Promise<void> | undefined;
let pendingWrite: Promise<unknown> = Promise.resolve();

export function queueDbWrite<T>(write: () => Promise<T>): Promise<T> {
  // Serialize writes in this container to avoid SQLite lock inversion.
  const result = pendingWrite.then(write);
  pendingWrite = result.catch(() => undefined);
  return result;
}

export function initializeDb(): Promise<void> {
  ready ??= (async () => {
    const db = getDb();
    await db.$queryRawUnsafe("PRAGMA journal_mode = WAL");
    await db.$executeRawUnsafe("PRAGMA foreign_keys = ON");
  })().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}
