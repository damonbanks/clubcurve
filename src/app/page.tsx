import { format } from "date-fns";
import Link from "next/link";
import { PerformanceChart } from "@/components/performance-chart";
import { PerformanceMetrics } from "@/components/performance-metrics";
import { Card } from "@/components/ui/card";
import { formatOffline, isPeriod, periods } from "@/domain/performance";
import { getPerformance } from "@/server/performance";

export const dynamic = "force-dynamic";

function filterHref(range: string, club?: string) {
  return `/?${new URLSearchParams({ range, ...(club ? { club } : {}) })}`;
}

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
  );
  const tiles = [
    {
      label: "Carry",
      metric: data.metrics.carryDistanceYards,
      format: (value: number) => value.toFixed(1),
    },
    {
      label: "Total",
      metric: data.metrics.totalDistanceYards,
      format: (value: number) => value.toFixed(1),
    },
    {
      label: "Offline distance",
      metric: data.metrics.offlineDistanceYards,
      format: formatOffline,
    },
  ];
  const sharedCoverage = tiles.every(
    ({ metric }) => metric.count === data.shotCount,
  );

  return (
    <>
      <div className="page-heading performance-heading">
        <div>
          <h1>Club performance</h1>
          <p>
            {format(data.window.start, "MMM d, yyyy")} –{" "}
            {format(data.window.today, "MMM d, yyyy")}
          </p>
        </div>
      </div>
      <div className="performance-filters">
        {data.clubs.length > 0 && (
          <nav className="club-strip" aria-label="Club selection">
            {data.clubs.map((choice) => (
              <Link
                key={choice.clubId}
                className="filter-choice"
                aria-current={
                  choice.clubId === data.activeClub?.clubId ? "true" : undefined
                }
                href={filterHref(period, choice.clubId)}
              >
                {choice.clubName}
              </Link>
            ))}
          </nav>
        )}
        <nav className="period-strip" aria-label="Date range">
          {Object.entries(periods).map(([key, choice]) => (
            <Link
              key={key}
              className="filter-choice"
              aria-current={key === period ? "true" : undefined}
              href={filterHref(key, data.activeClub?.clubId)}
            >
              {choice.label}
            </Link>
          ))}
        </nav>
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
                {tiles.map(({ label, metric, format: display }) => (
                  <div className="performance-metric" key={label}>
                    <dt>{label}</dt>
                    <dd>
                      <span className="performance-value">
                        {metric.value === null ? (
                          "Unavailable"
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
                    </dd>
                  </div>
                ))}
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
