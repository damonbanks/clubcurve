import { expect, it } from "vitest";
import {
  createShotAnalytics,
  deriveShotMetrics,
} from "@/domain/shot-analytics";

it("derives metrics from readings on the same shot and keeps valid zeros", () => {
  expect(
    deriveShotMetrics({
      clubPathDegrees: 0,
      faceAngleDegrees: -3,
      offlineDistanceYards: -8,
      carryDistanceYards: 100,
      totalDistanceYards: 110,
      ballSpeedMph: 120,
      clubSpeedMph: 80,
      smashFactor: 1.4,
    }),
  ).toEqual({
    absoluteOfflineDistanceYards: 8,
    rollDistanceYards: 10,
    faceToPathDegrees: -3,
    smashFactor: { value: 1.4, source: "reported" },
  });
  expect(
    deriveShotMetrics({
      clubPathDegrees: 0,
      faceAngleDegrees: 0,
      offlineDistanceYards: 0,
      carryDistanceYards: 100,
      totalDistanceYards: 100,
      ballSpeedMph: 120,
      clubSpeedMph: 80,
      smashFactor: 0,
    }),
  ).toEqual({
    absoluteOfflineDistanceYards: 0,
    rollDistanceYards: 0,
    faceToPathDegrees: 0,
    smashFactor: { value: 1.5, source: "calculated" },
  });
  expect(
    deriveShotMetrics({ carryDistanceYards: 100.3, totalDistanceYards: 100.1 })
      .rollDistanceYards,
  ).toBeCloseTo(-0.2);
});

it("leaves derived metrics unavailable when an input is missing or invalid", () => {
  expect(
    deriveShotMetrics({
      clubPathDegrees: null,
      faceAngleDegrees: -3,
      offlineDistanceYards: NaN,
      carryDistanceYards: 100,
      totalDistanceYards: -1,
      ballSpeedMph: 120,
      clubSpeedMph: 0,
      smashFactor: Infinity,
    }),
  ).toEqual({
    absoluteOfflineDistanceYards: null,
    rollDistanceYards: null,
    faceToPathDegrees: null,
    smashFactor: null,
  });
  expect(
    deriveShotMetrics({ carryDistanceYards: 100 }).rollDistanceYards,
  ).toBeNull();
  expect(deriveShotMetrics({ ballSpeedMph: 120 }).smashFactor).toBeNull();
});

it("uses sample standard deviation and counts only available observations", () => {
  const { add, metrics, smashSources } = createShotAnalytics();
  expect(metrics.carryDistanceYards.value).toBeNull();
  expect(metrics.carryDistanceYards.sampleStandardDeviation).toBeNull();

  add({
    carryDistanceYards: 100,
    offlineDistanceYards: -8,
    ballSpeedMph: 100,
    clubPathDegrees: 0,
    faceAngleDegrees: -3,
    smashFactor: 1.4,
  });
  expect(metrics.faceToPathDegrees.value).toBe(-3);
  expect(metrics.faceToPathDegrees.sampleStandardDeviation).toBeNull();

  add({
    carryDistanceYards: 120,
    offlineDistanceYards: 8,
    ballSpeedMph: 120,
    clubSpeedMph: 80,
  });
  add({ carryDistanceYards: null, clubSpeedMph: 80 });
  expect(metrics.offlineDistanceYards.value).toBe(0);
  expect(metrics.offlineDistanceYards.sampleStandardDeviation).toBeCloseTo(
    Math.sqrt(128),
  );
  expect(metrics.absoluteOfflineDistanceYards.value).toBe(8);
  expect(metrics.carryDistanceYards.sampleStandardDeviation).toBeCloseTo(
    Math.sqrt(200),
  );
  expect(metrics.ballSpeedMph.sampleStandardDeviation).toBeCloseTo(
    Math.sqrt(200),
  );
  expect(metrics.faceToPathDegrees.count).toBe(1);
  expect(metrics.smashFactor.value).toBeCloseTo(1.45);
  expect(metrics.smashFactor.count).toBe(2);
  expect(smashSources).toEqual({ reported: 1, calculated: 1 });
});
