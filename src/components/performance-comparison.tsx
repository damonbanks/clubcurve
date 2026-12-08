import { formatOffline } from "@/domain/performance";
import {
  analyticsMetricDefinitions,
  type AnalyticsMetric,
} from "@/domain/shot-analytics";
import { MissingMeasurement } from "./missing-measurement";

export function formatPerformanceMetric(
  key: AnalyticsMetric,
  value: number,
  signed = false,
) {
  const { unit, maximumFractionDigits } = analyticsMetricDefinitions[key];
  const fixed = value.toFixed(maximumFractionDigits);
  const rounded = Number(fixed);
  const formatted = rounded === 0 ? (0).toFixed(maximumFractionDigits) : fixed;
  const amount = signed && rounded > 0 ? `+${formatted}` : formatted;
  if (unit === "°") return `${amount}°`;
  return unit ? `${amount} ${unit}` : amount;
}

export function PerformanceComparison({
  metric,
  current,
  previous,
  measured,
  shotCount,
  directional,
  smashSources,
}: {
  metric: AnalyticsMetric;
  current: number | null;
  previous: number | null;
  measured: number;
  shotCount: number;
  directional?: boolean;
  smashSources?: { reported: number; calculated: number };
}) {
  const change =
    current === null || previous === null ? null : current - previous;
  return (
    <div className="performance-comparison">
      <span>
        Previous{" "}
        <strong>
          {previous === null ? (
            <MissingMeasurement />
          ) : directional ? (
            `${formatOffline(previous)} yd`
          ) : (
            formatPerformanceMetric(metric, previous)
          )}
        </strong>
      </span>
      <span className="performance-measured">
        {measured} of {shotCount} {shotCount === 1 ? "shot" : "shots"} measured
      </span>
      {smashSources && measured > 0 && (
        <span className="performance-measured">
          {smashSources.reported} reported · {smashSources.calculated}{" "}
          calculated
        </span>
      )}
      <span>
        Change{" "}
        <strong>
          {change === null ? (
            <MissingMeasurement />
          ) : directional ? (
            `${formatOffline(change)} yd`
          ) : (
            formatPerformanceMetric(metric, change, true)
          )}
        </strong>
      </span>
    </div>
  );
}
