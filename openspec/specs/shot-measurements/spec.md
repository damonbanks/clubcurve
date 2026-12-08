# Shot measurements

## Purpose
Provide normalized observations that can support multiple launch monitors and analytics over time.

## Requirements

### Requirement: Normalize observed measurements
The application SHALL use the canonical distance, speed, angle, spin, impact, and ratio metrics defined in the metric registry. It SHALL preserve optional measurements as unavailable when the source cannot establish their units or meaning, with raw source data retained.

#### Scenario: Interpret directional distance
- **WHEN** a verified target-relative source value is reported to the left or right
- **THEN** left is stored as negative, right as positive, and a verified center as zero

#### Scenario: Detect an ambiguous measurement
- **WHEN** a source column plausibly contains placeholder zeros
- **THEN** the importer displays affected measurements as unavailable by default and permits confirmation where the units and interpretation are established
- **AND** it does not invent shot timestamps or session end times

### Requirement: Retain the full shot sample
The application SHALL keep valid shots, including mishits and shots with the same values at different identities.

#### Scenario: Two shots produce the same result
- **WHEN** separate shot identities have identical recorded measurements
- **THEN** both shots are retained

### Requirement: Recognize all-zero Square club-delivery rows

When a Square shot reports zero for club path, face angle, attack angle, and dynamic loft together, the application SHALL treat each of those readings as unavailable unless it was explicitly confirmed under the existing zero-confirmation workflow. Import preview SHALL report the affected row count. Analytics SHALL apply this rule to existing imports using the source of the stored readings.

#### Scenario: Import a file with intermittent club readings

- **WHEN** a Square export includes 16 shots with all four club-delivery values zero and one shot with club path 0°, face angle −3°, attack angle −5°, and dynamic loft 21°
- **THEN** the preview reports 16 affected shots, the importer retains all 17 shots and their raw values, and club-delivery coverage is 1 of 17
- **AND** the populated row contributes its 0° club path

#### Scenario: Honor previously confirmed zeros

- **WHEN** a Square import explicitly confirmed an eligible all-zero club path column and the other club-delivery values on a shot also read zero
- **THEN** its 0° club path counts as a valid measurement and unconfirmed placeholder readings stay unavailable

#### Scenario: Summarize an existing Square import

- **WHEN** legacy stored observations contain a Square shot whose effective source reported all four club-delivery values as zero without confirmation
- **THEN** the analytics treat those club readings as unavailable and retain valid measurements from the same shot for other metrics

### Requirement: Derive shot metrics from valid inputs

The application SHALL calculate face-to-path as face angle minus club path, absolute offline as the magnitude of reported offline, and roll as total distance minus carry distance. A derived result SHALL be unavailable when a required input from that shot is unavailable or invalid.

#### Scenario: Calculate a result from the same shot

- **WHEN** a shot has face angle −3°, club path 0°, reported offline −8 yd, total distance 110 yd, and carry distance 100 yd
- **THEN** face-to-path is −3°, absolute offline is 8 yd, and roll is 10 yd

#### Scenario: Keep a signed roll difference

- **WHEN** one shot reports 100.3 yd carry and 100.1 yd total, another reports equal carry and total, and a third lacks total
- **THEN** their respective roll results are −0.2 yd, 0 yd, and unavailable

### Requirement: Resolve smash factor from the best available source

The application SHALL use a valid positive reported smash factor when available and otherwise divide positive ball speed by positive club speed from the same shot. It SHALL preserve whether each usable ratio was reported or calculated. A missing, zero, or invalid speed SHALL make the fallback unavailable.

#### Scenario: Prefer a reported ratio or derive a fallback

- **WHEN** one shot reports a valid smash factor of 1.40 and another reports no ratio but has ball speed 120 mph and club speed 80 mph
- **THEN** the first contributes a reported ratio of 1.40 and the second contributes a calculated ratio of 1.50

#### Scenario: Handle missing club speed

- **WHEN** a shot has positive ball speed, no valid reported ratio, and club speed missing or zero
- **THEN** smash factor is unavailable
