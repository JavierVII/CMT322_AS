import {isTestRecord} from './portal-context.js';
import { initLayout, t, content, esc, onLocaleChange, locale, revealReference } from './common.js';
import { communityAnnouncements, loadCommunityAnnouncements, onCommunityAnnouncements, announcementLoadMessage } from './announcement-data.js';
import { renderAnnouncementPoster } from './announcement-poster.js';
import {initialSource,setSourceURL} from './source-controls.js';
import { mountHomeMotion, homeMotionText } from './home-motion.js';
import { projectHomeText } from './project-home.js';
import { homeServiceText } from './home-service-strings.js';

// The homepage is the community service entry; source references live in the footer.
const source='demo';
if(initialSource()==='official')setSourceURL(source);
initLayout('home');
const main = document.getElementById('main');
const pageLink=href=>`${href}?source=${source}`;
const arrow = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 16h21M17 7l9 9-9 9"/></svg>';
const serviceIcons={
  residents:'<path d="m4 13 12-9 12 9M7 11v17h18V11M13 28v-9h6v9"/>',
  travellers:'<rect x="7" y="4" width="18" height="21" rx="5"/><path d="M7 15h18M13 8h6M11 29l2-4m6 0 2 4M11 20h2m6 0h2"/>',
  businesses:'<path d="M5 13h22l-3-8H8l-3 8Zm2 5v10h18V18M12 28v-9h8v9M5 13v2a3.7 3.7 0 0 0 7.4 0 3.6 3.6 0 0 0 7.2 0 3.7 3.7 0 0 0 7.4 0v-2"/>'
};
let disposeMotion = () => {};
const heroState = { active: 0, paused: null };
let projectExpanded=false;
let projectPinned=false;

function mountProjectCard() {
  const card=main.querySelector('.home-project-card');
  const toggle=card.querySelector('#project-reveal-toggle');
  const details=card.querySelector('#project-details');
  let lastPointer='';
  const setExpanded=open=>{
    projectExpanded=open;
    card.classList.toggle('is-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    details.inert=!open;
    details.setAttribute('aria-hidden',String(!open));
  };
  setExpanded(projectExpanded);
  card.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')setExpanded(true);});
  card.addEventListener('pointerleave',event=>{
    if(event.pointerType!=='mouse')return;
    const keyboardFocus=card.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
    setExpanded(projectPinned||keyboardFocus);
  });
  toggle.addEventListener('pointerdown',event=>{lastPointer=event.pointerType;});
  toggle.addEventListener('click',event=>{
    if(event.detail>0&&lastPointer==='mouse'){setExpanded(true);return;}
    const open=!projectExpanded;
    projectPinned=open&&(event.detail===0||lastPointer!=='mouse');
    setExpanded(open);
  });
  card.addEventListener('focusin',event=>{if(event.target.matches(':focus-visible'))setExpanded(true);});
  card.addEventListener('focusout',event=>{
    if(!card.contains(event.relatedTarget)&&!projectPinned&&!card.matches(':hover'))setExpanded(false);
  });
  card.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||!projectExpanded)return;
    event.preventDefault();projectPinned=false;
    toggle.focus({preventScroll:true});setExpanded(false);
  });
}

function render() {
  const focus=document.activeElement?.id;
  const activeId=main.querySelector('[data-hero-slide].is-active')?.id;
  disposeMotion();
  const latest=[...communityAnnouncements()].filter(item=>!isTestRecord(item)).sort((a,b)=>new Date(b.publishAt)-new Date(a.publishAt)||a.id.localeCompare(b.id)).slice(0,3);
  const words = homeMotionText(locale());
  const project = projectHomeText(locale());
  const services = homeServiceText(locale());
  const heroSlides = [
    ...[1,2,3].map(number => ({ id: `community-${number}`, kind: 'community', number, label: words.communityPhoto(number) })),
    ...latest.map(item => ({ id: `announcement-${item.id}`, kind: 'announcement', item, label: content(item.title) }))
  ];
  if(activeId){
    const next=heroSlides.findIndex(slide=>`hero-${slide.id}`===activeId);
    heroState.active=next<0?0:next;
    if(next<0)heroState.remaining=5000;
  }
  const posterSource=(item,mobile,index)=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderAnnouncementPoster(item,locale(),mobile,index,latest.length).svg)}`;
  main.innerHTML = `
    <section class="home-intro" id="latest-title" aria-labelledby="hero-title">
      <div class="container home-hero-frame">
        <div class="hero-photography" role="group" aria-label="${esc(words.slideshow)}">
          ${heroSlides.map((slide, index) => {
            const state = `id="hero-${slide.id}" data-hero-slide data-hero-kind="${slide.kind}" aria-hidden="${index !== heroState.active}" ${index === heroState.active ? '' : 'inert'}`;
            const activeClass = index === heroState.active ? 'is-active' : '';
            if (slide.kind === 'community') return `<div class="hero-slide hero-community-slide ${activeClass}" ${state}><picture><source media="(max-width: 767px)" srcset="assets/images/community-${slide.number}-mobile.png"><img src="assets/images/community-${slide.number}.png" alt="" width="1400" height="825" ${index === 0 ? 'fetchpriority="high"' : 'loading="eager"'}></picture></div>`;
            const item = slide.item;
            return `<a class="hero-slide hero-poster-link ${activeClass}" ${state} href="announcements.html?source=${source}&amp;announcement=${encodeURIComponent(item.id)}"><picture><source media="(max-width: 767px)" srcset="${esc(posterSource(item,true,index-3))}"><img src="${esc(posterSource(item,false,index-3))}" alt="${esc(`${content(item.title)} · ${content(item.locationText)} · ${content(item.sourceWindow)}. ${t('info.viewAnnouncement')}`)}" width="1400" height="825" loading="eager"></picture></a>`;
          }).join('')}
        </div>
        <div class="hero-copy">
          <div class="hero-title-mask"><h1 id="hero-title" class="hero-brand-title">MutiaLine Hub</h1></div>
          <div class="hero-statement-mask"><p class="hero-statement">${words.headline.map(line=>`<span class="hero-line">${esc(line)}</span>`).join('')}</p></div>
          <div class="hero-controls" aria-label="${esc(words.controls)}">
            <div class="hero-dots">${heroSlides.map((slide, index) => `<button type="button" class="hero-dot" id="hero-dot-${slide.id}" data-hero-dot="${index}" aria-label="${esc(`${words.photo(index + 1)}: ${slide.label}`)}" aria-controls="hero-${slide.id}" aria-pressed="${index === heroState.active}"><span></span></button>`).join('')}</div>
            <button type="button" class="hero-pause" id="hero-playback" data-hero-pause aria-label="${esc(words.pause)}"><svg data-pause-icon viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="M5 4h3v12H5zM12 4h3v12h-3z"/></svg><svg data-play-icon viewBox="0 0 20 20" aria-hidden="true" fill="currentColor" hidden><path d="m6 3 11 7-11 7z"/></svg></button>
            <span class="sr-only" data-hero-status aria-live="polite" aria-atomic="true"></span>
            <a class="hero-all-notices" id="hero-all-notices" href="${pageLink('announcements.html')}">${esc(t('info.viewAll'))}${arrow}</a>
          </div>
        </div>
      </div>
    </section>
    <div class="container" id="announcement-load-message">${announcementLoadMessage(locale(),{showEmpty:true})}</div>
    <div class="container home-content">
      <div class="home-section home-community-grid">
      <section class="home-project-card ${projectExpanded?'is-open':''}" aria-labelledby="project-title">
        <img class="home-project-image" src="assets/images/ref-penang-panorama.jpg" alt="" loading="lazy" width="1920" height="1080">
        <button type="button" class="project-card-toggle" id="project-reveal-toggle" aria-label="${esc(project.title)}" aria-expanded="${projectExpanded}" aria-controls="project-details"></button>
        <div class="project-card-copy"><h2 id="project-title">${esc(project.title)}</h2><div class="project-card-details" id="project-details" aria-hidden="${!projectExpanded}" ${projectExpanded?'':'inert'}><div class="project-card-details-inner"><p>${esc(project.introduction)}</p><a id="home-project-link" class="text-link" href="${pageLink('project.html')}">${esc(project.information)}${arrow}</a></div></div></div>
      </section>
      <section class="home-services" id="community-services" aria-labelledby="services-title">
        <h2 id="services-title">${esc(services.title)}</h2>
        <div class="home-service-grid">${[
          ['residents', [['residentsNotices', 'announcements.html'], ['residentsFeedback', 'feedback.html']]],
          ['travellers', [['travellersMap', 'map.html'], ['travellersNotices', 'announcements.html']]],
          ['businesses', [['businessesDirectory', 'directory.html'], ['businessesFeedback', 'feedback.html']]]
        ].map(([group, links]) => `<section class="home-service-group" aria-labelledby="service-${group}"><span class="home-service-icon" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${serviceIcons[group]}</svg></span><div class="home-service-copy"><h3 id="service-${group}">${esc(services[group])}</h3><p>${esc(services[`${group}Text`])}</p><ul class="home-service-links">${links.map(([label, href]) => `<li><a class="text-link" id="service-${label}" href="${pageLink(href)}"><span>${esc(services[label])}</span>${arrow}</a></li>`).join('')}</ul></div></section>`).join('')}</div>
      </section>
      </div>
      <section class="area-overview home-section home-map-feature" aria-labelledby="area-title">
        <div class="home-map-window" data-reveal><img class="home-map-image" src="assets/images/ref-home-transit.jpg" width="1920" height="1081" loading="lazy" alt=""><div class="home-map-overlay"><h2 id="area-title">${esc(project.mapTitle)}</h2><p>${esc(project.mapIntroduction)}</p><a class="home-map-link" href="map.html?source=${source}&amp;view=schematic"><span>${esc(project.mapAction)}</span><span class="home-map-arrow">${arrow}</span></a></div></div>
      </section>
    </div>`;
  disposeMotion = mountHomeMotion(main, locale(), heroState);
  mountProjectCard();
  revealReference(main);
  if(focus){
    const restored=document.getElementById(focus)||(focus.startsWith('hero-')?document.getElementById('hero-dot-community-1'):null);
    restored?.focus({preventScroll:true});
  }
}
render();
onLocaleChange(render);
main.addEventListener('click',event=>{if(event.target.closest('[data-announcement-retry]'))loadCommunityAnnouncements({retry:true});});
onCommunityAnnouncements(({status})=>{
  if(status==='loading')document.getElementById('announcement-load-message').innerHTML=announcementLoadMessage(locale(),{showEmpty:true});
  else render();
});
loadCommunityAnnouncements();
