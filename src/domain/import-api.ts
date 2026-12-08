import type { MetricKey } from "./metrics";

export interface ImportOptions {
  startedAtLocal?: string;
  timezone?: string;
  location?: string | null;
  notes?: string | null;
  clubMappings?: Record<string, string>;
  confirmedZeroMetrics?: MetricKey[];
  acceptRowErrors?: boolean;
  acceptPossibleDuplicate?: boolean;
  overwriteConflicts?: boolean;
}

export interface ImportReport {
  sessionId: string;
  sourceName: string;
  filename: string;
  shotCount: number;
  added: number;
  updated: number;
  unchanged: number;
  summaryRows: number;
  warningCount: number;
  errorCount: number;
  issues: PreviewIssue[];
}

export interface PreviewIssue {
  severity: "warning" | "error";
  code: string;
  message: string;
  row?: number;
  field?: string;
  fatal?: boolean;
}

export interface ImportPreview {
  fileHash: string;
  sourceType: string;
  sourceName: string;
  session: {
    sourceStartLocal: string | null;
    timezone: string;
    sourceMode: string | null;
    location: string | null;
    notes: string | null;
  };
  clubs: {
    sourceClubKey: string;
    name: string;
    shotCount: number;
    suggestedClubId: string | null;
    choices: { id: string; name: string }[];
  }[];
  availableMetrics: MetricKey[];
  unavailableMetrics: {
    key: MetricKey;
    reason: string;
    canConfirmZero?: boolean;
  }[];
  shotCount: number;
  summaryRows: number;
  issues: PreviewIssue[];
  conflicts: {
    sourceRowNumber: number;
    clubName: string;
    sourceShotIndex: number;
    differences?: {
      key: MetricKey;
      current: number | null;
      incoming: number | null;
    }[];
  }[];
  possibleDuplicate: boolean;
  existingImport: ImportReport | null;
}

export interface ImportFailure {
  error: string;
  preview?: ImportPreview;
}
