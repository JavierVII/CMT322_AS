import { stations } from './route-data.js';
import { zones as previousZones } from './legacy-data.js';

const labels = value => ({en:value,ms:value,'zh-Hans':value,'zh-Hant':value});

// A station is a location reference, never evidence that works affect that station.
export const locations = stations.map(station => ({
  id: station.id,
  name: labels(station.name),
  kind: 'planned-station',
  source: station.sources[0],
  provisional: station.provisional
}));

// Read-only names for historical feedback. Never map a Z-code to a real station.
export const legacyLocations = previousZones.map(zone => ({id:zone.id,name:zone.name,kind:'legacy-sample'}));
export const findLocation = id => locations.find(location=>location.id===id) ?? legacyLocations.find(location=>location.id===id);
