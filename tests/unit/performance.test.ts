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

it("uses local calendar dates including the current day and crossing DST", () => {
  const window = rollingWindow(
    "1m",
    timezone,
    new Date("2026-11-08T12:00:00Z"),
  );
  expect(new Date(window.start.getTime()).toISOString()).toBe(
    "2026-10-08T06:00:00.000Z",
  );
  expect(new Date(window.end.getTime()).toISOString()).toBe(
    "2026-11-09T07:00:00.000Z",
  );
  expect(
    new Date(rollingWindow("1y", timezone, now).start.getTime()).toISOString(),
  ).toBe("2025-12-07T07:00:00.000Z");
});

it("weights shots across sessions and leaves out missing observations", () => {
  const window = rollingWindow("1m", timezone, now);
  const stats = summarizePerformance(
    [
      shot("2026-11-07T06:59:59Z", 500, 500, 20),
      shot("2026-11-07T07:00:00Z", 100, 110, -10),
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
