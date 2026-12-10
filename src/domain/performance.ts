import { TZDate } from "@date-fns/tz";
import {
  addDays,
  addMonths,
  addWeeks,
  format,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";
import {
  createShotAnalytics,
  type ShotAnalyticsObservation,
} from "./shot-analytics";

export const activeClubCookie = "clubcurve-active-club";

export const periods = {
  "1m": { label: "1 month", days: 30, unit: "day" },
  "3m": { label: "3 months", days: 90, unit: "week" },
  "6m": { label: "6 months", days: 180, unit: "week" },
  "1y": { label: "1 year", days: 365, unit: "month" },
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
  const days = periods[period].days;
  const end = startOfDay(addDays<TZDate>(today, 1));
  const start = startOfDay(subDays<TZDate>(end, days));
  return {
    start,
    end,
    today,
    previous: { start: startOfDay(subDays<TZDate>(start, days)), end: start },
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

type DistanceBucket = {
  carry: number | null;
  total: number | null;
  paired: number;
  shots: number;
};

export interface PerformanceBucket extends DistanceBucket {
  key: string;
  label: string;
  dates: string;
  base: number | null;
  roll: number | null;
  carryBeyondTotal: number | null;
  totalOnly: number | null;
  previous: DistanceBucket & { dates: string };
}

function addToBucket(
  bucket: ReturnType<typeof emptyBucket>,
  shot: Observation,
) {
  bucket.shots++;
  bucket.carry.add(shot.carryDistanceYards);
  bucket.total.add(shot.totalDistanceYards);
  if (shot.carryDistanceYards !== null && shot.totalDistanceYards !== null) {
    bucket.pairedCarry.add(shot.carryDistanceYards);
    bucket.pairedTotal.add(shot.totalDistanceYards);
  }
}

function distances(bucket: ReturnType<typeof emptyBucket>): DistanceBucket {
  const paired = bucket.pairedCarry.count;
  const carry = paired ? bucket.pairedCarry.value : bucket.carry.value;
  const total = paired
    ? bucket.pairedTotal.value
    : carry === null
      ? bucket.total.value
      : null;
  return {
    carry,
    total,
    paired,
    shots: bucket.shots,
  };
}

export function formatPerformanceDates(start: TZDate, end: TZDate) {
  const first = format(start, "MMM d, yyyy");
  const last = format(subDays(end, 1), "MMM d, yyyy");
  return first === last ? first : `${first} – ${last}`;
}

export function summarizePerformance(
  shots: Observation[],
  period: Period,
  timezone: string,
  window: ReturnType<typeof rollingWindow>,
) {
  const current = { ...createShotAnalytics(), shotCount: 0 };
  const previous = { ...createShotAnalytics(), shotCount: 0 };
  const { days, unit } = periods[period];
  const buckets = new Map<
    string,
    {
      label: string;
      dates: string;
      previousDates: string;
      current: ReturnType<typeof emptyBucket>;
      previous: ReturnType<typeof emptyBucket>;
    }
  >();

  for (let date = bucketStart(window.start, unit); date < window.end;) {
    const next = nextBucket(date, unit);
    const start = date < window.start ? window.start : date;
    const end = next > window.end ? window.end : next;
    buckets.set(format(date, "yyyy-MM-dd"), {
      label: format(date, unit === "month" ? "MMM yy" : "MMM d"),
      dates: formatPerformanceDates(start, end),
      previousDates: formatPerformanceDates(
        subDays(start, days),
        subDays(end, days),
      ),
      current: emptyBucket(),
      previous: emptyBucket(),
    });
    date = next;
  }

  for (const shot of shots) {
    const instant = shot.sessionStartedAtUtc;
    if (instant < window.previous.start || instant >= window.end) continue;

    const isPrevious = instant < window.start;
    const summary = isPrevious ? previous : current;
    summary.shotCount++;
    summary.add(shot);

    const local = new TZDate(instant.getTime(), timezone);
    const aligned = isPrevious ? addDays(local, days) : local;
    const key = format(bucketStart(aligned, unit), "yyyy-MM-dd");
    const bucket = buckets.get(key)!;
    addToBucket(isPrevious ? bucket.previous : bucket.current, shot);
  }

  const points: PerformanceBucket[] = [...buckets].map(([key, bucket]) => {
    const currentDistances = distances(bucket.current);
    const { carry, total } = currentDistances;
    const difference = carry !== null && total !== null ? total - carry : null;
    return {
      key,
      label: bucket.label,
      dates: bucket.dates,
      ...currentDistances,
      base: carry !== null && total !== null ? Math.min(carry, total) : carry,
      roll: difference !== null && difference > 0 ? difference : null,
      carryBeyondTotal:
        difference !== null && difference < 0 ? -difference : null,
      totalOnly: carry === null ? total : null,
      previous: { ...distances(bucket.previous), dates: bucket.previousDates },
    };
  });

  return {
    metrics: current.metrics,
    smashSources: current.smashSources,
    shotCount: current.shotCount,
    previous: {
      metrics: previous.metrics,
      smashSources: previous.smashSources,
      shotCount: previous.shotCount,
    },
    points,
  };
}

export function formatOffline(value: number): string {
  const distance = Math.abs(value).toFixed(1);
  return distance === "0.0" ? distance : `${value < 0 ? "L" : "R"} ${distance}`;
}
