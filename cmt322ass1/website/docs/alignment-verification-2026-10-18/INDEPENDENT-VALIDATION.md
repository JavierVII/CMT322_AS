# Independent EIA digitization validation — 2026-10-18

Verdict: the corrected 38-vertex geometry can be published as an **EIA map reference corridor**, with its date and uncertainty visible. It must not be described as the latest final alignment or a surveyed engineering centreline.

## Material correction found and resolved

The initial western point `[92,253]` was visibly on the yellow **PML Segment 1** line. The second point `[101,245]` was too close to the indistinct yellow/magenta transition to identify confidently. The author removed both points. The corrected trace starts at the already sampled `[110,239]`, on the visible magenta branch. No replacement coordinate was guessed and no synthetic connector to the older PEGIS S19 point was added.

Evidence: `sources/eia-west-validation-crop.png` is an enlarged source crop without annotations. The audit script confirms both rejected points are absent and the corrected output contains 38 vertices.

## Checks completed

- Visually inspected the original 940 × 650 embedded image, enlarged source ticks, source CRS/date label, and trace review. The remaining line follows the magenta Segment 2 corridor across the sea and along the mainland bend; it does not follow the yellow bathymetry profiles or cyan submarine pipelines. The untraced northern parallel fork near Macallum is not claimed to be reconstructed.
- The source explicitly prints **WGS 1984 UTM Zone 47N**. EPSG:32647 to EPSG:4326 with `always_xy=True` gives longitude, latitude output. Tick labels and their order match the metadata. The rectangular north-up pixel-to-UTM assumption is appropriate for this illustrative map; there is no station or coastline adjustment.
- Independently refitted the four transformation parameters from the six training tick constraints. Largest parameter difference from the author's values: approximately `0.000031` (numerical fitting variation). Every exported rounded coordinate reproduces from the stored pixels and transformation.
- Three longitude and two latitude tick checks are disjoint from the training ticks. Maximum absolute held-out one-dimensional residual is approximately **5.00 m**. This is internal registration consistency, **not absolute alignment accuracy**.
- Independently recalculated point-to-polyline distances for the separate EIA station-table coordinates: **S30 7.39 m**, **S31 15.94 m**. Neither station is used to fit the transformation or snap the route. Because the table's datum is unstated and the source figure lacks exact station-centre symbols, these are plausibility checks, not independent survey-error measurements.
- Source PDF and embedded map SHA-256 values match the metadata. Longitude/latitude bounds are consistent with Penang and no axis reversal is present.

Numerical checks are reproducible with `validate_eia_digitization.py`; its only output is `validation-results.json`. It does not run or overwrite the author's digitization script or files.

## Version and accuracy limits to retain in the UI

The source figure states **LAST MODIFIED: 04 Sep 2025**. Its PDF is hosted in the official site's `2026/03` directory, but that URL date must not be presented as the geometry revision. The separately published CMC2 Plan & Profile title block states **19/12/2025**, revision 00 (checked on physical page 12, Sheet 1A Southbound). That is later than the traced figure. A published date does not prove an older embedded map is the latest design.

Evidence crops: `sources/eia-crs-revision-validation.png` and `sources/plan-profile-revision-validation.png`.

The EIA trace is a useful improvement over the old straight station joins, but its line width, small raster size, version difference, and unverified station-table datum remain limitations. Retain the distinction between this map-derived corridor and the island's older indicative joins. Preserve the visible gap to legacy S19; leave S17 unlocated; do not infer a final construction line or an up-to-date surveyed station position from this audit.

This audit reviewed evidence and computation only. It did not modify runtime code, test the website, or verify a deployment.
