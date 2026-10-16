import { initLayout, t, content, esc, formatDate, onLocaleChange } from './common.js';
import { announcements, zones } from './data.js';

initLayout('home');
const main = document.getElementById('main');
const latest = [...announcements].sort((a, b) => new Date(b.publishAt) - new Date(a.publishAt) || a.id.localeCompare(b.id)).slice(0, 3);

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
  const features = [
    ['announcements', 'announcements.html', 'info.featureAnnouncements'],
    ['map', 'map.html', 'info.featureMap'],
    ['directory', 'directory.html', 'info.featureDirectory'],
    ['feedback', 'feedback.html', 'info.featureFeedback'],
    ['track', 'track.html', 'info.featureTrack']
  ];
  main.innerHTML = `
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero-inner">
        <div class="hero-content">
          <p class="eyebrow">${esc(t('info.community'))}</p>
          <h1 id="hero-title">${esc(t('info.heroTitle')).replaceAll('\n', '<br>')}</h1>
          <p class="lead">${esc(t('info.heroText'))}</p>
          <div class="hero-actions"><a class="button button-light" href="map.html">${esc(t('info.exploreMap'))}<span aria-hidden="true"> ↗</span></a><a class="hero-text-link" href="announcements.html">${esc(t('info.readUpdates'))}<span aria-hidden="true"> →</span></a></div>
          <p class="hero-note">${esc(t('info.heroNote'))}</p>
        </div>
        <div class="hero-art" aria-hidden="true">
          <svg class="hero-route" viewBox="0 0 480 390" fill="none">
            <path d="M70 300h100c45 0 50-70 95-70h70c45 0 55-55 55-100V65" stroke="white" stroke-opacity=".13" stroke-width="67" stroke-linecap="round"/>
            <path d="M70 300h100c45 0 50-70 95-70h70c45 0 55-55 55-100V65" stroke="#EF9F27" stroke-width="5" stroke-linecap="round"/>
            <path d="M100 83v92c0 38 42 55 83 55h135" stroke="white" stroke-opacity=".55" stroke-width="2" stroke-dasharray="7 8"/>
            <path d="m100 83-7 12m7-12 7 12M304 223l14 7-14 7" stroke="white" stroke-opacity=".55" stroke-width="2"/>
            <g fill="#0F6E56" stroke="#EF9F27" stroke-width="5"><circle cx="70" cy="300" r="11"/><circle cx="183" cy="296" r="11"/><circle cx="266" cy="230" r="11"/><circle cx="369" cy="200" r="11"/><circle cx="390" cy="65" r="11"/></g>
            <g fill="white" fill-opacity=".12"><rect x="43" y="132" width="25" height="67" rx="4"/><rect x="137" y="72" width="48" height="68" rx="5"/><rect x="197" y="98" width="42" height="95" rx="5"/><rect x="276" y="88" width="54" height="81" rx="5"/><rect x="307" y="281" width="35" height="50" rx="4"/><rect x="360" y="275" width="54" height="76" rx="5"/></g>
            <circle cx="266" cy="230" r="29" stroke="white" stroke-opacity=".28" stroke-dasharray="3 6"/>
            <path d="M444 323v-26m-13 13h26" stroke="white" stroke-opacity=".36" stroke-width="2"/>
          </svg>
          <span class="hero-art-label">MutiaLine <strong>Hub</strong><span aria-hidden="true"> ↗</span></span>
        </div>
      </div>
    </section>
    <div class="container">
      <aside class="notice home-demo"><span class="notice-symbol" aria-hidden="true">i</span><div><strong>${esc(t('info.demoTitle'))}</strong><p>${esc(t('info.demoText'))}</p></div></aside>
      <section class="home-section" aria-labelledby="latest-title"><div class="section-heading"><div><p class="eyebrow">${esc(t('info.latestEyebrow'))}</p><h2 id="latest-title">${esc(t('info.latestTitle'))}</h2></div><a class="text-link" href="announcements.html">${esc(t('info.viewAll'))}<span aria-hidden="true"> →</span></a></div>
        <div class="grid-3">${latest.map(item => {
          const places = item.zoneIds.map(id => content(zones.find(zone => zone.id === id)?.name) || id).join(' · ');
          return `<article class="card announcement-card"><div class="card-body"><div class="card-meta"><span class="badge badge-${esc(item.category)}">${esc(t(`category.${item.category}`))}</span><span class="sample-tag">${esc(t('common.sample'))}</span></div><h3 class="card-title">${esc(content(item.title))}</h3><p>${esc(content(item.summary))}</p><p class="card-place">${esc(places)}</p><p class="card-date"><span>${esc(t('info.published'))}</span> <time datetime="${esc(item.publishAt)}">${esc(formatDate(item.publishAt, false))}</time></p></div><div class="card-footer"><a class="text-link" href="announcements.html?announcement=${encodeURIComponent(item.id)}">${esc(t('info.viewAnnouncement'))}<span aria-hidden="true"> →</span><span class="sr-only">: ${esc(content(item.title))}</span></a></div></article>`;
        }).join('')}</div>
      </section>
      <section class="home-section" aria-labelledby="explore-title"><div class="section-heading"><div><p class="eyebrow">${esc(t('info.exploreEyebrow'))}</p><h2 id="explore-title">${esc(t('info.exploreTitle'))}</h2></div></div><div class="feature-grid">${features.map(([key, href, description], i) => `<a class="feature-card" href="${href}"><div class="feature-card-top"><span class="feature-icon">${icon(key)}</span><span class="feature-number">0${i + 1}</span></div><h3>${esc(t(`nav.${key}`))}<span aria-hidden="true"> ↗</span></h3><p>${esc(t(description))}</p></a>`).join('')}</div></section>
      <section class="feedback-callout" aria-labelledby="feedback-title"><div><p class="eyebrow">${esc(t('info.feedbackEyebrow'))}</p><h2 id="feedback-title">${esc(t('info.feedbackTitle'))}</h2><p>${esc(t('info.feedbackText'))}</p></div><div class="callout-actions"><a class="button" href="feedback.html">${esc(t('info.submitFeedback'))}<span aria-hidden="true"> →</span></a><a class="text-link" href="track.html">${esc(t('info.trackFeedback'))}<span aria-hidden="true"> →</span></a></div></section>
    </div>`;
}

render();
onLocaleChange(render);
