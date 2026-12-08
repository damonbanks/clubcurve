import { emptyShotMetrics } from "../../domain/metrics";
import type {
  ImportIssue,
  LaunchMonitorImporter,
  NormalizedShot,
} from "../types";
import { normalizeSquareClubName } from "./clubs";
import { readSquareCsv, type CsvRecord } from "./csv";
import { readSquareMetadata } from "./metadata";
import {
  normalizeSquareMetrics,
  squareMetricColumn,
  type SquareMetricColumn,
} from "./metrics";

function normalizedHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

function isBlank(record: CsvRecord): boolean {
  return record.cells.every((cell) => cell.trim() === "");
}

function isShotHeader({ cells }: CsvRecord): boolean {
  const labels = cells.map(normalizedHeader);
  return (
    labels.includes("club") &&
    labels.includes("index") &&
    cells.some((cell, index) => squareMetricColumn(cell, index) !== null)
  );
}

function shotIndex(source: string | undefined): number | null {
  if (!source || !/^\d+$/.test(source.trim())) return null;
  const index = Number(source.trim());
  return index <= 2_147_483_647 ? index : null;
}

function validateHeader(
  header: CsvRecord,
  columns: SquareMetricColumn[],
  issues: ImportIssue[],
): void {
  const names = header.cells.map(normalizedHeader);
  const metricKeys = columns.map(({ rule }) => rule.key);
  if (
    names.includes("") ||
    new Set(names).size !== names.length ||
    new Set(metricKeys).size !== metricKeys.length
  ) {
    issues.push({
      severity: "error",
      code: "invalid_shot_header",
      message: `The shot header on line ${header.line} contains a blank or duplicate column. Check the header before importing.`,
      row: header.line,
      fatal: true,
    });
  }
}

export const squareImporter: LaunchMonitorImporter = {
  id: "square",
  name: "Square Golf",
  version: "1.1.0",

  detect({ text }) {
    // A header can appear anywhere after the metadata, with optional quoting.
    return text.split(/\r\n|\r|\n/).some((line) => {
      const cells = line
        .split(",")
        .map((cell) => cell.trim().replace(/^"|"$/g, ""));
      const labels = cells.map(normalizedHeader);
      return (
        (labels.includes("dates") && labels.includes("place")) ||
        (labels.includes("club") &&
          labels.includes("index") &&
          cells.some(
            (cell, position) => squareMetricColumn(cell, position) !== null,
          ))
      );
    });
  },

  parse({ text }, options) {
    const { records, issues } = readSquareCsv(text);
    const headerPosition = records.findIndex(isShotHeader);
    const header = records[headerPosition];
    const session = readSquareMetadata(
      header ? records.slice(0, headerPosition) : records,
      issues,
    );
    const shots: NormalizedShot[] = [];
    const validRecords: CsvRecord[] = [];
    let summaryRows = 0;
    let columns: SquareMetricColumn[] = [];

    if (!header) {
      issues.push({
        severity: "error",
        code: "missing_shot_header",
        message:
          "The Square Golf shot header is missing. Re-export the CSV with Club, Index, and measurement columns.",
        fatal: true,
      });
    } else {
      columns = header.cells
        .map(squareMetricColumn)
        .filter((column): column is SquareMetricColumn => column !== null);
      validateHeader(header, columns, issues);
      const clubPosition = header.cells.findIndex(
        (cell) => normalizedHeader(cell) === "club",
      );
      const indexPosition = header.cells.findIndex(
        (cell) => normalizedHeader(cell) === "index",
      );

      for (const record of records.slice(headerPosition + 1)) {
        if (isBlank(record)) continue;

        const sourceClubName = record.cells[clubPosition];
        const rawIndex = record.cells[indexPosition];
        if (/^(average|deviation)$/i.test(rawIndex?.trim() ?? "")) {
          summaryRows += 1;
          continue;
        }

        const sourceShotIndex = shotIndex(rawIndex);
        if (
          record.cells.length > header.cells.length ||
          !sourceClubName?.trim() ||
          sourceShotIndex === null
        ) {
          issues.push({
            severity: "error",
            code: "malformed_shot",
            message: `Line ${record.line} is not a valid shot row. Check its club, shot index, and column count.`,
            row: record.line,
          });
          continue;
        }

        const { key, name } = normalizeSquareClubName(sourceClubName);
        const rawValues = Object.fromEntries(
          record.cells.map((value, position) => [
            header.cells[position],
            value,
          ]),
        );
        validRecords.push(record);
        shots.push({
          sourceShotIndex,
          sourceRowNumber: record.line,
          sourceClubName,
          sourceClubKey: key,
          clubName: name,
          metrics: emptyShotMetrics(),
          rawValues,
        });
      }

      if (!shots.length) {
        issues.push({
          severity: "error",
          code: "missing_shots",
          message: "The Square Golf export has no valid shot rows to import.",
          fatal: true,
        });
      }
    }

    return {
      sourceType: this.id,
      sourceName: this.name,
      adapterVersion: this.version,
      session,
      shots,
      issues,
      unavailableMetrics: normalizeSquareMetrics(
        columns,
        validRecords,
        shots,
        options,
        issues,
      ),
      summaryRows,
      blankRows: records.filter(isBlank).length,
    };
  },
};
