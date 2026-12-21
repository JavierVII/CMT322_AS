// Integrate only the reviewed source-derived line; station coordinates are unchanged.
// Run from the website directory after regenerating/reviewing the digitization.
import { readFile, writeFile } from 'node:fs/promises';
import { geographicSources, geographicStations, geographicRoute } from '../../assets/js/route-geography.js';

const base = new URL('./', import.meta.url);
const traced = JSON.parse(await readFile(new URL('eia-segment2-digitized-reference.geojson', base), 'utf8'));
if (traced.properties.accuracy !== 'EIA-map-digitized-reference') throw new Error('Unexpected evidence classification');
geographicSources.planProfile = 'https://laluanmutiara.mymrt.com.my/wp-content/uploads/2026/02/01-PML-Table-Document_Plan-and-Profile_watermark.pdf';
const s17 = geographicStations.find(station => station.id === 'S17');
s17.note = 'Checked 2026-10-18: the current official page names Fisherman’s Wharf and Hean Chooi Temple nearby, but the checked sources establish no station coordinate. The 2026 station-context PDF covers S30/S31 and depot only. A legacy SKY CAB footprint and a groundbreaking venue are not verified counterparts; no coordinate is substituted.';
s17.verificationDate = '2026-10-18';
geographicRoute.name = 'Mutiara Line references with separate geometry provenance';
geographicRoute.metadata.warning = 'The cross-sea line is digitized from a map last modified 2025-09-04 in the 2026 EIA, not a final engineering centreline. Island lines still join legacy station references. S17 is unlocated. No station snapping, inferred connector or surveyed elevation is supplied.';
const mainland = {
  ...traced,
  id: 'mainland',
  properties: {
    ...traced.properties,
    id: 'mainland',
    branch: 'mainland',
    stationIds: ['S19', 'S30', 'S31'],
    stationIdsMeaning: 'Topological branch membership only; station points are not trace vertices.',
    missingStationIds: [],
    horizontalAccuracyMetres: null,
    note: 'Registered from the map-frame ticks on EIA physical page 78 / printed page 76. Source map revised 2025-09-04. Later public-inspection drawings dated 2025-12-19 were reviewed separately but not georeferenced or merged. Terminal track extends beyond S31. Existing station points were neither moved nor used to fit the trace.'
  }
};
geographicRoute.features = [geographicRoute.features.find(feature => feature.id === 'island'), mainland];
const header = `/**
 * Public planning references checked 2026-10-18. Coordinates: [longitude, latitude].
 * S17 is deliberately unlocated. Dashed island lines join earlier station references.
 * The cross-sea reference is digitized from a dated official EIA map, not a final
 * engineering centreline. Sources/registration: docs/alignment-verification-2026-10-18/.
 */\n\n`;
await writeFile(new URL('../../assets/js/route-geography.js', base), header +
  `export const geographicSources = ${JSON.stringify(geographicSources, null, 2)};\n\n` +
  `export const geographicStations = ${JSON.stringify(geographicStations, null, 2)};\n\n` +
  `export const geographicRoute = ${JSON.stringify(geographicRoute, null, 2)};\n`);
console.log('Integrated EIA reference; all station coordinates retained, including null S17.');
