# Shot metrics

The metric registry in `src/domain/metrics.ts` supplies the canonical names, units, labels, descriptions, and display precision. Every measurement is nullable. The dashboard displays `--` for a metric without measurements. A confirmed zero remains a numeric reading.

| Unit | Canonical fields |
| --- | --- |
| mph | `ballSpeedMph`, `clubSpeedMph` |
| yards | `apexHeightYards`, `carryDistanceYards`, `totalDistanceYards`, `offlineDistanceYards` |
| degrees | `launchAngleDegrees`, `launchDirectionDegrees`, `spinAxisDegrees`, `landingAngleDegrees`, `clubPathDegrees`, `faceAngleDegrees`, `attackAngleDegrees`, `dynamicLoftDegrees` |
| rpm | `spinRateRpm`, `backSpinRpm`, `sideSpinRpm` |
| mm | `impactHorizontalMm`, `impactVerticalMm` |
| unitless ratio | `smashFactor` |

Carry ends at the ball's first landing. Total distance includes roll. Offline distance is the monitor's reported displacement from the target line. A subsequent carry-versus-offline chart needs to retain that label if the export does not specify whether the offline position corresponds to first landing.

Square target-line values use left as negative and right as positive. For example, `L4.5` is `-4.5`, `R19.9` is `19.9`, and `L0.0` is zero. The adapter handles spin-axis, side-spin, and impact conventions independently. It stores the original cell text and leaves a canonical reading unavailable when a unit, sign, or zero placeholder remains ambiguous.

Dashboard metrics are arithmetic means of the available measurements across all selected shots. The offline mean is signed, so left and right observations can offset one another. The dashboard displays each metric's measured count alongside the total shot count.

The dashboard compares rolling windows of 30, 90, 180, or 365 local days, including today, with the immediately preceding span of equal length. Each period uses its own shot and observation counts. Metric changes subtract the unrounded previous value from the unrounded current value and use the metric's display precision. A change requires a value in both periods.

The distance chart uses paired carry and total measurements where available within each period's bucket. Current stacked bars show the interval between the two means without double-counting carry. Previous values align by shifting each current bucket's in-window dates back by the selected day count. Positions without a measurement leave a gap in that series. See the [dashboard spec](../openspec/specs/performance-dashboard/spec.md) for bucket granularity.

## Derived metrics and consistency

| Metric | Calculation |
| --- | --- |
| Absolute offline distance (yd) | Take the magnitude of each shot's reported offline distance. Average these magnitudes to measure the typical miss from the target line. |
| Roll distance (yd) | Subtract carry from total for each shot that has both distances. Keep zero when the distances are equal and keep the negative difference when the monitor reports a shorter total. |
| Face-to-path (°) | Subtract the signed club path from the signed face angle on the same shot. A positive result points right of the club path and a negative result points left of it. |
| Smash factor (ratio) | Use a valid positive ratio from the export first. Otherwise divide ball speed by club speed when both are positive and available on the same shot. The dashboard counts reported and calculated ratios separately. |
| Carry, ball speed, lateral, club path, and face-to-path consistency | Use sample standard deviation, dividing the sum of squared differences from the mean by the valid shot count minus one before taking the square root. Lateral standard deviation uses signed offline distance. |

The new summaries show the number of valid observations out of the selected shots. Means need one valid observation and sample standard deviations need two. Calculations use the unrounded shot observations and omit missing or invalid required inputs.

For Square exports, a shot with zero for club path, face angle, attack angle, and dynamic loft together has unavailable delivery readings unless the golfer explicitly confirmed an eligible zero. A zero in a populated delivery row can represent a valid reading. The importer retains the original readings and reports the number of affected shots. Dashboard analytics apply the same rule to previously saved Square readings using their effective import source.
