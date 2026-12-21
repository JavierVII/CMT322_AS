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
