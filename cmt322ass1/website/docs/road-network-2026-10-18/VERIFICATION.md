# Independent road-network verification · 2026-10-18

The five selected course scenarios pass the checks described below, with the stated limits. The vehicle diversions and walking connections reconstruct from consecutive nodes in the saved OpenStreetMap ways. They are no longer lines offset from the reference station coordinates. The closures, working dates, business identities and access-point assignments remain fictional coursework.

This review independently reads `selected-routes.json` and `sources/*.osm` in `independent_verify.py`. It does not import or run the route selector/exporter or reuse their geometry-checking functions. The machine-readable output is `geometry-verification.json`. Its `routesSha256` binds the result to the exact selected JSON bytes; each scenario records the SHA-256 of its raw OSM file. Node regression tests also compare the runtime `roadScenarios` export with that selection.

## Results

Lengths below are independent geometric lengths in WGS84 / UTM zone 47N, rounded to metres. They are not surveyed distances or travel instructions. Minor differences from the export's approximate lengths are expected.

| Background station | Selected candidate | Vehicle / walking edges | Vehicle / walking length | Building / water objects checked | Result |
|---|---|---:|---:|---:|---|
| S07 Jalan Tengah | S07c0 | 28 / 26 | 577m / 572m | 144 / 1 | Pass with limits |
| S08 SPICE | S08c0 | 26 / 16 | 458m / 409m | 219 / 2 | Pass with limits |
| S09 Bukit Jambul | S09c0 | 16 / 18 | 364m / 260m | 140 / 1 | Pass with limits |
| S19 Macallum | S19c0 | 16 / 10 | 284m / 224m | 776 / 4 | Pass with limits |
| S20 KOMTAR | S20c1 | 32 / 28 | 453m / 437m | 996 / 1 | Pass with limits |

- Every route coordinate exactly matches its saved raw node coordinate. Every step uses adjacent nodes of the declared way, in the declared direction. Successive steps meet at the same node ID; a visual crossing alone is not accepted as connectivity.
- Both the vehicle and walking route start at closure endpoint A and finish at endpoint B. Neither uses any closed edge in either direction.
- Recorded motor access and one-way constraints pass. The S07 route encounters the from/via conditions of restriction relations `10843326` and `17038587` and does not violate them. Other selected vehicle routes have no applicable restriction transition in these snapshots.
- No selected vehicle/walking segment intersects the interior of a downloaded building/building-part, water polygon, or fictional work envelope under the audit tolerance. The work envelopes also do not overlap the checked obstacle interiors.
- All eight fictional shop access points equal saved OSM node coordinates, lie on their referenced raw way and the selected walking chain, and are outside the work envelope. These are network access points, not verified shop doors.
- No selected edge has a `bridge`, `tunnel` or `layer` tag, and no unresolved conditional access or node barrier was found on the selected paths. Missing tags are not proof of ground-level position or unrestricted present-day use.

## Spatial check and incomplete objects

Closed raw ways and complete building/water multipolygon relations are assembled independently. Coordinates are projected to EPSG:32647 before spatial intersection tests. Polygon interiors are inset by 0.02m to avoid treating a numerical boundary touch as entry; line overlap greater than 0.01m and area overlap greater than 0.01m² are reported. Invalid polygons would be recorded and repaired only for the audit; none required that repair in these snapshots.

Two downloaded multipolygons have missing **inner** members. Neither was silently completed or counted as a complete obstacle. Their complete outer envelopes were separately reconstructed to bound the uncertainty:

| Object | Missing inner way | Vehicle distance from complete outer envelope | Walking distance | Work-envelope distance |
|---|---|---:|---:|---:|
| S08 relation `15518768` | `1148366663` | 415.21m | 441.59m | 452.87m |
| S20 relation `13284837` | `988994884` | 627.65m | 630.51m | 708.92m |

The missing holes cannot affect the selected routes because those routes and envelopes lie outside and far from each complete outer boundary. This only resolves those two known incomplete objects. It does not establish completeness of OSM mapping in the surrounding area.

## Regression and reproduction

From the website directory, run:

```powershell
$env:PYTHONPATH='E:/web/.tools/road-qa'
& 'C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' -W ignore::DeprecationWarning docs/road-network-2026-10-18/independent_verify.py
node --test tests/*.test.mjs
```

The spatial audit uses Shapely and pyproj as local development tools. The website and Node tests do not require those Python packages. `tests/road-network.test.mjs` independently parses the raw XML with built-in Node APIs and checks raw coordinates, adjacency, access, one-way direction, turn restrictions, A/B rejoining, closed-edge avoidance, access-node membership, source hashes and the binding to the spatial audit. Negative fixtures confirm that jumps, private access, reverse one-way travel, forbidden node-via/way-via turns and U-turns are rejected. Changes to the selected geometry or raw snapshots require a fresh spatial audit.

The existing demo tests retain course-data counts, four-language content, fictional/official separation and historical-feedback identity checks. Map-adapter tests cover source updates, A/B endpoints hiding with the vehicle layer, entrances hiding with the walking layer, station/source switching, bounds fitting, queued callbacks after disposal and container-resize observer cleanup. These are data/lifecycle tests; they do not test live tiles, WebGL rendering, real devices or live traffic.

Execution recorded on 2026-10-18: the independent spatial audit passed all five selections; the full `node --test tests/*.test.mjs` suite passed **87/87**, with no skipped tests. This record does not claim browser or deployment acceptance.

## Limits and attribution

The checks establish consistency with the **downloaded OSM snapshot**, not a navigation guarantee. Unmapped buildings, gates, access changes, turn restrictions or physical obstructions may exist. A mapped road corridor used by a walking example does not establish a separate pavement, a safe crossing or step-free access. In particular S19's walking example consists of road corridors. Business names, operations, dates and work-envelope dimensions are coursework inventions, not statements about real premises or government works.

Source geometry: [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). The relevant tagging interpretations are [oneway](https://wiki.openstreetmap.org/wiki/Key:oneway), [access](https://wiki.openstreetmap.org/wiki/Key:access), [turn restrictions](https://wiki.openstreetmap.org/wiki/Relation:restriction) and [layer](https://wiki.openstreetmap.org/wiki/Key:layer). Live routing, site inspection and official diversion approval were not performed by this audit.
