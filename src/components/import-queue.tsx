"use client";

import { MissingMeasurement } from "./missing-measurement";

import { Card } from "./ui/card";

import Link from "next/link";
import { useRef, useState, type DragEvent } from "react";
import type {
  ImportFailure,
  ImportOptions,
  ImportPreview,
  ImportReport,
  PreviewIssue,
} from "../domain/import-api";
import { formatMetric, metricDefinitions } from "../domain/metrics";

type QueueStatus =
  "queued" | "previewing" | "ready" | "importing" | "complete" | "failed";

interface QueueItem {
  id: number;
  file: File;
  status: QueueStatus;
  options: ImportOptions;
  dirty?: boolean;
  preview?: ImportPreview;
  report?: ImportReport;
  error?: string;
}

const stateLabels: Record<QueueStatus, string> = {
  queued: "Queued",
  previewing: "Checking file…",
  ready: "Ready to review",
  importing: "Importing…",
  complete: "Complete",
  failed: "Needs attention",
};

const timezones = [
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Chicago",
  "America/New_York",
  "America/Anchorage",
  "Pacific/Honolulu",
  "Europe/London",
  "UTC",
];

const fileLimit = 5 * 1024 * 1024;

function previewOptions(
  preview: ImportPreview,
  options: ImportOptions,
): ImportOptions {
  return {
    ...options,
    startedAtLocal: preview.session.sourceStartLocal ?? undefined,
    timezone: preview.session.timezone,
    location: preview.session.location,
    notes: preview.session.notes,
    acceptRowErrors: false,
    acceptPossibleDuplicate: false,
    overwriteConflicts: false,
  };
}

async function submitFile<T>(
  endpoint: string,
  file: File,
  options: ImportOptions,
): Promise<T | ImportFailure> {
  const body = new FormData();
  body.set("file", file);
  body.set("options", JSON.stringify(options));
  const response = await fetch(endpoint, { body, method: "POST" });
  const payload: unknown = await response.json().catch(() => null);
  if (
    payload &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload as ImportFailure;
  }
  if (!response.ok || !payload || typeof payload !== "object") {
    return { error: "The server could not process this file. Try again." };
  }
  return payload as T;
}

export function ImportQueue() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [activeId, setActiveId] = useState<number>();
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const nextId = useRef(0);
  const previewQueue = useRef(Promise.resolve());
  const picker = useRef<HTMLInputElement>(null);
  const active = items.find((item) => item.id === activeId);

  function updateItem(id: number, change: Partial<QueueItem>) {
    setItems((previous) =>
      previous.map((item) => (item.id === id ? { ...item, ...change } : item)),
    );
  }

  function requestPreview(item: QueueItem) {
    updateItem(item.id, { status: "queued", error: undefined });
    previewQueue.current = previewQueue.current.then(async () => {
      updateItem(item.id, { status: "previewing" });
      try {
        const result = await submitFile<ImportPreview>(
          "/api/imports/preview",
          item.file,
          item.options,
        );
        if ("error" in result) {
          updateItem(item.id, {
            status: "failed",
            error: result.error,
            ...(result.preview
              ? {
                  preview: result.preview,
                  options: previewOptions(result.preview, item.options),
                }
              : {}),
          });
        } else {
          updateItem(item.id, {
            status: "ready",
            preview: result,
            options: previewOptions(result, item.options),
            dirty: false,
          });
        }
      } catch {
        updateItem(item.id, {
          status: "failed",
          error: "The server could not be reached. Try again.",
        });
      }
    });
  }

  function addFiles(files: FileList | File[] | null) {
    if (!files?.length) return;

    const entries = Array.from(files, (file): QueueItem => {
      const error =
        file.size > fileLimit ? "Choose a CSV file under 5 MiB." : undefined;
      return {
        id: ++nextId.current,
        file,
        status: error ? "failed" : "queued",
        options: {},
        error,
      };
    });
    setItems((previous) => [...previous, ...entries]);
    setActiveId((previous) => previous ?? entries[0].id);
    for (const entry of entries) {
      if (!entry.error) requestPreview(entry);
    }
  }

  function dropFiles(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    dragDepth.current = 0;
    addFiles(event.dataTransfer.files);
  }

  function removeFile(item: QueueItem) {
    const next = items.filter(({ id }) => id !== item.id);
    setItems(next);
    if (activeId === item.id) setActiveId(next[0]?.id);
  }

  async function commitImport(item: QueueItem) {
    updateItem(item.id, { status: "importing", error: undefined });
    try {
      const result = await submitFile<ImportReport>(
        "/api/imports/commit",
        item.file,
        item.options,
      );
      if ("error" in result) {
        const refreshed = result.preview
          ? {
              preview: result.preview,
              options: previewOptions(result.preview, item.options),
              dirty: false,
            }
          : {};
        updateItem(item.id, {
          status: "ready",
          error: result.error,
          ...refreshed,
        });
      } else {
        updateItem(item.id, { status: "complete", report: result });
      }
    } catch {
      updateItem(item.id, {
        status: "ready",
        error: "The server could not be reached. Try importing again.",
      });
    }
  }

  return (
    <>
      <div
        className={dragging ? "card dropzone dropzone-active" : "card dropzone"}
        onDragOver={(event) => event.preventDefault()}
        onDragEnter={(event) => {
          if (!Array.from(event.dataTransfer.types).includes("Files")) return;
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={dropFiles}
      >
        <div>
          <h2>Add CSV files</h2>
          <p>
            Drag files here or choose them from your device. Up to 5 MiB per
            file.
          </p>
        </div>
        <label htmlFor="import-files" className="sr-only">
          Square Golf CSV files
        </label>
        <input
          ref={picker}
          id="import-files"
          type="file"
          accept=".csv,text/csv"
          multiple
          hidden
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          className="button button-primary"
          onClick={() => picker.current?.click()}
        >
          Choose files
        </button>
      </div>

      {items.length > 0 && (
        <div className="import-layout">
          <section
            className="card import-file-list"
            aria-labelledby="file-list-heading"
          >
            <h2 id="file-list-heading">Files</h2>
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={
                      item.id === activeId
                        ? "queue-item queue-item-active"
                        : "queue-item"
                    }
                    aria-current={item.id === activeId ? "true" : undefined}
                    onClick={() => setActiveId(item.id)}
                  >
                    <strong>{item.file.name}</strong>
                    <span>{stateLabels[item.status]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {active && (
            <Card
              as="section"
              className="import-preview"
              aria-label="Import review"
            >
              <div className="section-heading import-preview-heading">
                <div>
                  <h2>{active.report ? "Import complete" : "Review import"}</h2>
                  <p>{active.file.name}</p>
                </div>
                {active.status !== "importing" &&
                  active.status !== "previewing" && (
                    <button
                      type="button"
                      className="button button-small"
                      onClick={() => removeFile(active)}
                    >
                      Remove
                    </button>
                  )}
              </div>

              {active.error && (
                <p className="notice notice-error" role="alert">
                  {active.error}
                </p>
              )}
              {(active.status === "queued" ||
                active.status === "previewing") && (
                <p className="notice" role="status">
                  {stateLabels[active.status]}
                </p>
              )}
              {active.report ? (
                <ReportView report={active.report} />
              ) : active.preview ? (
                <PreviewView
                  key={active.id}
                  item={active}
                  preview={active.preview}
                  onOptions={(options, refresh = false) =>
                    updateItem(active.id, {
                      options: { ...active.options, ...options },
                      dirty: active.dirty || refresh,
                      error: undefined,
                    })
                  }
                  onRefresh={() => requestPreview(active)}
                  onCommit={() => void commitImport(active)}
                />
              ) : active.status === "failed" &&
                active.file.size <= fileLimit ? (
                <button
                  type="button"
                  className="button"
                  onClick={() => requestPreview(active)}
                >
                  Retry preview
                </button>
              ) : null}
            </Card>
          )}
        </div>
      )}
    </>
  );
}

function PreviewView({
  item,
  preview,
  onOptions,
  onRefresh,
  onCommit,
}: {
  item: QueueItem;
  preview: ImportPreview;
  onOptions: (options: Partial<ImportOptions>, refresh?: boolean) => void;
  onRefresh: () => void;
  onCommit: () => void;
}) {
  const { options } = item;
  const prior = preview.existingImport;
  const busy =
    item.status === "previewing" ||
    item.status === "queued" ||
    item.status === "importing";
  const fatal = preview.issues.some(
    (issue) => issue.severity === "error" && issue.fatal,
  );
  const rowErrors = preview.issues.some(
    (issue) => issue.severity === "error" && !issue.fatal,
  );
  const zeroMetrics = options.confirmedZeroMetrics ?? [];
  const requiresReview =
    !prior &&
    ((preview.possibleDuplicate && !options.acceptPossibleDuplicate) ||
      (preview.conflicts.length > 0 && !options.overwriteConflicts) ||
      (rowErrors && !options.acceptRowErrors));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onCommit();
      }}
      className="review-form"
    >
      <div className="preview-overview">
        <span>
          {preview.sourceName}
          {preview.session.sourceMode ? ` · ${preview.session.sourceMode}` : ""}
        </span>
        <strong>
          {preview.shotCount} {preview.shotCount === 1 ? "shot" : "shots"}
        </strong>
        <span>
          {preview.summaryRows} summary{" "}
          {preview.summaryRows === 1 ? "row" : "rows"} ignored
        </span>
      </div>
      {prior && (
        <p className="notice">
          This file already belongs to{" "}
          <Link href={`/sessions/${prior.sessionId}`}>an imported session</Link>
          . Re-uploading it uses the saved date and club choices.
        </p>
      )}

      <fieldset disabled={busy || Boolean(prior)} className="review-fieldset">
        <legend>Session details</legend>
        <div className="field-grid">
          <label className="field">
            <span>Local date and time</span>
            <input
              type="datetime-local"
              value={options.startedAtLocal ?? ""}
              onChange={(event) =>
                onOptions(
                  { startedAtLocal: event.target.value || undefined },
                  true,
                )
              }
              required
            />
          </label>
          <label className="field">
            <span>Timezone</span>
            <input
              list="import-timezones"
              placeholder="America/Denver"
              value={options.timezone ?? ""}
              onChange={(event) =>
                onOptions({ timezone: event.target.value }, true)
              }
              required
            />
            <datalist id="import-timezones">
              {timezones.map((timezone) => (
                <option key={timezone} value={timezone} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>
              Location <small>Optional</small>
            </span>
            <input
              value={options.location ?? ""}
              onChange={(event) =>
                onOptions({ location: event.target.value || null })
              }
            />
          </label>
          <label className="field">
            <span>
              Notes <small>Optional</small>
            </span>
            <input
              value={options.notes ?? ""}
              onChange={(event) =>
                onOptions({ notes: event.target.value || null })
              }
            />
          </label>
        </div>
      </fieldset>

      {preview.clubs.length > 0 && (
        <fieldset disabled={busy || Boolean(prior)} className="review-fieldset">
          <legend>Clubs</legend>
          <div className="club-mappings">
            {preview.clubs.map((club) => {
              const matchingClub = club.choices.find(
                (choice) => choice.id === club.suggestedClubId,
              );
              return (
                <label className="field mapping-field" key={club.sourceClubKey}>
                  <span>
                    {club.name}{" "}
                    <small>
                      {club.shotCount} {club.shotCount === 1 ? "shot" : "shots"}
                    </small>
                  </span>
                  <select
                    value={options.clubMappings?.[club.sourceClubKey] ?? ""}
                    aria-label={`Club mapping for ${club.name}`}
                    onChange={(event) => {
                      const value = event.target.value;
                      const clubMappings = { ...options.clubMappings };
                      if (value === "") delete clubMappings[club.sourceClubKey];
                      else clubMappings[club.sourceClubKey] = value;
                      onOptions({ clubMappings }, true);
                    }}
                  >
                    <option value="">
                      {matchingClub
                        ? `Automatic · use ${matchingClub.name}`
                        : "Automatic · create club"}
                    </option>
                    <option value="new">Create a new physical club</option>
                    {club.choices.map((choice) => (
                      <option key={choice.id} value={choice.id}>
                        Use {choice.name}
                        {club.choices.filter(({ name }) => name === choice.name)
                          .length > 1
                          ? ` (${choice.id.slice(0, 8)})`
                          : ""}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <details
        className="details-panel"
        open={
          preview.unavailableMetrics.length > 0 ||
          zeroMetrics.length > 0 ||
          undefined
        }
      >
        <summary>Metrics · {preview.availableMetrics.length} available</summary>
        {preview.availableMetrics.length > 0 && (
          <ul className="chip-list" aria-label="Available measurements">
            {preview.availableMetrics.map((key) => (
              <li className="chip" key={key}>
                {metricDefinitions[key].label}
              </li>
            ))}
          </ul>
        )}
        {preview.unavailableMetrics.length > 0 && (
          <>
            <h3>Unavailable measurements</h3>
            <ul className="unavailable-list">
              {preview.unavailableMetrics.map((metric) => (
                <li key={metric.key}>
                  <div>
                    <strong>{metricDefinitions[metric.key].label}</strong>
                    <p>{metric.reason}</p>
                  </div>
                  {metric.canConfirmZero && !prior && (
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        disabled={busy}
                        checked={zeroMetrics.includes(metric.key)}
                        onChange={(event) =>
                          onOptions(
                            {
                              confirmedZeroMetrics: event.target.checked
                                ? [...zeroMetrics, metric.key]
                                : zeroMetrics.filter(
                                    (key) => key !== metric.key,
                                  ),
                            },
                            true,
                          )
                        }
                      />
                      <span>Use reported zeros</span>
                    </label>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
        {!prior &&
          zeroMetrics.some(
            (key) =>
              !preview.unavailableMetrics.some((metric) => metric.key === key),
          ) && (
            <>
              <h3>Confirmed zero measurements</h3>
              <ul className="unavailable-list">
                {zeroMetrics
                  .filter(
                    (key) =>
                      !preview.unavailableMetrics.some(
                        (metric) => metric.key === key,
                      ),
                  )
                  .map((key) => (
                    <li key={key}>
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          disabled={busy}
                          checked
                          onChange={() =>
                            onOptions(
                              {
                                confirmedZeroMetrics: zeroMetrics.filter(
                                  (metric) => metric !== key,
                                ),
                              },
                              true,
                            )
                          }
                        />
                        <span>
                          Use reported zeros for {metricDefinitions[key].label}
                        </span>
                      </label>
                    </li>
                  ))}
              </ul>
            </>
          )}
      </details>

      <IssueList issues={preview.issues} />
      {!prior && preview.conflicts.length > 0 && (
        <div className="notice notice-warning">
          <strong>
            {preview.conflicts.length} existing{" "}
            {preview.conflicts.length === 1 ? "shot has" : "shots have"}{" "}
            different data
          </strong>
          <ul className="issue-list">
            {preview.conflicts.map((conflict) => (
              <li key={conflict.sourceRowNumber}>
                {conflict.clubName}, source index {conflict.sourceShotIndex} ·
                CSV row {conflict.sourceRowNumber}
                {conflict.differences && conflict.differences.length > 0 && (
                  <ul>
                    {conflict.differences.map((difference) => (
                      <li key={difference.key}>
                        {metricDefinitions[difference.key].label}:{" "}
                        {difference.current === null ? (
                          <MissingMeasurement />
                        ) : (
                          formatMetric(difference.key, difference.current)
                        )}{" "}
                        →{" "}
                        {difference.incoming === null ? (
                          <MissingMeasurement />
                        ) : (
                          formatMetric(difference.key, difference.incoming)
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <label className="checkbox-row">
            <input
              type="checkbox"
              disabled={busy}
              checked={Boolean(options.overwriteConflicts)}
              onChange={(event) =>
                onOptions({ overwriteConflicts: event.target.checked })
              }
            />
            <span>Overwrite the listed shots with the new values.</span>
          </label>
        </div>
      )}
      {!prior && preview.possibleDuplicate && (
        <label className="notice notice-warning checkbox-row">
          <input
            type="checkbox"
            disabled={busy}
            checked={Boolean(options.acceptPossibleDuplicate)}
            onChange={(event) =>
              onOptions({ acceptPossibleDuplicate: event.target.checked })
            }
          />
          <span>
            A session from this monitor already starts at this time. Import this
            file anyway.
          </span>
        </label>
      )}
      {!prior && rowErrors && !fatal && (
        <label className="notice notice-warning checkbox-row">
          <input
            type="checkbox"
            disabled={busy}
            checked={Boolean(options.acceptRowErrors)}
            onChange={(event) =>
              onOptions({ acceptRowErrors: event.target.checked })
            }
          />
          <span>Import the valid shots and skip the invalid rows.</span>
        </label>
      )}
      {item.dirty && (
        <p className="notice" role="status">
          Refresh the preview to review the effect of your changes.
        </p>
      )}
      <div className="form-actions">
        {!prior && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={onRefresh}
          >
            Refresh preview
          </button>
        )}
        <button
          type="submit"
          className="button button-primary"
          disabled={
            busy ||
            item.dirty ||
            (!prior && (fatal || requiresReview || preview.shotCount === 0))
          }
        >
          {item.status === "importing"
            ? "Importing…"
            : prior
              ? "Re-import file"
              : "Import session"}
        </button>
      </div>
    </form>
  );
}

function IssueList({ issues }: { issues: PreviewIssue[] }) {
  if (issues.length === 0) return null;
  return (
    <details
      className="details-panel"
      open={issues.some((issue) => issue.severity === "error") || undefined}
    >
      <summary>Import issues · {issues.length}</summary>
      <ul className="issue-list">
        {issues.map((issue, index) => (
          <li key={`${issue.code}-${issue.row ?? "file"}-${index}`}>
            <strong>
              {issue.severity === "error" ? "Error" : "Warning"}
              {issue.row === undefined ? "" : ` · CSV row ${issue.row}`}
            </strong>
            <p>{issue.message}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}

function ReportView({ report }: { report: ImportReport }) {
  return (
    <div className="report" role="status">
      <dl className="report-counts">
        <div>
          <dt>Added</dt>
          <dd>{report.added}</dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>{report.updated}</dd>
        </div>
        <div>
          <dt>Unchanged</dt>
          <dd>{report.unchanged}</dd>
        </div>
      </dl>
      <p className="report-summary">
        {report.shotCount} {report.shotCount === 1 ? "shot" : "shots"} reviewed
        · {report.summaryRows} summary rows ignored · {report.warningCount}{" "}
        warnings · {report.errorCount} errors
      </p>
      <IssueList issues={report.issues} />
      <Link
        className="button button-primary"
        href={`/sessions/${report.sessionId}`}
      >
        View session
      </Link>
    </div>
  );
}
