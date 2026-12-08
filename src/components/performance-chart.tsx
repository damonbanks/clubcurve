"use client";

import { useState } from "react";
import { MissingMeasurement } from "./missing-measurement";
import { DashboardSelect } from "./ui/dashboard-select";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import type { PerformanceBucket } from "@/domain/performance";

const currentSeries = [
  { key: "base", label: "Current carry", color: "accent", muted: "base" },
  {
    key: "roll",
    label: "Current distance to total",
    color: "roll",
    muted: "extension",
  },
  {
    key: "carryBeyondTotal",
    label: "Current carry beyond total",
    color: "short",
    muted: "extension",
  },
  {
    key: "totalOnly",
    label: "Current total only",
    color: "total-only",
    muted: "base",
  },
] as const;

const previousSeries = [
  {
    key: "carry",
    label: "Previous carry",
    color: "previous-carry",
    dash: "2 4",
  },
  {
    key: "total",
    label: "Previous total",
    color: "previous-total",
    dash: "7 4",
  },
] as const;

function hasDistances({
  carry,
  total,
}: Pick<PerformanceBucket, "carry" | "total">) {
  return carry !== null || total !== null;
}

function yards(value: number | null) {
  return value === null ? <MissingMeasurement /> : `${value.toFixed(1)} yd`;
}

function BucketDetails({
  period,
  bucket,
}: {
  period: "Current" | "Previous";
  bucket: PerformanceBucket["previous"];
}) {
  return (
    <div className="performance-bucket-detail">
      <div>
        <strong>{period}</strong> <span>{bucket.dates}</span>
      </div>
      <div className="performance-bucket-distances">
        <span>
          Carry <strong>{yards(bucket.carry)}</strong>
        </span>
        <span>
          Total <strong>{yards(bucket.total)}</strong>
        </span>
      </div>
      {hasDistances(bucket) && (
        <div className="performance-measured">
          {bucket.paired
            ? `${bucket.paired} of ${bucket.shots} shots with both distances`
            : `${bucket.shots} ${bucket.shots === 1 ? "shot" : "shots"}`}
        </div>
      )}
    </div>
  );
}

export function PerformanceChart({ points }: { points: PerformanceBucket[] }) {
  const [selectedKey, setSelectedKey] = useState<string>();
  const measured = points.filter(
    (point) => hasDistances(point) || hasDistances(point.previous),
  );
  const byKey = new Map(measured.map((point) => [point.key, point]));
  const latestCurrent = measured.findLast(hasDistances);
  const selected =
    (selectedKey && byKey.get(selectedKey)) || latestCurrent || measured.at(-1);
  if (!selected) {
    return (
      <p className="chart-empty">
        No carry or total measurements in either period.
      </p>
    );
  }

  const dateLabels = new Map(points.map((point) => [point.key, point.label]));
  const visibleCurrent = currentSeries.filter(({ key }) =>
    measured.some((point) => point[key] !== null),
  );
  const visiblePrevious = previousSeries.filter(({ key }) =>
    measured.some((point) => point.previous[key] !== null),
  );

  return (
    <>
      <ul className="performance-legend" aria-label="Chart legend">
        {visibleCurrent.map(({ key, label, color }) => (
          <li key={key}>
            <span style={{ backgroundColor: `var(--chart-${color})` }} />
            {label}
          </li>
        ))}
        {visiblePrevious.map(({ key, label, color }) => (
          <li key={key}>
            <span
              className={`performance-legend-line ${key}`}
              style={{ color: `var(--chart-${color})` }}
            />
            {label}
          </li>
        ))}
      </ul>
      {!latestCurrent && (
        <p className="performance-chart-note">
          No carry or total measurements in the current period.
        </p>
      )}
      {visiblePrevious.length === 0 && (
        <p className="performance-chart-note">
          No carry or total measurements in the previous period.
        </p>
      )}
      <div className="chart-frame">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          minHeight={0}
          initialDimension={{ width: 360, height: 280 }}
        >
          <ComposedChart
            data={points}
            accessibilityLayer
            margin={{ top: 6, right: 16, bottom: 8, left: 4 }}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="key"
              tickFormatter={(key: string) => dateLabels.get(key) ?? key}
              minTickGap={24}
              tickLine={false}
              axisLine={{ stroke: "var(--border-strong)" }}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />
            <YAxis
              width={42}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />
            <Tooltip
              shared
              filterNull={false}
              cursor={{ fill: "var(--surface-subtle)", opacity: 0.55 }}
              content={({ active, label }) => {
                const bucket =
                  active && label != null
                    ? byKey.get(String(label))
                    : undefined;
                if (!bucket) return null;
                return (
                  <div className="performance-tooltip">
                    <BucketDetails period="Current" bucket={bucket} />
                    <BucketDetails period="Previous" bucket={bucket.previous} />
                  </div>
                );
              }}
            />
            {visibleCurrent.map(({ key, label, color, muted }) => (
              <Bar
                key={key}
                dataKey={key}
                name={label}
                stackId="distance"
                fill={`var(--chart-${color})`}
                maxBarSize={46}
                isAnimationActive={false}
                shape={(shape: BarShapeProps) => {
                  const bucketKey = String(shape.payload?.key ?? "");
                  return (
                    <Rectangle
                      {...shape}
                      data-bucket-key={bucketKey}
                      fill={
                        bucketKey === selected.key
                          ? `var(--chart-${color})`
                          : `var(--chart-muted-${muted})`
                      }
                      onClick={() => setSelectedKey(bucketKey)}
                      className="performance-bar"
                      radius={2}
                    />
                  );
                }}
              />
            ))}
            {visiblePrevious.map(({ key, label, color, dash }) => {
              const stroke = `var(--chart-${color})`;
              return (
                <Line<PerformanceBucket, number | null>
                  key={key}
                  dataKey={(point) => point.previous[key]}
                  name={label}
                  stroke={stroke}
                  strokeWidth={2}
                  strokeDasharray={dash}
                  connectNulls={false}
                  activeDot={false}
                  isAnimationActive={false}
                  dot={({ cx, cy, payload }) => {
                    const point = payload as PerformanceBucket;
                    if (
                      cx == null ||
                      cy == null ||
                      point.previous[key] === null
                    )
                      return null;
                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={selected.key === point.key ? 6 : 4}
                        fill={key === "carry" ? "var(--surface)" : stroke}
                        stroke={stroke}
                        strokeWidth={2}
                        className="performance-bar"
                        data-previous-distance={key}
                        data-bucket-key={point.key}
                        onClick={() => setSelectedKey(point.key)}
                      />
                    );
                  }}
                />
              );
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="performance-date-detail">
        {measured.length > 1 && (
          <DashboardSelect
            aria-label="Chart date"
            value={selected.key}
            onChange={(event) => setSelectedKey(event.target.value)}
          >
            {measured.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </DashboardSelect>
        )}
        <div className="performance-date-values" aria-live="polite">
          <BucketDetails period="Current" bucket={selected} />
          <BucketDetails period="Previous" bucket={selected.previous} />
        </div>
      </div>
    </>
  );
}
