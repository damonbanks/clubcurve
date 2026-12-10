import Link from "next/link";
import { cookies } from "next/headers";
import { PerformanceFilters } from "@/components/performance-filters";
import { MissingMeasurement } from "@/components/missing-measurement";
import { PerformanceChart } from "@/components/performance-chart";
import { PerformanceComparison } from "@/components/performance-comparison";
import { PerformanceMetrics } from "@/components/performance-metrics";
import { Card } from "@/components/ui/card";
import {
  activeClubCookie,
  formatOffline,
  formatPerformanceDates,
  isPeriod,
  periods,
} from "@/domain/performance";
import { getPerformance } from "@/server/performance";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; club?: string }>;
}) {
  const { range, club } = await searchParams;
  const period = isPeriod(range) ? range : "1m";
  const data = await getPerformance(
    period,
    typeof club === "string" ? club : undefined,
    (await cookies()).get(activeClubCookie)?.value,
  );
  const tiles = [
    {
      label: "Carry",
      key: "carryDistanceYards",
      format: (value: number) => value.toFixed(1),
    },
    {
      label: "Total",
      key: "totalDistanceYards",
      format: (value: number) => value.toFixed(1),
    },
    {
      label: "Offline distance",
      key: "offlineDistanceYards",
      format: formatOffline,
    },
  ] as const;
  const sharedCoverage = tiles.every(
    ({ key }) => data.metrics[key].count === data.shotCount,
  );

  return (
    <>
      <div className="page-heading performance-heading">
        <div>
          <h1>Club performance</h1>
          <div className="performance-windows">
            <p>
              <strong>Current</strong>{" "}
              {formatPerformanceDates(data.window.start, data.window.end)}
            </p>
            <p>
              <strong>Previous</strong>{" "}
              {formatPerformanceDates(
                data.window.previous.start,
                data.window.previous.end,
              )}
            </p>
          </div>
        </div>
        <PerformanceFilters
          clubs={data.clubs}
          clubId={data.activeClub?.clubId}
          period={period}
        />
      </div>
      {data.activeClub ? (
        <>
          <div className="performance-workspace">
            <Card
              as="section"
              className="performance-summary"
              aria-labelledby="performance-summary-heading"
            >
              <header className="performance-summary-heading">
                <h2 id="performance-summary-heading">
                  {data.activeClub.clubName} averages
                </h2>
                <p>
                  {data.shotCount} {data.shotCount === 1 ? "shot" : "shots"}
                </p>
              </header>
              <dl
                className="performance-metrics"
                aria-label="Average distances"
              >
                {tiles.map(({ key, label, format: display }) => {
                  const metric = data.metrics[key];
                  const previousMetric = data.previous.metrics[key];
                  return (
                    <div className="performance-metric" key={key}>
                      <dt>{label}</dt>
                      <dd>
                        <span className="performance-value">
                          {metric.value === null ? (
                            <MissingMeasurement />
                          ) : (
                            <>
                              {display(metric.value)} <span>yd</span>
                            </>
                          )}
                        </span>
                        {!sharedCoverage && (
                          <span className="performance-measured">
                            {metric.count} of {data.shotCount} shots measured
                          </span>
                        )}
                        <PerformanceComparison
                          metric={key}
                          current={metric.value}
                          previous={previousMetric.value}
                          measured={previousMetric.count}
                          shotCount={data.previous.shotCount}
                          directional={key === "offlineDistanceYards"}
                        />
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </Card>
            <Card
              as="section"
              className="chart-card performance-chart"
              aria-labelledby="performance-chart-heading"
            >
              <div className="section-heading">
                <h2 id="performance-chart-heading">Distance over time</h2>
                <p>Average yards by {periods[period].unit}</p>
              </div>
              <PerformanceChart
                key={`${data.activeClub.clubId}:${period}`}
                points={data.points}
              />
            </Card>
          </div>
          <PerformanceMetrics
            metrics={data.metrics}
            shotCount={data.shotCount}
            smashSources={data.smashSources}
            previous={data.previous}
          />
        </>
      ) : (
        <section
          className="card empty-state"
          aria-labelledby="performance-empty"
        >
          <h2 id="performance-empty">No shots yet</h2>
          <p>Import a practice session to see your distances here.</p>
          <Link href="/imports" className="button">
            Import CSV
          </Link>
        </section>
      )}
    </>
  );
}
