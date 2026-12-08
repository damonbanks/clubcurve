import {
  metricDefinitions,
  metricKeys,
  type MetricKey,
} from "../../domain/metrics";
import type {
  ImportIssue,
  ImportOptions,
  NormalizedShot,
  UnavailableMetric,
} from "../types";
import type { CsvRecord } from "./csv";

type Unit = "distance" | "speed" | "angle" | "spin" | "impact" | "ratio";
type Direction = "target" | "unverified";

interface Rule {
  key: MetricKey;
  unit: Unit;
  documentedUnit?: string;
  direction?: Direction;
  ambiguousZero?: boolean;
  zeroWithUnverifiedUnit?: boolean;
  positiveOnly?: boolean;
}

const rules = {
  ballspeed: { key: "ballSpeedMph", unit: "speed", positiveOnly: true },
  clubspeed: { key: "clubSpeedMph", unit: "speed", positiveOnly: true },
  smashfactor: {
    key: "smashFactor",
    unit: "ratio",
    documentedUnit: "",
    positiveOnly: true,
  },
  launchangle: {
    key: "launchAngleDegrees",
    unit: "angle",
    documentedUnit: "deg",
  },
  launchdirection: {
    key: "launchDirectionDegrees",
    unit: "angle",
    documentedUnit: "deg",
    direction: "target",
  },
  spinrate: { key: "spinRateRpm", unit: "spin" },
  spinaxis: {
    key: "spinAxisDegrees",
    unit: "angle",
    direction: "unverified",
    ambiguousZero: true,
    zeroWithUnverifiedUnit: true,
  },
  backspin: { key: "backSpinRpm", unit: "spin", documentedUnit: "rpm" },
  sidespin: {
    key: "sideSpinRpm",
    unit: "spin",
    documentedUnit: "rpm",
    direction: "unverified",
    ambiguousZero: true,
  },
  apex: { key: "apexHeightYards", unit: "distance" },
  carry: { key: "carryDistanceYards", unit: "distance" },
  total: { key: "totalDistanceYards", unit: "distance" },
  offline: {
    key: "offlineDistanceYards",
    unit: "distance",
    direction: "target",
  },
  landingangle: { key: "landingAngleDegrees", unit: "angle" },
  clubpath: {
    key: "clubPathDegrees",
    unit: "angle",
    documentedUnit: "deg",
    direction: "target",
    ambiguousZero: true,
  },
  faceangle: {
    key: "faceAngleDegrees",
    unit: "angle",
    documentedUnit: "deg",
    direction: "target",
    ambiguousZero: true,
  },
  attackangle: {
    key: "attackAngleDegrees",
    unit: "angle",
    documentedUnit: "deg",
    ambiguousZero: true,
  },
  dynamicloft: {
    key: "dynamicLoftDegrees",
    unit: "angle",
    documentedUnit: "deg",
    ambiguousZero: true,
  },
  impacthorizontal: {
    key: "impactHorizontalMm",
    unit: "impact",
    direction: "unverified",
    ambiguousZero: true,
  },
  impactvertical: {
    key: "impactVerticalMm",
    unit: "impact",
    direction: "unverified",
    ambiguousZero: true,
  },
} satisfies Record<string, Rule>;

export const squareClubDeliveryKeys = [
  "clubPathDegrees",
  "faceAngleDegrees",
  "attackAngleDegrees",
  "dynamicLoftDegrees",
] as const;

const unitFactors: Record<Unit, Record<string, number>> = {
  distance: { yd: 1, yards: 1, m: 1 / 0.9144, ft: 1 / 3 },
  speed: { mph: 1, "m/s": 3600 / 1609.344, "km/h": 1000 / 1609.344 },
  angle: { deg: 1, degrees: 1, "°": 1 },
  spin: { rpm: 1 },
  impact: { mm: 1 },
  ratio: { "": 1 },
};

export interface SquareMetricColumn {
  position: number;
  header: string;
  rule: Rule;
  unitFactor: number | null;
}

export function squareMetricColumn(
  header: string,
  position: number,
): SquareMetricColumn | null {
  const parts = /^([^()]+?)(?:\(([^()]*)\))?$/.exec(
    header.trim().toLowerCase(),
  );
  if (!parts) return null;

  const name = parts[1].replace(/\s+/g, "");
  if (!Object.hasOwn(rules, name)) return null;

  const rule: Rule = rules[name as keyof typeof rules];
  const unit = parts[2]?.trim() ?? rule.documentedUnit;
  const factor =
    unit !== undefined && Object.hasOwn(unitFactors[rule.unit], unit)
      ? unitFactors[rule.unit][unit]
      : null;
  return { position, header, rule, unitFactor: factor };
}

interface ParsedNumber {
  value: number;
  letterDirection: boolean;
}

const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const directionPattern = /^([lr])\s*((?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)$/i;

function parseMetricNumber(
  raw: string,
  direction?: Direction,
): ParsedNumber | null {
  const text = raw.trim();
  const directional = direction && directionPattern.exec(text);
  if (directional) {
    const magnitude = Number(directional[2]);
    if (!Number.isFinite(magnitude)) return null;

    return {
      value:
        directional[1].toLowerCase() === "l" && magnitude !== 0
          ? -magnitude
          : magnitude,
      letterDirection: true,
    };
  }
  if (!numberPattern.test(text)) return null;

  const value = Number(text);
  if (!Number.isFinite(value)) return null;
  return { value: value === 0 ? 0 : value, letterDirection: false };
}

function clubDeliveryColumns(columns: SquareMetricColumn[]) {
  return squareClubDeliveryKeys.flatMap((key) => {
    const column = columns.find(({ rule }) => rule.key === key);
    return column ? [{ key, column }] : [];
  });
}

function readClubDelivery(
  columns: ReturnType<typeof clubDeliveryColumns>,
  read: (column: SquareMetricColumn) => unknown,
) {
  if (columns.length !== squareClubDeliveryKeys.length) return null;

  const readings = columns.map(({ key, column }) => {
    const raw = read(column);
    return {
      key,
      column,
      observation:
        typeof raw === "string"
          ? parseMetricNumber(raw, column.rule.direction)
          : null,
    };
  });
  if (readings.every(({ observation }) => observation?.value === 0)) {
    return { kind: "all-zero" } as const;
  }
  if (
    readings.some(
      ({ column, observation }) =>
        observation !== null &&
        observation.value !== 0 &&
        column.unitFactor !== null &&
        (column.rule.direction !== "target" || observation.letterDirection),
    )
  ) {
    return {
      kind: "populated",
      zeroKeys: readings
        .filter(
          ({ column, observation }) =>
            column.unitFactor !== null && observation?.value === 0,
        )
        .map(({ key }) => key),
    } as const;
  }
  return null;
}

export function readSquareClubDelivery(
  rawValues: Readonly<Record<string, unknown>>,
) {
  const columns = Object.keys(rawValues)
    .map(squareMetricColumn)
    .filter((column): column is SquareMetricColumn => column !== null);
  return readClubDelivery(
    clubDeliveryColumns(columns),
    ({ header }) => rawValues[header],
  );
}

export function normalizeSquareMetrics(
  columns: SquareMetricColumn[],
  records: CsvRecord[],
  shots: NormalizedShot[],
  options: ImportOptions,
  issues: ImportIssue[],
): UnavailableMetric[] {
  const unavailable: UnavailableMetric[] = [];
  const confirmed = new Set(options.confirmedZeroMetrics);
  const deliveryColumns = clubDeliveryColumns(columns);
  const deliveryStates = records.map(
    ({ cells }) =>
      readClubDelivery(deliveryColumns, ({ position }) => cells[position])
        ?.kind,
  );
  const placeholderRows = new Set<number>();

  for (const key of metricKeys) {
    const column = columns.find((candidate) => candidate.rule.key === key);
    if (!column) {
      unavailable.push({
        key,
        reason: "This export has no column for this measurement.",
        canConfirmZero: false,
      });
      continue;
    }

    const { header, position, rule, unitFactor } = column;
    const observations = records.map(({ cells, line }) => {
      const raw = cells[position]?.trim();
      if (!raw) return null;

      const parsed = parseMetricNumber(raw, rule.direction);
      if (!parsed) {
        issues.push({
          severity: "warning",
          code: "invalid_measurement",
          message: `${header} on line ${line} is unavailable because its value is invalid.`,
          row: line,
          field: header,
        });
      }
      return parsed;
    });
    const numerics = observations.filter(
      (value): value is ParsedNumber => value !== null,
    );
    const allZero =
      numerics.length > 0 && numerics.every(({ value }) => value === 0);
    const zeroAvailable =
      unitFactor !== null || rule.zeroWithUnverifiedUnit === true;
    const canConfirmZero = Boolean(
      rule.ambiguousZero && allZero && zeroAvailable,
    );
    const zeroIsConfirmed = canConfirmZero && confirmed.has(key);
    const isClubDelivery = squareClubDeliveryKeys.some(
      (clubKey) => clubKey === key,
    );
    let retainedRaw = false;
    let hasValue = false;
    let ambiguousZero = false;

    observations.forEach((observation, index) => {
      if (!observation) return;
      const { value, letterDirection } = observation;
      if (value === 0 && zeroIsConfirmed) {
        shots[index].metrics[key] = 0;
        hasValue = true;
        return;
      }
      const deliveryState = isClubDelivery ? deliveryStates[index] : null;
      if (deliveryState === "all-zero") {
        placeholderRows.add(index);
        ambiguousZero = true;
        return;
      }
      if (allZero && rule.ambiguousZero && deliveryState !== "populated") {
        ambiguousZero = true;
        return;
      }
      if (rule.positiveOnly && value <= 0) {
        if (value < 0) {
          issues.push({
            severity: "warning",
            code: "invalid_measurement",
            message: `${header} on line ${records[index].line} must be positive to be used.`,
            row: records[index].line,
            field: header,
          });
        }
        return;
      }

      if (
        unitFactor === null ||
        (value !== 0 &&
          (rule.direction === "unverified" ||
            (rule.direction === "target" && !letterDirection)))
      ) {
        retainedRaw = true;
        return;
      }

      const normalized = value * unitFactor;
      if (Number.isFinite(normalized)) {
        shots[index].metrics[key] = normalized;
        hasValue = true;
      } else {
        issues.push({
          severity: "warning",
          code: "invalid_measurement",
          message: `${header} on line ${records[index].line} is outside the supported numeric range.`,
          row: records[index].line,
          field: header,
        });
      }
    });

    if (retainedRaw || (allZero && rule.ambiguousZero && !zeroAvailable)) {
      const reason =
        unitFactor === null
          ? "Its CSV unit is unverified."
          : "Its CSV sign convention is unverified.";
      issues.push({
        severity: "warning",
        code: "unverified_measurement",
        message: `${header} was preserved in raw data. ${reason}`,
        field: header,
      });
    }
    if (canConfirmZero && ambiguousZero) {
      issues.push({
        severity: "warning",
        code: "ambiguous_zero",
        message: `${metricDefinitions[key].label} is zero throughout the export and may be unavailable.`,
        field: header,
      });
    }
    if (!hasValue) {
      const reason = canConfirmZero
        ? "All reported values are zero and may be placeholders."
        : unitFactor === null
          ? "The CSV does not identify a verified unit for this measurement."
          : retainedRaw
            ? "The CSV does not establish the sign convention for these values."
            : "This export contains no usable values for this measurement.";
      unavailable.push({ key, reason, canConfirmZero });
    }
  }

  if (placeholderRows.size > 0) {
    const count = placeholderRows.size;
    issues.push({
      severity: "warning",
      code: "club_delivery_placeholder",
      message: `All-zero club-delivery readings were treated as unavailable on ${count} ${count === 1 ? "shot" : "shots"}. The original readings were retained.`,
    });
  }

  return unavailable;
}
