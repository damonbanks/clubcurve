import { metricDefinitions, type ShotMetrics } from "./metrics";

const observedDefinitions = {
  carryDistanceYards: metricDefinitions.carryDistanceYards,
  totalDistanceYards: metricDefinitions.totalDistanceYards,
  offlineDistanceYards: metricDefinitions.offlineDistanceYards,
  ballSpeedMph: metricDefinitions.ballSpeedMph,
  clubPathDegrees: metricDefinitions.clubPathDegrees,
  faceAngleDegrees: metricDefinitions.faceAngleDegrees,
  attackAngleDegrees: metricDefinitions.attackAngleDegrees,
  dynamicLoftDegrees: metricDefinitions.dynamicLoftDegrees,
};

type ObservedMetric = keyof typeof observedDefinitions;
const observedKeys = Object.keys(observedDefinitions) as ObservedMetric[];

export const analyticsMetricDefinitions = {
  ...observedDefinitions,
  absoluteOfflineDistanceYards: {
    ...metricDefinitions.offlineDistanceYards,
    label: "Absolute offline distance",
    description: "Magnitude of the reported lateral distance.",
  },
  rollDistanceYards: {
    ...metricDefinitions.totalDistanceYards,
    label: "Roll distance",
    description: "Signed total distance minus carry distance for one shot.",
  },
  faceToPathDegrees: {
    ...metricDefinitions.faceAngleDegrees,
    label: "Face-to-path",
    description: "Face angle minus club path for one shot.",
  },
  smashFactor: metricDefinitions.smashFactor,
};

export type AnalyticsMetric = keyof typeof analyticsMetricDefinitions;
export type ShotAnalyticsObservation = Partial<
  Pick<ShotMetrics, ObservedMetric | "clubSpeedMph" | "smashFactor">
>;

function isFiniteNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function difference(
  first: number | null | undefined,
  second: number | null | undefined,
) {
  if (!isFiniteNumber(first) || !isFiniteNumber(second)) return null;
  const value = first - second;
  return Number.isFinite(value) ? value : null;
}

function resolveSmashFactor({
  smashFactor,
  ballSpeedMph,
  clubSpeedMph,
}: ShotAnalyticsObservation) {
  if (isFiniteNumber(smashFactor) && smashFactor > 0) {
    return { value: smashFactor, source: "reported" } as const;
  }
  if (
    !isFiniteNumber(ballSpeedMph) ||
    !isFiniteNumber(clubSpeedMph) ||
    ballSpeedMph <= 0 ||
    clubSpeedMph <= 0
  ) {
    return null;
  }
  const value = ballSpeedMph / clubSpeedMph;
  return Number.isFinite(value) && value > 0
    ? ({ value, source: "calculated" } as const)
    : null;
}

export function deriveShotMetrics(shot: ShotAnalyticsObservation) {
  const { offlineDistanceYards, carryDistanceYards, totalDistanceYards } = shot;
  return {
    absoluteOfflineDistanceYards: isFiniteNumber(offlineDistanceYards)
      ? Math.abs(offlineDistanceYards)
      : null,
    rollDistanceYards:
      isFiniteNumber(totalDistanceYards) &&
      isFiniteNumber(carryDistanceYards) &&
      totalDistanceYards >= 0 &&
      carryDistanceYards >= 0
        ? difference(totalDistanceYards, carryDistanceYards)
        : null,
    faceToPathDegrees: difference(shot.faceAngleDegrees, shot.clubPathDegrees),
    smashFactor: resolveSmashFactor(shot),
  };
}

class SampleStatistics {
  count = 0;
  private mean = 0;
  private squaredDifferences = 0;

  add(value: number | null | undefined) {
    if (!isFiniteNumber(value)) return;
    this.count++;
    const difference = value - this.mean;
    this.mean += difference / this.count;
    this.squaredDifferences += difference * (value - this.mean);
  }

  get value() {
    return this.count > 0 ? this.mean : null;
  }

  get sampleStandardDeviation() {
    return this.count > 1
      ? Math.sqrt(this.squaredDifferences / (this.count - 1))
      : null;
  }
}

const analyticsMetricKeys = Object.keys(
  analyticsMetricDefinitions,
) as AnalyticsMetric[];

export function createShotAnalytics() {
  const metrics = Object.fromEntries(
    analyticsMetricKeys.map((key) => [key, new SampleStatistics()]),
  ) as Record<AnalyticsMetric, SampleStatistics>;
  const smashSources = { reported: 0, calculated: 0 };

  return {
    metrics,
    smashSources,
    add(shot: ShotAnalyticsObservation) {
      for (const key of observedKeys) metrics[key].add(shot[key]);
      const derived = deriveShotMetrics(shot);
      metrics.absoluteOfflineDistanceYards.add(
        derived.absoluteOfflineDistanceYards,
      );
      metrics.rollDistanceYards.add(derived.rollDistanceYards);
      metrics.faceToPathDegrees.add(derived.faceToPathDegrees);
      if (derived.smashFactor) {
        metrics.smashFactor.add(derived.smashFactor.value);
        smashSources[derived.smashFactor.source]++;
      }
    },
  };
}
