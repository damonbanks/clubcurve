// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ImportQueue } from "../../src/components/import-queue";
import type { ImportPreview, ImportReport } from "../../src/domain/import-api";

const report: ImportReport = {
  sessionId: "practice-session",
  filename: "range.csv",
  sourceName: "Square Golf",
  shotCount: 60,
  added: 60,
  updated: 0,
  unchanged: 0,
  summaryRows: 10,
  warningCount: 0,
  errorCount: 0,
  issues: [],
};

const preview: ImportPreview = {
  fileHash: "example-sha256",
  sourceType: "square",
  sourceName: "Square Golf",
  session: {
    sourceStartLocal: "2026-12-04T20:08",
    timezone: "America/Denver",
    sourceMode: "Driving Ranges",
    location: null,
    notes: null,
  },
  shotCount: 60,
  summaryRows: 10,
  clubs: [
    {
      sourceClubKey: "7 iron",
      name: "7 Iron",
      shotCount: 16,
      suggestedClubId: null,
      choices: [],
    },
  ],
  availableMetrics: ["carryDistanceYards"],
  unavailableMetrics: [
    { key: "clubSpeedMph", reason: "No club speed was reported." },
    {
      key: "clubPathDegrees",
      reason: "All shots report zero.",
      canConfirmZero: true,
    },
  ],
  issues: [],
  conflicts: [],
  possibleDuplicate: false,
  existingImport: null,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("import queue", () => {
  it("previews a file before confirming it and shows the completed report", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(Response.json(preview))
      .mockResolvedValueOnce(Response.json(report));
    vi.stubGlobal("fetch", request);
    const user = userEvent.setup();
    render(<ImportQueue />);

    await user.upload(
      screen.getByLabelText("Square Golf CSV files"),
      new File(["example"], "range.csv", { type: "text/csv" }),
    );

    expect(await screen.findByText("60 shots")).toBeVisible();
    expect(screen.getByLabelText("Timezone")).toHaveValue("America/Denver");
    expect(screen.getByLabelText("Club mapping for 7 Iron")).toHaveDisplayValue(
      "Automatic · create club",
    );
    expect(screen.getByText("No club speed was reported.")).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Import session" }));

    expect(
      await screen.findByRole("heading", { name: "Import complete" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "View session" })).toHaveAttribute(
      "href",
      "/sessions/practice-session",
    );
    expect(request.mock.calls.map(([url]) => url)).toEqual([
      "/api/imports/preview",
      "/api/imports/commit",
    ]);
  });

  it("reviews changed overlap measurements before enabling an overwrite", async () => {
    const request = vi.fn().mockResolvedValueOnce(
      Response.json({
        ...preview,
        possibleDuplicate: true,
        conflicts: [
          {
            sourceRowNumber: 4,
            clubName: "7 Iron",
            sourceShotIndex: 0,
            differences: [
              { key: "carryDistanceYards", current: 145, incoming: 151 },
            ],
          },
        ],
      } satisfies ImportPreview),
    );
    vi.stubGlobal("fetch", request);
    const user = userEvent.setup();
    render(<ImportQueue />);

    await user.upload(
      screen.getByLabelText("Square Golf CSV files"),
      new File(["overlap"], "overlap.csv", { type: "text/csv" }),
    );

    const commit = await screen.findByRole("button", {
      name: "Import session",
    });
    expect(screen.getByText(/145 yd.*151 yd/)).toBeVisible();
    expect(commit).toBeDisabled();

    await user.click(
      screen.getByRole("checkbox", { name: /overwrite the listed shots/i }),
    );
    expect(commit).toBeDisabled();
    await user.click(
      screen.getByRole("checkbox", { name: /already starts at this time/i }),
    );
    expect(commit).toBeEnabled();
  });

  it("allows a repeat file to return the saved session and unchanged counts", async () => {
    const replay = { ...report, added: 0, unchanged: 60 };
    const request = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          ...preview,
          existingImport: replay,
        } satisfies ImportPreview),
      )
      .mockResolvedValueOnce(Response.json(replay));
    vi.stubGlobal("fetch", request);
    const user = userEvent.setup();
    render(<ImportQueue />);

    await user.upload(
      screen.getByLabelText("Square Golf CSV files"),
      new File(["example"], "renamed.csv", { type: "text/csv" }),
    );

    expect(
      await screen.findByRole("link", { name: "an imported session" }),
    ).toBeVisible();
    expect(screen.getByLabelText("Timezone")).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Re-import file" }));
    const results = await screen.findByRole("status");
    expect(within(results).getByText("Unchanged")).toBeVisible();
    expect(within(results).getByText("60")).toBeVisible();
  });
});
