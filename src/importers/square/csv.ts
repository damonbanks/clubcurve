import Papa from "papaparse";
import type { ImportIssue } from "../types";

export interface CsvRecord {
  cells: string[];
  line: number;
}

// Papa Parse uses one record delimiter. Preserve the original line breaks inside
// quoted fields and normalize only the delimiters between records.
function normalizeRecordSeparators(text: string): string {
  const parts: string[] = [];
  let quoted = false;
  let fieldStart = 0;
  let offset = 0;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        index += 1;
      } else if (char === '"') {
        quoted = false;
      }
      continue;
    }

    if (char === '"' && fieldStart >= 0) {
      // Treat optional whitespace before an opening quote as CSV padding.
      if (index > fieldStart) {
        parts.push(text.slice(offset, fieldStart));
        offset = index;
      }
      quoted = true;
      fieldStart = -1;
    } else if (char === "\r") {
      parts.push(text.slice(offset, index), "\n");
      if (text[index + 1] === "\n") index += 1;
      offset = index + 1;
      fieldStart = offset;
    } else if (char === "," || char === "\n") {
      fieldStart = index + 1;
    } else if (char !== " " && char !== "\t") {
      fieldStart = -1;
    }
  }

  return parts.length ? parts.join("") + text.slice(offset) : text;
}

export function readSquareCsv(text: string): {
  records: CsvRecord[];
  issues: ImportIssue[];
} {
  const normalized = normalizeRecordSeparators(text);
  const records: CsvRecord[] = [];
  const issues: ImportIssue[] = [];
  let line = 1;
  let cursor = 0;

  Papa.parse<string[]>(normalized, {
    delimiter: ",",
    newline: "\n",
    skipEmptyLines: false,
    dynamicTyping: false,
    step(result) {
      for (const error of result.errors) {
        issues.push({
          severity: "error",
          code: "invalid_csv_quoting",
          message: `CSV quoting could not be read on line ${line}. ${error.message} Export the file again before importing.`,
          row: line,
          fatal: true,
        });
      }

      const nextCursor = result.meta.cursor;
      if (nextCursor > cursor || result.data.some((cell) => cell !== "")) {
        records.push({ cells: result.data, line });
      }
      line +=
        normalized.slice(cursor, nextCursor).match(/\r\n|\r|\n/g)?.length ?? 0;
      cursor = nextCursor;
    },
  });

  return { records, issues };
}
