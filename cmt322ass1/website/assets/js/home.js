import { initLayout, t, content, esc, formatDate, onLocaleChange } from './common.js';
import { announcements, zones } from './data.js';

initLayout('home');
const main = document.getElementById('main');
const latest = [...announcements].sort((a, b) => new Date(b.publishAt) - new Date(a.publishAt) || a.id.localeCompare(b.id)).slice(0, 3);
const features = [
  ['announcements', 'announcements.html', 'info.featureAnnouncements'],
  ['map', 'map.html', 'info.featureMap'],
  ['directory', 'directory.html', 'info.featureDirectory'],
  ['feedback', 'feedback.html', 'info.featureFeedback'],
  ['track', 'track.html', 'info.featureTrack']
];
function icon(name) {
  const paths = {
    announcements: '<path d="M5 5h14v16H5zM8 2v6m8-6v6M8 11h8M8 15h5"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
    directory: '<path d="M4 10v11h16V10M3 10l2-7h14l2 7M3 10c0 3 5 3 5 0 0 3 5 3 5 0 0 3 8 3 8 0M9 21v-7h6v7"/>',
    feedback: '<path d="M4 4h16v12H9l-5 5zM8 8h8M8 12h5"/>',
    track: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
function render() {
  main.innerHTML = `
    <section class="home-intro" aria-labelledby="hero-title">
      <div class="container">
        <div>
          <p class="page-context">${esc(t('info.community'))}</p>
          <h1 id="hero-title">${esc(t('info.heroTitle')).replaceAll('\n', '<br>')}</h1>
          <p class="lead">${esc(t('info.heroText'))}</p>
          <div class="hero-actions"><a class="button" href="map.html">${esc(t('info.exploreMap'))}</a><a class="button button-secondary" href="feedback.html">${esc(t('info.submitFeedback'))}</a></div>
        </div>
        <section class="area-overview" aria-labelledby="area-title"><h2 id="area-title">${esc(t('info.areaOverview'))}</h2><ul>${zones.map(zone => `<li><a href="map.html?zone=${encodeURIComponent(zone.id)}"><span class="area-code">${esc(zone.id)}</span><span class="area-name">${esc(content(zone.name))}</span><span class="badge status-${esc(zone.status)}">${esc(t('status.' + zone.status))}</span></a></li>`).join('')}</ul></section>
      </div>
    </section>
    <div class="container home-content">
      <section class="home-section" aria-labelledby="latest-title">
        <div class="section-heading"><h2 id="latest-title">${esc(t('info.latestTitle'))}</h2><a class="text-link" href="announcements.html">${esc(t('info.viewAll'))}</a></div>
        <div class="announcement-list">${latest.map(item => {
          const places = item.zoneIds.map(id => content(zones.find(zone => zone.id === id)?.name) || id).join(' · ');
          return `<article class="announcement-card"><div class="card-body"><div class="card-meta"><span class="badge badge-${esc(item.category)}">${esc(t(`category.${item.category}`))}</span><span class="sample-tag">${esc(t('common.sample'))}</span><time datetime="${esc(item.publishAt)}">${esc(t('info.published'))} ${esc(formatDate(item.publishAt, false))}</time></div><h3 class="card-title">${esc(content(item.title))}</h3><p class="card-place">${esc(places)}</p><p>${esc(content(item.summary))}</p><p class="announcement-period">${esc(t('info.impactPeriod'))}: <time datetime="${esc(item.impactStartAt)}">${esc(formatDate(item.impactStartAt))}</time> – <time datetime="${esc(item.impactEndAt)}">${esc(formatDate(item.impactEndAt))}</time></p></div><div class="card-footer"><a class="text-link" href="announcements.html?announcement=${encodeURIComponent(item.id)}">${esc(t('info.viewAnnouncement'))}<span class="sr-only">: ${esc(content(item.title))}</span></a></div></article>`;
        }).join('')}</div>
      </section>
      <section class="home-section" aria-labelledby="explore-title"><div class="section-heading"><h2 id="explore-title">${esc(t('info.exploreTitle'))}</h2></div><div class="feature-grid">${features.map(([key, href, description]) => `<a class="feature-card" href="${href}"><span class="feature-icon">${icon(key)}</span><h3>${esc(t(`nav.${key}`))}</h3><p>${esc(t(description))}</p></a>`).join('')}</div></section>
      <section class="feedback-callout" aria-labelledby="feedback-title"><div><h2 id="feedback-title">${esc(t('info.feedbackTitle'))}</h2><p>${esc(t('info.feedbackText'))}</p></div><div class="callout-actions"><a class="button" href="feedback.html">${esc(t('info.submitFeedback'))}</a><a class="text-link" href="track.html">${esc(t('info.trackFeedback'))}</a></div></section>
    </div>`;
}
render();
onLocaleChange(render);
