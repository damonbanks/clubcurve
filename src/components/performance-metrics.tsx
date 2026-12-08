import { Card } from "@/components/ui/card";
import type { summarizePerformance } from "@/domain/performance";
import {
  analyticsMetricDefinitions,
  type AnalyticsMetric,
} from "@/domain/shot-analytics";

type SummaryRow = {
  key: AnalyticsMetric;
  label: string;
  deviation?: true;
};

const groups: readonly {
  id: string;
  title: string;
  rows: readonly SummaryRow[];
}[] = [
  {
    id: "accuracy-and-consistency",
    title: "Accuracy and consistency",
    rows: [
      { key: "absoluteOfflineDistanceYards", label: "Average miss distance" },
      {
        key: "offlineDistanceYards",
        label: "Lateral standard deviation",
        deviation: true,
      },
      {
        key: "carryDistanceYards",
        label: "Carry standard deviation",
        deviation: true,
      },
      { key: "rollDistanceYards", label: "Average roll" },
      { key: "ballSpeedMph", label: "Average ball speed" },
      {
        key: "ballSpeedMph",
        label: "Ball speed standard deviation",
        deviation: true,
      },
    ],
  },
  {
    id: "club-delivery",
    title: "Club delivery",
    rows: [
      { key: "clubPathDegrees", label: "Average club path" },
      {
        key: "clubPathDegrees",
        label: "Club path standard deviation",
        deviation: true,
      },
      { key: "faceAngleDegrees", label: "Average face angle" },
      { key: "faceToPathDegrees", label: "Average face-to-path" },
      {
        key: "faceToPathDegrees",
        label: "Face-to-path standard deviation",
        deviation: true,
      },
      { key: "attackAngleDegrees", label: "Average attack angle" },
      { key: "dynamicLoftDegrees", label: "Average dynamic loft" },
      { key: "smashFactor", label: "Average smash factor" },
    ],
  },
];

function formatValue(key: AnalyticsMetric, value: number | null) {
  if (value === null) return "Unavailable";
  const { unit, maximumFractionDigits } = analyticsMetricDefinitions[key];
  const formatted = value.toFixed(maximumFractionDigits);
  if (unit === "°") return `${formatted}°`;
  return unit ? `${formatted} ${unit}` : formatted;
}

export function PerformanceMetrics({
  metrics,
  shotCount,
  smashSources,
}: Pick<
  ReturnType<typeof summarizePerformance>,
  "metrics" | "shotCount" | "smashSources"
>) {
  return (
    <div className="performance-details">
      {groups.map(({ id, title, rows }) => (
        <Card
          key={id}
          as="section"
          aria-labelledby={id}
          className="performance-detail"
        >
          <h2 id={id}>{title}</h2>
          <dl>
            {rows.map(({ key, label, deviation }) => {
              const summary = metrics[key];
              const value = deviation
                ? summary.sampleStandardDeviation
                : summary.value;
              return (
                <div className="performance-detail-metric" key={label}>
                  <dt>{label}</dt>
                  <dd>
                    <strong>{formatValue(key, value)}</strong>
                    <span className="performance-measured">
                      {summary.count} of {shotCount}{" "}
                      {shotCount === 1 ? "shot" : "shots"}
                    </span>
                    {key === "smashFactor" && summary.count > 0 && (
                      <span className="performance-measured">
                        {smashSources.reported} reported ·{" "}
                        {smashSources.calculated} calculated
                      </span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </Card>
      ))}
    </div>
  );
}
