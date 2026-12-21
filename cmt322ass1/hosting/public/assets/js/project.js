import {initLayout, t, content, esc, locale, onLocaleChange, setFooterContent} from './common.js';
import {getDataSource, withDataSource} from './navigation-context.js';
import {projectContent, projectSources} from './project-content.js';
import {projectRouteOverview, projectPlacesOverview, mountProjectExplore} from './project-explore.js';

initLayout('project');
const source = getDataSource(location.search);
const pageLink = (page, parameters) => withDataSource(page, source, parameters);
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const exploreState = {selected:'S03',played:false,revealedPlaces:new Set()};
let disposeExplore = () => {};

function render() {
  const focusId = document.querySelector('#main').contains(document.activeElement) ? document.activeElement.id : null;
  const words = projectContent[locale()] || projectContent.en;
  disposeExplore();
  document.querySelector('#main').innerHTML = `<div class="container project-page">
    <header class="project-hero" aria-labelledby="project-page-title">
      <img class="project-hero-image" src="assets/images/ref-penang-panorama.jpg" width="1536" height="864" alt="" fetchpriority="high">
      <div class="project-hero-copy">
        <nav class="project-breadcrumb" aria-label="${esc(t('nav.project'))}"><a id="project-home-link" href="${pageLink('index.html')}#project-title">${esc(words.homeLabel)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(t('nav.project'))}</span></nav>
        <h1 id="project-page-title">${esc(words.title)}</h1>
        <p>${esc(words.intro)}</p>
      </div>
    </header>
    <article class="project-story" aria-labelledby="project-page-title">
      <section class="project-section" aria-labelledby="project-overview-title">
        <h2 id="project-overview-title">${esc(words.overviewTitle)}</h2>
        <div class="project-prose">${words.overview.map(paragraph => `<p>${esc(paragraph)}</p>`).join('')}</div>
      </section>
      ${projectRouteOverview({source,state:exploreState})}
      ${projectPlacesOverview({source})}
      <section class="project-section project-community" aria-labelledby="project-community-title">
        <h2 id="project-community-title">${esc(words.communityTitle)}</h2>
        <div class="project-prose"><p>${esc(words.communityText)}</p><div class="project-actions"><a class="text-link" id="project-map-link" href="${pageLink('map.html', {view:'schematic'})}">${esc(words.mapAction)}${arrow}</a><a class="text-link" id="project-announcements-link" href="${pageLink('announcements.html')}">${esc(words.announcementsAction)}${arrow}</a></div></div>
      </section>
    </article>
  </div>`;
  setFooterContent(() => {
    const current = projectContent[locale()] || projectContent.en;
    return `<details class="project-sources" data-footer-disclosure="project-sources"><summary id="project-sources-summary">${esc(current.sourceTitle)}</summary><p>${esc(current.sourceNote)}</p><ul>${projectSources.map((item,index) => `<li><a id="project-source-${index}" href="${esc(item.url)}">${esc(item.title)}</a><span>${esc(content(item.date))}</span></li>`).join('')}</ul></details>`;
  });
  disposeExplore = mountProjectExplore({root:document.querySelector('.project-page'),source,state:exploreState});
  if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
}

onLocaleChange(render);
render();
