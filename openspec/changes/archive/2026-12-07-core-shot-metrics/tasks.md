# Tasks

## 1. Normalize club-data availability

- [x] 1.1 Apply the Square all-zero club-delivery rule in import preview and commit. Verify the affected row count, raw-cell retention, approved zero overrides, and the isolated zero in a populated row using a sanitized mixed-coverage fixture.
- [x] 1.2 Use effective source provenance and receipt confirmations when reading legacy Square observations for analytics. Verify that a prior import and an approved overwrite use the correct raw source and that the compatibility rule keeps valid ball metrics and confirmed zeros. Verify replay and overlap behavior with the existing import integration tests.

## 2. Calculate and present the metrics

- [x] 2.1 Implement the four per-shot derivations and sample standard deviation. Document formulas, source precedence, units, and observation requirements in the metric reference. Verify paired inputs, null or invalid values, zero and negative roll differences, valid zero angles, reported and calculated smash factor, and zero- or one-observation statistics with focused unit tests.
- [x] 2.2 Use the existing dashboard filters to present the new summary values and counts. Verify changed clubs and periods, mixed and absent coverage, ratio source counts when available, and the existing distance chart on desktop and mobile.

## 3. Verify the complete change

- [x] 3.1 Run the app checks, applicable browser tests, and strict OpenSpec validation. Verify that saved sessions with mixed measurement coverage contribute only their usable face-to-path pairs to the combined club summary and require no reimport.
