type MetricDefinition = {
  label: string;
  unit: string;
  maximumFractionDigits: number;
  description: string;
};

export const metricDefinitions = {
  ballSpeedMph: {
    label: "Ball Speed",
    unit: "mph",
    maximumFractionDigits: 1,
    description: "Ball speed immediately after impact.",
  },
  clubSpeedMph: {
    label: "Club Speed",
    unit: "mph",
    maximumFractionDigits: 1,
    description: "Speed of the clubhead at impact.",
  },
  smashFactor: {
    label: "Smash Factor",
    unit: "",
    maximumFractionDigits: 2,
    description: "Ratio of ball speed to club speed.",
  },
  launchAngleDegrees: {
    label: "Launch Angle",
    unit: "°",
    maximumFractionDigits: 1,
    description: "Initial vertical angle of the ball flight.",
  },
  launchDirectionDegrees: {
    label: "Launch Direction",
    unit: "°",
    maximumFractionDigits: 1,
    description:
      "Initial horizontal direction relative to the target line, with left negative.",
  },
  spinRateRpm: {
    label: "Spin Rate",
    unit: "rpm",
    maximumFractionDigits: 0,
    description: "Total ball spin after impact.",
  },
  spinAxisDegrees: {
    label: "Spin Axis",
    unit: "°",
    maximumFractionDigits: 1,
    description: "Tilt of the ball's axis of rotation.",
  },
  backSpinRpm: {
    label: "Backspin",
    unit: "rpm",
    maximumFractionDigits: 0,
    description: "Backspin component of the ball's rotation.",
  },
  sideSpinRpm: {
    label: "Side Spin",
    unit: "rpm",
    maximumFractionDigits: 0,
    description: "Lateral spin component of the ball's rotation.",
  },
  apexHeightYards: {
    label: "Apex Height",
    unit: "yd",
    maximumFractionDigits: 1,
    description: "Maximum height reached in flight.",
  },
  carryDistanceYards: {
    label: "Carry Distance",
    unit: "yd",
    maximumFractionDigits: 1,
    description: "Distance traveled before the ball first lands.",
  },
  totalDistanceYards: {
    label: "Total Distance",
    unit: "yd",
    maximumFractionDigits: 1,
    description: "Distance including carry and roll.",
  },
  offlineDistanceYards: {
    label: "Reported Offline Distance",
    unit: "yd",
    maximumFractionDigits: 1,
    description:
      "Monitor-reported lateral distance from the target line, with left negative.",
  },
  landingAngleDegrees: {
    label: "Landing Angle",
    unit: "°",
    maximumFractionDigits: 1,
    description: "Vertical descent angle at the first landing.",
  },
  clubPathDegrees: {
    label: "Club Path",
    unit: "°",
    maximumFractionDigits: 1,
    description:
      "Horizontal direction of clubhead travel at impact, with left negative.",
  },
  faceAngleDegrees: {
    label: "Face Angle",
    unit: "°",
    maximumFractionDigits: 1,
    description:
      "Horizontal orientation of the clubface at impact, with left negative.",
  },
  attackAngleDegrees: {
    label: "Attack Angle",
    unit: "°",
    maximumFractionDigits: 1,
    description: "Vertical direction of clubhead travel at impact.",
  },
  dynamicLoftDegrees: {
    label: "Dynamic Loft",
    unit: "°",
    maximumFractionDigits: 1,
    description: "Loft presented by the clubface at impact.",
  },
  impactHorizontalMm: {
    label: "Horizontal Impact Location",
    unit: "mm",
    maximumFractionDigits: 1,
    description: "Horizontal displacement of impact on the clubface.",
  },
  impactVerticalMm: {
    label: "Vertical Impact Location",
    unit: "mm",
    maximumFractionDigits: 1,
    description: "Vertical displacement of impact on the clubface.",
  },
} satisfies Record<string, MetricDefinition>;

export type MetricKey = keyof typeof metricDefinitions;
export type ShotMetrics = Record<MetricKey, number | null>;
export const metricKeys = Object.keys(
  metricDefinitions,
) as readonly MetricKey[];

export function emptyShotMetrics(): ShotMetrics {
  return Object.fromEntries(
    metricKeys.map((key) => [key, null]),
  ) as ShotMetrics;
}

export function formatMetric(key: MetricKey, value: number | null): string {
  if (value === null) return "Unavailable";

  const { unit, maximumFractionDigits } = metricDefinitions[key];
  const number = new Intl.NumberFormat("en-US", {
    maximumFractionDigits,
  }).format(value);
  return unit === "°" ? `${number}°` : unit ? `${number} ${unit}` : number;
}
