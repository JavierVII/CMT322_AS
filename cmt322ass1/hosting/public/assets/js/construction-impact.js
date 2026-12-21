import { impacts } from './data.js';
import { stations } from './route-data.js';
import { content, esc, locale } from './common.js';
import { impactStrings } from './impact-strings.js';
import { sourceStatus } from './source-status.js';

export function filterImpacts({type='all',onlySelected=false,stationId}) {
  return impacts.filter(item=>(type==='all'||item.type===type)&&(!onlySelected||item.stationIds.includes(stationId)));
}

export function mountConstructionImpact(container,{state,stationId,onChange}) {
  const words=()=>impactStrings[locale()]??impactStrings.en;
  let selected=stationId;
  function render() {
    const r=words(), rows=filterImpacts({...state,stationId:selected});
    container.hidden=!state.visible;
    container.innerHTML=`<section class="construction-panel" aria-labelledby="construction-title">
      <header class="construction-heading"><div><h2 id="construction-title">${esc(r.title)}</h2><p>${esc(r.intro)}</p></div><span class="construction-count" role="status">${rows.length} ${esc(r.count)}</span></header>
      <div class="construction-controls"><div class="filter-bar" role="group" aria-label="${esc(r.filter)}">${['all','roadClosure','works','pedestrian'].map(type=>`<button type="button" class="filter-button" data-impact-type="${type}" aria-pressed="${state.type===type}">${esc(type==='all'?r.allTypes:r[type])}</button>`).join('')}</div>
      <label class="construction-scope">${esc(r.filter)}<select id="impact-location-filter"><option value="all" ${!state.onlySelected?'selected':''}>${esc(r.all)}</option><option value="selected" ${state.onlySelected?'selected':''}>${esc(r.selected)} · ${esc(selected)}</option></select></label></div>
      <p class="construction-context">${esc(r.context)}</p>
      <p class="construction-geometry-note">${esc(r.noGeometry)}</p>
      <div class="construction-records">${rows.length?rows.map(item=>`<details class="construction-record" data-impact-record="${esc(item.id)}" ${state.expanded.has(item.id)?'open':''}>
        <summary><span><span class="construction-kind">${esc(r[sourceStatus(item)])} · ${esc(r[item.type]??r.works)}</span><strong>${esc(content(item.title))}</strong><span>${esc(content(item.locationText))}</span><span class="construction-period">${esc(content(item.sourceWindow)||r.undated)}</span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
        <div class="construction-record-body"><p>${esc(content(item.summary))}</p><dl><div><dt>${esc(r.period)}</dt><dd>${esc(content(item.sourceWindow)||r.undated)}</dd></div>
        ${[['road',item.roadAccess],['walking',item.pedestrianAccess],['business',item.businessAccess]].map(([key,value])=>`<div><dt>${esc(r[key])}</dt><dd>${esc(value?content(value):r.unknown)}</dd></div>`).join('')}</dl>
        <p class="construction-association">${esc(item.stationIds.length?r.association:r.unlocated)}${item.stationIds.length?': '+item.stationIds.map(id=>esc(id+' · '+stations.find(s=>s.id===id)?.name)).join(' / '):''}</p>
        <div class="construction-source-links">${item.sources.map(source=>`<a href="${esc(source.url)}" target="_blank" rel="noopener">${esc(source.title)}</a>`).join('')}</div>
        <a class="text-link" href="announcements.html?source=official&amp;announcement=${encodeURIComponent(item.announcementId??item.id)}">${esc(r.details)}</a></div>
      </details>`).join(''):`<div class="construction-empty"><p>${esc(r.empty)}</p>${state.onlySelected?`<button type="button" class="text-link" id="impact-show-all">${esc(r.showAll)}</button>`:''}</div>`}</div>
    </section>`;
    container.querySelectorAll('[data-impact-record]').forEach(node=>node.addEventListener('toggle',()=>{if(node.open)state.expanded.add(node.dataset.impactRecord);else state.expanded.delete(node.dataset.impactRecord);}));
  }
  function click(event) {
    const button=event.target.closest('[data-impact-type]');
    if(button){state.type=button.dataset.impactType;render();container.querySelector(`[data-impact-type="${state.type}"]`)?.focus({preventScroll:true});onChange?.();}
    if(event.target.closest('#impact-show-all')){state.onlySelected=false;render();container.querySelector('#impact-location-filter')?.focus({preventScroll:true});onChange?.();}
  }
  function change(event){if(event.target.id==='impact-location-filter'){state.onlySelected=event.target.value==='selected';render();container.querySelector('#impact-location-filter')?.focus({preventScroll:true});onChange?.();}}
  container.addEventListener('click',click);container.addEventListener('change',change);render();
  return {select(id){selected=id;render();},setVisible(visible){state.visible=visible;container.hidden=!visible;},dispose(){container.removeEventListener('click',click);container.removeEventListener('change',change);}};
}
