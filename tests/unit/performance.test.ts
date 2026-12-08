import { expect, it } from "vitest";
import {
  formatOffline,
  rollingWindow,
  summarizePerformance,
  type Period,
} from "@/domain/performance";

const timezone = "America/Denver";
const now = new Date("2026-12-07T19:00:00Z");
function shot(
  time: string,
  carry: number | null,
  total: number | null,
  offline: number | null,
) {
  return {
    sessionStartedAtUtc: new Date(time),
    carryDistanceYards: carry,
    totalDistanceYards: total,
    offlineDistanceYards: offline,
  };
}

it("uses local midnight boundaries for fixed-length windows crossing DST", () => {
  const window = rollingWindow(
    "1m",
    timezone,
    new Date("2026-11-08T12:00:00Z"),
  );
  expect(new Date(window.start.getTime()).toISOString()).toBe(
    "2026-10-10T06:00:00.000Z",
  );
  expect(new Date(window.end.getTime()).toISOString()).toBe(
    "2026-11-09T07:00:00.000Z",
  );
  expect(window.previous.start.toISOString()).toBe(
    "2026-09-10T00:00:00.000-06:00",
  );
  expect(window.previous.end.getTime()).toBe(window.start.getTime());
});

it.each([
  ["1m", "2026-11-08", "2026-10-09"],
  ["3m", "2026-09-09", "2026-06-11"],
  ["6m", "2026-06-11", "2025-12-13"],
  ["1y", "2025-12-08", "2024-12-08"],
] as const)(
  "starts each %s window on the expected local date",
  (period, current, previous) => {
    const window = rollingWindow(period, timezone, now);
    expect(window.start.toISOString().slice(0, 10)).toBe(current);
    expect(window.previous.start.toISOString().slice(0, 10)).toBe(previous);
    expect(window.end.toISOString().slice(0, 10)).toBe("2026-12-08");
    expect(window.previous.end.getTime()).toBe(window.start.getTime());
  },
);

it("counts leap day as one day in a 365-day window", () => {
  const window = rollingWindow(
    "1y",
    timezone,
    new Date("2024-03-01T18:00:00Z"),
  );
  expect(window.start.toISOString().slice(0, 10)).toBe("2023-03-03");
  expect(window.previous.start.toISOString().slice(0, 10)).toBe("2022-03-03");
});

it("weights shots across sessions and leaves out missing observations", () => {
  const window = rollingWindow("1m", timezone, now);
  const stats = summarizePerformance(
    [
      shot("2026-11-08T06:59:59Z", 500, 500, 20),
      shot("2026-11-08T07:00:00Z", 100, 110, -10),
      shot("2026-12-07T18:00:00Z", 200, 225, 0),
      shot("2026-12-07T18:00:00Z", 220, null, 4),
      shot("2026-12-08T07:00:00Z", 500, 500, 20),
    ],
    "1m",
    timezone,
    window,
  );
  expect(stats.shotCount).toBe(3);
  expect(stats.metrics.carryDistanceYards.value).toBeCloseTo(173.3333);
  expect(stats.metrics.totalDistanceYards.value).toBe(167.5);
  expect(stats.metrics.totalDistanceYards.count).toBe(2);
  expect(formatOffline(stats.metrics.offlineDistanceYards.value!)).toBe(
    "L 2.0",
  );
  expect(formatOffline(1.49)).toBe("R 1.5");
  expect(formatOffline(-0.01)).toBe("0.0");
  expect(
    stats.points.find((point) => point.key === "2026-12-07"),
  ).toMatchObject({
    base: 200,
    roll: 25,
    carry: 200,
    total: 225,
    paired: 1,
    shots: 2,
  });
  expect(
    stats.points.find((point) => point.key === "2026-12-06"),
  ).toMatchObject({ base: null, total: null, shots: 0 });
});

it("attributes boundary shots and aligns daily comparisons without filling gaps", () => {
  const window = rollingWindow("1m", timezone, now);
  const stats = summarizePerformance(
    [
      shot("2026-10-09T05:59:59Z", 999, 999, null),
      shot("2026-10-09T06:00:00Z", 100, null, null),
      shot("2026-11-08T06:50:00Z", 140, 160, 0),
      shot("2026-11-08T06:59:59Z", 180, null, null),
      shot("2026-11-08T07:00:00Z", 150, 170, null),
      shot("2026-12-07T18:00:00Z", 160, 180, 10),
      shot("2026-12-08T07:00:00Z", 999, 999, null),
    ],
    "1m",
    timezone,
    window,
  );
  expect(stats.shotCount).toBe(2);
  expect(stats.previous.shotCount).toBe(3);
  expect(stats.metrics.carryDistanceYards.value).toBe(155);
  expect(stats.previous.metrics.carryDistanceYards.value).toBe(140);
  expect(stats.previous.metrics.totalDistanceYards.count).toBe(1);
  expect(stats.previous.metrics.offlineDistanceYards.value).toBe(0);
  expect(stats.points[0]).toMatchObject({
    dates: "Nov 8, 2026",
    carry: 150,
    previous: { dates: "Oct 9, 2026", carry: 100, total: null },
  });
  expect(stats.points.at(-1)).toMatchObject({
    dates: "Dec 7, 2026",
    carry: 160,
    previous: {
      dates: "Nov 7, 2026",
      carry: 140,
      total: 160,
      paired: 1,
      shots: 2,
    },
  });
  expect(stats.points[1]).toMatchObject({
    carry: null,
    previous: { carry: null, total: null },
  });
});

it.each([
  {
    period: "3m",
    start: "2026-06-11T06:00:00Z",
    endOfFirst: "2026-06-16T06:00:00Z",
    last: "2026-09-08T06:00:00Z",
    firstDates: "Sep 9, 2026 – Sep 13, 2026",
    firstPreviousDates: "Jun 11, 2026 – Jun 15, 2026",
    lastDates: "Dec 7, 2026",
    lastPreviousDates: "Sep 8, 2026",
  },
  {
    period: "1y",
    start: "2024-12-08T07:00:00Z",
    endOfFirst: "2025-01-01T07:00:00Z",
    last: "2025-12-01T07:00:00Z",
    firstDates: "Dec 8, 2025 – Dec 31, 2025",
    firstPreviousDates: "Dec 8, 2024 – Dec 31, 2024",
    lastDates: "Dec 1, 2026 – Dec 7, 2026",
    lastPreviousDates: "Dec 1, 2025 – Dec 7, 2025",
  },
] as const)(
  "aligns the clipped edge buckets for $period",
  ({
    period,
    start,
    endOfFirst,
    last,
    firstDates,
    firstPreviousDates,
    lastDates,
    lastPreviousDates,
  }) => {
    const { points } = summarizePerformance(
      [
        shot(start, 100, 120, null),
        shot(endOfFirst, 110, 130, null),
        shot(last, 120, 140, null),
      ],
      period,
      timezone,
      rollingWindow(period, timezone, now),
    );
    expect(points[0]).toMatchObject({
      dates: firstDates,
      previous: { dates: firstPreviousDates, carry: 100, shots: 1 },
    });
    expect(points[1].previous).toMatchObject({ carry: 110, shots: 1 });
    expect(points.at(-1)).toMatchObject({
      dates: lastDates,
      previous: { dates: lastPreviousDates, carry: 120, shots: 1 },
    });
  },
);

it("buckets by local days, Monday weeks, and months, including total shorter than carry", () => {
  const shots = [
    shot("2026-12-07T06:59:59Z", 100, 98, null), // Sunday in Denver
    shot("2026-12-07T07:00:00Z", 120, 130, null),
  ];
  const expected = {
    "1m": ["2026-12-06", "2026-12-07"],
    "3m": ["2026-11-30", "2026-12-07"],
    "6m": ["2026-11-30", "2026-12-07"],
    "1y": ["2026-12-01"],
  };
  for (const period of Object.keys(expected) as Period[]) {
    const stats = summarizePerformance(
      shots,
      period,
      timezone,
      rollingWindow(period, timezone, now),
    );
    expect(
      stats.points.filter((point) => point.shots).map((point) => point.key),
    ).toEqual(expected[period]);
    expect(stats.metrics.offlineDistanceYards.value).toBeNull();
    if (period !== "1y") {
      expect(stats.points.find((point) => point.shots)).toMatchObject({
        base: 98,
        carryBeyondTotal: 2,
      });
    }
  }
});
