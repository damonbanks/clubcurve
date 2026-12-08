"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
} from "recharts";
import type { PerformanceBucket } from "@/domain/performance";

const series = [
  { key: "base", label: "Carry", color: "accent", muted: "base" },
  {
    key: "roll",
    label: "Additional distance to total",
    color: "roll",
    muted: "extension",
  },
  {
    key: "carryBeyondTotal",
    label: "Carry beyond total",
    color: "short",
    muted: "extension",
  },
  { key: "totalOnly", label: "Total only", color: "total-only", muted: "base" },
] as const;

function yards(value: number | null) {
  return value === null ? "Unavailable" : `${value.toFixed(1)} yd`;
}

export function PerformanceChart({ points }: { points: PerformanceBucket[] }) {
  const [selectedKey, setSelectedKey] = useState<string>();
  const measured = points.filter(
    (point) => point.carry !== null || point.total !== null,
  );
  const byKey = new Map(measured.map((point) => [point.key, point]));
  const selected = (selectedKey && byKey.get(selectedKey)) || measured.at(-1);
  if (!selected) {
    return (
      <p className="chart-empty">
        No carry or total measurements in this date range.
      </p>
    );
  }

  const dateLabels = new Map(points.map((point) => [point.key, point.label]));
  const visibleSeries = series.filter(
    ({ key }) =>
      key === "base" ||
      key === "roll" ||
      measured.some((point) => point[key] !== null),
  );

  return (
    <>
      <ul className="performance-legend" aria-label="Chart legend">
        {visibleSeries.map(({ key, label, color }) => (
          <li key={key}>
            <span style={{ backgroundColor: `var(--chart-${color})` }} />
            {label}
          </li>
        ))}
      </ul>
      <div className="chart-frame">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          minHeight={0}
          initialDimension={{ width: 360, height: 280 }}
        >
          <BarChart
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
                    <strong>{bucket.label}</strong>
                    <div>Carry: {yards(bucket.carry)}</div>
                    <div>Total: {yards(bucket.total)}</div>
                    <div>
                      {bucket.paired
                        ? `${bucket.paired} of ${bucket.shots} shots with both distances`
                        : `${bucket.shots} shots`}
                    </div>
                  </div>
                );
              }}
            />
            {visibleSeries.map(({ key, label, color, muted }) => (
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
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="performance-date-detail">
        {measured.length === 1 ? (
          <strong>{selected.label}</strong>
        ) : (
          <select
            aria-label="Chart date"
            value={selected.key}
            onChange={(event) => setSelectedKey(event.target.value)}
          >
            {measured.map(({ key, label }) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        )}
        <div className="performance-date-values" aria-live="polite">
          <span>
            <span>Carry</span> <strong>{yards(selected.carry)}</strong>
          </span>
          <span>
            <span>Total</span> <strong>{yards(selected.total)}</strong>
          </span>
        </div>
      </div>
    </>
  );
}
