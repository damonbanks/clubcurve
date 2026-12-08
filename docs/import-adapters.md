# Launch-monitor import adapters

The registry in `src/importers/registry.ts` calls `parseImport(bytes, options)`. It decodes UTF-8 and selects a matching `LaunchMonitorImporter`. See `src/importers/types.ts` for the contract and `src/domain/metrics.ts` for the normalized measurement shape.

To add another adapter, implement its identifier, display name, version, format detection, and parse method. Return session metadata, normalized shot candidates, source row numbers and indexes, raw values, and structured issues. Keep detections narrow enough to distinguish supported formats. Add the adapter to the registry and add sanitized tests for the source layout, a malformed file, repeated indexes, units, signs, and missing values.

The import service assigns physical clubs and the confirmed UTC session time, checks duplicates and overlaps, stores the source bytes, and commits the normalized rows. Those operations stay outside individual adapters.

## Square Golf CSV

The Square format starts with session metadata, then a shot header and shot data. Club shot indexes can restart at zero. Average and Deviation records may have fewer columns than shot records and are skipped before validating shot width. The parser accepts mixed line endings and keeps the physical start line of each record. The preview uses the parsed date and time with the application's default timezone until the user confirms or edits it.

The reference export contains 60 shots across five clubs and 10 summary records. All shot rows show zero values for Spin Axis, Side Spin, Club Path, Face Angle, Attack Angle, Dynamic Loft, both impact coordinates, Club Speed, and Smash Factor.

| Source fields | Normalization |
| --- | --- |
| Ball Speed, Apex, Carry, Total, Offline | Read the units from the source headers where supplied. |
| Launch Direction, Launch Angle, Club Path, Face Angle, Attack Angle, Dynamic Loft | Use degrees. Normalize explicitly labelled left and right target-line directions. |
| Back Spin, Side Spin | Use rpm where the source convention is established. Preserve unverified signed side-spin readings in the raw data. |
| Spin Rate, Spin Axis, Landing Angle, Club Speed, ImpactHorizontal, ImpactVertical | Require evidence for the field's unit and applicable sign before normalizing it. The original value is retained. |
| Smash Factor | Parse a valid ratio. A zero placeholder for a valid shot is unavailable. |

The import preview can confirm that an all-zero column contains true measurements when its field is eligible for a zero override. A zero club speed alongside a positive ball speed is unavailable. The app keeps ambiguous measurements nullable and uses the archive for future reprocessing when conventions are verified. [Square Golf manuals](https://squaregolf.com/pages/support)
