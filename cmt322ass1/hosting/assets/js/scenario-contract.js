import { demoScenarios } from './demo-impact-data.js';

export const SCENARIO_LOCALES = Object.freeze(['en', 'ms', 'zh-Hans', 'zh-Hant']);
export const SCENARIO_IDS = Object.freeze(['DEMO-S07', 'DEMO-S08', 'DEMO-S09', 'DEMO-S19', 'DEMO-S20']);
export const SCENARIO_STATUSES = Object.freeze(['planned', 'inProgress', 'completed']);
export const SCENARIO_TEXT_LIMITS = Object.freeze({ description: 1500, vehicleAccess: 800, pedestrianAccess: 800, businessAccess: 800 });
export const SCENARIO_SCALAR_FIELDS = Object.freeze(['status', 'impactStartAt', 'impactEndAt', 'expectedCompletionAt', 'dailyStart', 'dailyEnd']);
export const SCENARIO_FIELDS = Object.freeze([...SCENARIO_SCALAR_FIELDS, ...Object.keys(SCENARIO_TEXT_LIMITS)]);

const clone = value => JSON.parse(JSON.stringify(value));
function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
// Saved map evidence is independent from editable work descriptions and dates.
const originals = new Map(demoScenarios.map(item => [item.id, freeze(clone(item))]));
export const isScenarioId = id => typeof id === 'string' && SCENARIO_IDS.includes(id);
export const scenarioChoices = freeze(SCENARIO_IDS.map(id => {
  const item = originals.get(id);
  return { id, stationId: item.stationId, stationIds: [...item.stationIds], locationText: clone(item.locationText), title: clone(item.title),
    label: Object.fromEntries(SCENARIO_LOCALES.map(locale => [locale, `${item.stationId} · ${item.locationText[locale]}`])) };
}));

export function scenarioSeedValues(original) {
  const seed = originals.get(typeof original === 'string' ? original : original?.id);
  if (!seed) return null;
  return Object.fromEntries(SCENARIO_FIELDS.map(field => [field,
    field === 'dailyStart' ? '08:00' : field === 'dailyEnd' ? '18:00' : clone(seed[field]),
  ]));
}

export function trustedScenarioFields(id) {
  const seed = originals.get(id);
  if (!seed) return null;
  // Relationship lists are derived from current announcement/business records,
  // not the obsolete bundled announcementIds/businessIds arrays.
  const fields = ['sourceType', 'example', 'asOf', 'id', 'stationId', 'stationIds', 'name', 'title', 'locationText',
    'geometry', 'roadNetwork', 'closedRoadName', 'geometryProvenance', 'sources', 'checkedOn'];
  return Object.fromEntries(fields.map(field => [field, clone(seed[field])]));
}
