import type { MetricKey, ShotMetrics } from "../domain/metrics";

export interface ImportOptions {
  confirmedZeroMetrics?: readonly MetricKey[];
}

export interface ImportIssue {
  severity: "warning" | "error";
  code: string;
  message: string;
  row?: number;
  field?: string;
  fatal?: boolean;
}

export interface UnavailableMetric {
  key: MetricKey;
  reason: string;
  canConfirmZero: boolean;
}

export interface NormalizedShot {
  sourceShotIndex: number;
  sourceRowNumber: number;
  sourceClubName: string;
  sourceClubKey: string;
  clubName: string;
  metrics: ShotMetrics;
  rawValues: Record<string, string>;
}

export interface NormalizedSession {
  sourceStartLocal: string | null;
  sourceMode: string | null;
  sessionType: string;
}

export interface NormalizedImportResult {
  sourceType: string;
  sourceName: string;
  adapterVersion: string;
  session: NormalizedSession;
  shots: NormalizedShot[];
  issues: ImportIssue[];
  unavailableMetrics: UnavailableMetric[];
  summaryRows: number;
  blankRows: number;
}

export interface ImportInput {
  bytes: Uint8Array;
  text: string;
}

export interface LaunchMonitorImporter {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  detect(input: ImportInput): boolean;
  parse(input: ImportInput, options: ImportOptions): NormalizedImportResult;
}
