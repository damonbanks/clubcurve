import { squareImporter } from "./square/adapter";
import type {
  ImportOptions,
  LaunchMonitorImporter,
  NormalizedImportResult,
} from "./types";

export const launchMonitorImporters: readonly LaunchMonitorImporter[] = [
  squareImporter,
];

export function parseImport(
  bytes: Uint8Array,
  options: ImportOptions = {},
): NormalizedImportResult | null {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }

  const input = { bytes, text };
  return (
    launchMonitorImporters
      .find((importer) => importer.detect(input))
      ?.parse(input, options) ?? null
  );
}
