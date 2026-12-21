import { demoBusinesses } from './demo-impact-data.js';

export const BUSINESS_LOCALES = Object.freeze(['en', 'ms', 'zh-Hans', 'zh-Hant']);
export const BUSINESS_CATEGORIES = Object.freeze(['food', 'retail', 'service']);
export const BUSINESS_STATUSES = Object.freeze(['operatingDuringWorks', 'temporarilyClosed']);
export const BUSINESS_TEXT_LIMITS = Object.freeze({ name: 120, openingHours: 300, accessNote: 800, locationDescription: 500 });
export const BUSINESS_SCALAR_FIELDS = Object.freeze(['category', 'operatingStatus', 'entranceId']);
export const BUSINESS_FIELDS = Object.freeze([...BUSINESS_SCALAR_FIELDS, ...Object.keys(BUSINESS_TEXT_LIMITS)]);

const clone = value => JSON.parse(JSON.stringify(value));
function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
// This registry is captured from bundled source evidence, never current business
// content. Renaming, moving or deleting a business cannot modify saved entrances.
const entrances = new Map(demoBusinesses.map(original => [original.id, freeze(clone(original))]));
const NEW_ID = /^BU-[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const isBusinessId = id => typeof id === 'string' && (entrances.has(id) || NEW_ID.test(id));

export const businessEntranceChoices = freeze([...entrances.values()].map(item => ({
  id: item.id, stationId: item.stationId, stationIds: [...item.stationIds], scenarioId: item.scenarioId,
  locationText: clone(item.locationText),
  label: Object.fromEntries(BUSINESS_LOCALES.map(locale => [locale, `${item.stationId} · ${item.locationText[locale]} · ${item.id}`])),
})));

export function businessSeedValues(original) {
  const seed = typeof original === 'string' ? entrances.get(original) : original;
  if (!seed || !entrances.has(seed.id)) return null;
  return Object.fromEntries(BUSINESS_FIELDS.map(field => [field,
    field === 'entranceId' ? seed.id : field === 'name' && typeof seed.name === 'string'
      ? Object.fromEntries(BUSINESS_LOCALES.map(locale => [locale, seed.name])) : clone(seed[field]),
  ]));
}

/** Only these trusted baseline fields locate a business; arbitrary coordinates
 * and station IDs are never accepted as editable business values. */
export function trustedBusinessFields(entranceId) {
  const seed = entrances.get(entranceId);
  if (!seed) return null;
  const fields = ['sourceType', 'example', 'asOf', 'stationId', 'stationIds', 'scenarioId', 'locationText',
    'geometry', 'entrance', 'entranceReference', 'geometryProvenance', 'relationship', 'sources', 'checkedOn'];
  return { entranceId, ...Object.fromEntries(fields.map(field => [field, clone(seed[field])])) };
}
