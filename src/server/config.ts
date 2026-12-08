import { resolve } from "node:path";

export const dataDirectory = resolve(
  /*turbopackIgnore: true*/ process.env.DATA_DIRECTORY ?? "data",
);
export const databaseUrl =
  process.env.DATABASE_URL ?? `file:${resolve(dataDirectory, "db/golf.db")}`;
export const defaultTimezone = process.env.APP_TIMEZONE ?? "America/Denver";
