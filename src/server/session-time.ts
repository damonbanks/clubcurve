import { tzOffset, tzScan } from "@date-fns/tz";
import { addDays, isValid, parse } from "date-fns";

const localFormat = "yyyy-MM-dd'T'HH:mm";

export function sessionTime(local: string, timezone: string): Date {
  const wall = parse(`${local}Z`, `${localFormat}X`, new Date(0));
  if (!isValid(wall) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) {
    throw new Error("Enter a valid session date and time.");
  }

  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("sv-SE", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    throw new Error("Enter a valid timezone such as America/Denver.");
  }

  const start = addDays(wall, -2);
  const offsets = new Set([
    tzOffset(timezone, start),
    ...tzScan(timezone, { start, end: addDays(wall, 2) }).map(
      (transition) => transition.offset,
    ),
  ]);
  // Round-tripping the possible offsets distinguishes missing and repeated wall times.
  const candidates = [...offsets]
    .map((offset) => new Date(wall.getTime() - offset * 60000))
    .filter(
      (candidate) => formatter.format(candidate).replace(" ", "T") === local,
    );
  if (candidates.length !== 1) {
    throw new Error(
      candidates.length === 0
        ? "This local time does not exist in the selected timezone. Check the date and time."
        : "This local time occurs twice in the selected timezone. Use the equivalent UTC date and time.",
    );
  }
  return candidates[0];
}

export function formatSessionTime(startedAt: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return parts.format(startedAt).replace(" ", "T");
}
