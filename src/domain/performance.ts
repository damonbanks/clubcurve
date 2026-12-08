import { TZDate } from "@date-fns/tz";
import {
  addDays,
  addMonths,
  addWeeks,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  createShotAnalytics,
  type ShotAnalyticsObservation,
} from "./shot-analytics";

export const periods = {
  "1m": { label: "1 month", months: 1, unit: "day" },
  "3m": { label: "3 months", months: 3, unit: "week" },
  "6m": { label: "6 months", months: 6, unit: "week" },
  "1y": { label: "1 year", months: 12, unit: "month" },
} as const;

export type Period = keyof typeof periods;

export function isPeriod(value: unknown): value is Period {
  return typeof value === "string" && Object.hasOwn(periods, value);
}

export function rollingWindow(
  period: Period,
  timezone: string,
  now = new Date(),
) {
  const today = startOfDay(new TZDate(now.getTime(), timezone));
  return {
    start: subMonths(today, periods[period].months),
    end: addDays(today, 1),
    today,
  };
}

function bucketStart(date: TZDate, unit: (typeof periods)[Period]["unit"]) {
  if (unit === "week") return startOfWeek(date, { weekStartsOn: 1 });
  if (unit === "month") return startOfMonth(date);
  return startOfDay(date);
}

function nextBucket(date: TZDate, unit: (typeof periods)[Period]["unit"]) {
  if (unit === "week") return addWeeks(date, 1);
  if (unit === "month") return addMonths(date, 1);
  return addDays(date, 1);
}

type Observation = ShotAnalyticsObservation & {
  carryDistanceYards: number | null;
  totalDistanceYards: number | null;
  offlineDistanceYards: number | null;
  sessionStartedAtUtc: Date;
};

class Average {
  sum = 0;
  count = 0;
  add(value: number | null) {
    if (value === null) return;
    this.sum += value;
    this.count++;
  }
  get value() {
    return this.count ? this.sum / this.count : null;
  }
}

function emptyBucket() {
  return {
    carry: new Average(),
    total: new Average(),
    pairedCarry: new Average(),
    pairedTotal: new Average(),
    shots: 0,
  };
}

export interface PerformanceBucket {
  key: string;
  label: string;
  carry: number | null;
  total: number | null;
  base: number | null;
  roll: number | null;
  carryBeyondTotal: number | null;
  totalOnly: number | null;
  paired: number;
  shots: number;
}

export function summarizePerformance(
  shots: Observation[],
  period: Period,
  timezone: string,
  window: ReturnType<typeof rollingWindow>,
) {
  const analytics = createShotAnalytics();
  const unit = periods[period].unit;
  const buckets = new Map<
    string,
    { label: string; data: ReturnType<typeof emptyBucket> }
  >();
  for (
    let date = bucketStart(window.start, unit);
    date < window.end;
    date = nextBucket(date, unit)
  ) {
    buckets.set(format(date, "yyyy-MM-dd"), {
      label: format(date, unit === "month" ? "MMM yy" : "MMM d"),
      data: emptyBucket(),
    });
  }

  let shotCount = 0;
  for (const shot of shots) {
    if (
      shot.sessionStartedAtUtc < window.start ||
      shot.sessionStartedAtUtc >= window.end
    )
      continue;
    shotCount++;
    analytics.add(shot);
    const local = new TZDate(shot.sessionStartedAtUtc.getTime(), timezone);
    const bucket = buckets.get(
      format(bucketStart(local, unit), "yyyy-MM-dd"),
    )!.data;
    bucket.shots++;
    bucket.carry.add(shot.carryDistanceYards);
    bucket.total.add(shot.totalDistanceYards);
    if (shot.carryDistanceYards !== null && shot.totalDistanceYards !== null) {
      bucket.pairedCarry.add(shot.carryDistanceYards);
      bucket.pairedTotal.add(shot.totalDistanceYards);
    }
  }

  const points: PerformanceBucket[] = [...buckets].map(
    ([key, { label, data }]) => {
      const paired = data.pairedCarry.count;
      const carry = paired ? data.pairedCarry.value : data.carry.value;
      const total = paired ? data.pairedTotal.value : data.total.value;
      const base =
        paired && carry !== null && total !== null
          ? Math.min(carry, total)
          : carry;
      return {
        key,
        label,
        base,
        carry,
        total: paired || carry === null ? total : null,
        roll:
          paired && carry !== null && total !== null && total > carry
            ? total - carry
            : null,
        carryBeyondTotal:
          paired && carry !== null && total !== null && carry > total
            ? carry - total
            : null,
        totalOnly: carry === null ? total : null,
        paired,
        shots: data.shots,
      };
    },
  );
  return {
    metrics: analytics.metrics,
    smashSources: analytics.smashSources,
    points,
    shotCount,
  };
}

export function formatOffline(value: number): string {
  const distance = Math.abs(value).toFixed(1);
  return distance === "0.0" ? distance : `${value < 0 ? "L" : "R"} ${distance}`;
}
