import type { ImportIssue, NormalizedSession } from "../types";
import type { CsvRecord } from "./csv";

const months = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

function parseSquareDate(value: string): string | null {
  const parts =
    /^(\d{1,2}):(\d{2})\s+(\d{1,2})\s+([a-z]{3})\.?\s+(\d{4})$/i.exec(
      value.trim(),
    );
  if (!parts) return null;

  const [, hours, minutes, day, month, year] = parts;
  const monthIndex = months.indexOf(month.toLowerCase());
  if (
    monthIndex < 0 ||
    Number(hours) > 23 ||
    Number(minutes) > 59 ||
    Number(day) < 1
  )
    return null;

  // UTC validates the calendar date without applying the server's time zone.
  const date = new Date(0);
  date.setUTCFullYear(Number(year), monthIndex + 1, 0);
  if (Number(day) > date.getUTCDate() || Number(year) < 1) return null;

  const pad = (value: string | number) => String(value).padStart(2, "0");
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}T${pad(hours)}:${minutes}`;
}

export function readSquareMetadata(
  records: CsvRecord[],
  issues: ImportIssue[],
): NormalizedSession {
  let sourceStartLocal: string | null = null;
  let sourceMode: string | null = null;
  let dateLine: number | undefined;

  for (const { cells, line } of records) {
    for (let index = 0; index + 1 < cells.length; index += 1) {
      const label = cells[index].trim().toLowerCase();
      if (label === "dates") {
        sourceStartLocal = parseSquareDate(cells[index + 1]);
        dateLine = line;
        index += 1;
      } else if (label === "place") {
        sourceMode = cells[index + 1].trim() || null;
        index += 1;
      }
    }
  }

  if (!sourceStartLocal) {
    issues.push({
      severity: "warning",
      code: "missing_session_start",
      message: "Enter the session date and time before importing.",
      row: dateLine,
      field: "Dates",
    });
  }

  return {
    sourceStartLocal,
    sourceMode,
    sessionType: /^driving\s*ranges?$/i.test(sourceMode ?? "")
      ? "driving_range"
      : "practice",
  };
}
