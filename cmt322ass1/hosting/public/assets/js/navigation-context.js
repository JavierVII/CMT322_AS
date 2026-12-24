/** Public navigation context only; feedback content and private query keys never belong in URLs. */
export const getDataSource = search => new URLSearchParams(search).get('source') === 'official' ? 'official' : 'demo';

export function withDataSource(page, source, parameters = {}) {
  const query = new URLSearchParams({ source: source === 'official' ? 'official' : 'demo' });
  // Only the non-content identifiers used by the public feedback/map flow belong in URLs.
  for (const key of ['id', 'station', 'view']) {
    const value = parameters[key];
    if (typeof value === 'string' && value) query.set(key, value);
  }
  return `${page}?${query}`;
}

// A map preview opens one shop inside its station's directory. Closing the
// detail dialog removes only the business parameter, leaving this filter intact.
export function businessDirectoryLink(source, businessId, stationId) {
  const base = withDataSource('directory.html', source);
  const station = stationId ? `&station=${encodeURIComponent(stationId)}` : '';
  return `${base}&business=${encodeURIComponent(businessId)}${station}`;
}
