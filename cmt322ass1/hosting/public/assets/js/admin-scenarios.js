import {reviewDates} from './portal-context.js';
import {locale,locales,languageNames,content,formatDate} from './i18n.js';
import {scenarioAdminStrings} from './admin-scenario-strings.js';
import {SCENARIO_IDS,SCENARIO_STATUSES,SCENARIO_TEXT_LIMITS,scenarioChoices} from './scenario-contract.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const scenarioText=(key,vars={})=>Object.entries(vars).reduce((text,[k,v])=>text.replaceAll(`{${k}}`,String(v)),scenarioAdminStrings[locale()][key]??scenarioAdminStrings.en[key]??key);
const s=scenarioText,clone=value=>JSON.parse(JSON.stringify(value)),textFields=Object.keys(SCENARIO_TEXT_LIMITS);
const byId=id=>document.getElementById(id),fieldId=path=>'scenario-'+path.replaceAll('.','-');
const date=value=>{try{return value?formatDate(value):s('original');}catch{return value||s('original');}};
const stationLabel=id=>content(scenarioChoices.find(item=>item.id===id)?.label)||id;
const refreshIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6.1A8 8 0 0 1 19.7 10M4.3 14A8 8 0 0 0 17.9 17.9"/></svg>';
const backIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m10 5-7 7 7 7M3 12h18"/></svg>';
const nextIcon="<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M5 12h14m-6-6 6 6-6 6\"/></svg>";
const externalIcon="<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M8 16 19 5M9 5h10v10\"/></svg>";
const validDate=value=>typeof value==='string'&&!value.startsWith('0000')&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const validTime=value=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export function createScenarioManager({api,render,getSession,announce,common,captureResultFocus}){
  const state={records:[],loaded:false,listLoading:false,listError:'',selectedId:'',record:null,base:null,draft:null,draftUserId:null,history:[],detailLoading:false,detailError:'',contentLanguage:locale(),query:'',saving:false,pending:null,uncertain:false,conflict:false,errors:{},message:'',saveError:'',compare:false,mobileDetail:false};
  let listSequence=0,detailSequence=0,mutationSequence=0;
  const allowed=()=>!!getSession()?.authorized,dirty=()=>!!state.draft&&JSON.stringify(state.draft)!==JSON.stringify(state.base),locked=()=>state.saving||state.uncertain;
  const allowDiscard=()=>!state.saving&&(!state.uncertain&&!dirty()||window.confirm(s(state.uncertain?'pendingLeave':'unsaved')));
  function clear(){listSequence++;detailSequence++;mutationSequence++;Object.assign(state,{records:[],loaded:false,listLoading:false,listError:'',selectedId:'',record:null,base:null,draft:null,draftUserId:null,history:[],detailLoading:false,detailError:'',query:'',saving:false,pending:null,uncertain:false,conflict:false,errors:{},message:'',saveError:'',compare:false,mobileDetail:false});}
  function suspend(){listSequence++;detailSequence++;if(state.listLoading)state.loaded=false;state.listLoading=false;state.detailLoading=false;}
  function resetDraft(){if(state.base)state.draft=clone(state.base);Object.assign(state,{pending:null,uncertain:false,conflict:false,errors:{},message:'',saveError:'',compare:false});}
  function syncURL(){const url=new URL(location.href);url.searchParams.set('section','scenarios');for(const key of ['id','announcement','business'])url.searchParams.delete(key);if(state.selectedId)url.searchParams.set('scenario',state.selectedId);else url.searchParams.delete('scenario');history.replaceState(null,'',url);}
  async function loadList(){
    if(!allowed())return;const seq=++listSequence;state.listLoading=true;state.listError='';render();
    try{const result=await api('/api/admin/scenarios');if(seq!==listSequence||!allowed())return;if(!Array.isArray(result.records)||result.records.length!==SCENARIO_IDS.length||new Set(result.records.map(record=>record.id)).size!==SCENARIO_IDS.length||result.records.some(record=>!SCENARIO_IDS.includes(record.id)))throw new Error('Invalid scenario collection');state.records=result.records;state.loaded=true;}
    catch{if(seq===listSequence&&allowed())state.listError='unavailable';}
    finally{if(seq===listSequence){state.listLoading=false;render();}}
  }
  async function select(id,{keepDraft=false,focus=true}={}){
    if(!allowed()||locked()||!SCENARIO_IDS.includes(id))return;
    if(id!==state.selectedId&&!keepDraft&&!allowDiscard())return;
    const previous=keepDraft?state.draft:null,previousUser=state.draftUserId,seq=++detailSequence;
    Object.assign(state,{selectedId:id,detailLoading:true,detailError:'',saveError:'',message:'',mobileDetail:true});
    if(!keepDraft){state.record=null;state.draft=null;state.base=null;state.errors={};state.conflict=false;state.compare=false;}
    render();
    try{const result=await api('/api/admin/scenarios/'+encodeURIComponent(id));if(seq!==detailSequence||!allowed())return;
      Object.assign(state,{record:result.record,base:clone(result.values),draft:previous||clone(result.values),draftUserId:previous?previousUser:getSession().user.id,history:result.history||[],pending:null,uncertain:false,conflict:false,compare:!!previous,message:previous?'reloaded':''});syncURL();
    }catch(error){if(seq===detailSequence&&allowed())state.detailError=error.status===404?'errorMissing':'unavailable';}
    finally{if(seq===detailSequence){state.detailLoading=false;render();if(focus)byId('scenario-detail-title')?.focus({preventScroll:false});}}
  }
  async function enter(){if(!state.loaded)await loadList();if(!allowed())return;const id=new URL(location.href).searchParams.get('scenario');if(!state.record&&SCENARIO_IDS.includes(id))await select(id,{focus:false});}
  async function refresh(){if(!allowDiscard())return;const seq=++detailSequence,id=state.selectedId;resetDraft();await loadList();if(seq===detailSequence&&id===state.selectedId&&id&&!dirty()&&!locked())await select(id,{focus:false});}
  function validate(){
    const draft=state.draft,errors={};
    if(!SCENARIO_STATUSES.includes(draft.status))errors.status='invalidValue';
    for(const field of ['impactStartAt','impactEndAt','expectedCompletionAt'])if(!validDate(draft[field]))errors[field]='invalidValue';
    if(!errors.impactStartAt&&!errors.impactEndAt&&draft.impactEndAt<draft.impactStartAt)errors.impactEndAt='dateOrder';
    if(!errors.impactStartAt&&!errors.expectedCompletionAt&&draft.expectedCompletionAt<draft.impactStartAt)errors.expectedCompletionAt='completionOrder';
    for(const field of ['dailyStart','dailyEnd'])if(!validTime(draft[field]))errors[field]='invalidValue';
    if(!errors.dailyStart&&!errors.dailyEnd&&draft.dailyEnd<=draft.dailyStart)errors.dailyEnd='timeOrder';
    for(const field of textFields)for(const lang of locales){const value=String(draft[field]?.[lang]||'').trim();if(!value)errors[`${field}.${lang}`]='required';else if([...value].length>SCENARIO_TEXT_LIMITS[field])errors[`${field}.${lang}`]='tooLong';}
    return errors;
  }
  function focusError(){const path=Object.keys(state.errors)[0];if(!path)return;const lang=path.split('.')[1];if(locales.includes(lang))state.contentLanguage=lang;render();byId(fieldId(path))?.focus();}
  async function save(){
    if(!allowed()||state.saving||state.conflict||!state.record||!state.draft)return;
    if(state.pending)return execute();if(!dirty())return;
    state.errors=validate();state.message='';state.saveError='';if(Object.keys(state.errors).length){state.saveError='invalid';focusError();return;}
    try{state.pending={operation:'edit',path:'/api/admin/scenarios/'+encodeURIComponent(state.record.id),payload:{expectedVersion:state.record.version,expectedUserId:state.draftUserId,actionId:crypto.randomUUID(),values:clone(state.draft)}};}catch{state.saveError='errorSave';render();return;}
    await execute();
  }
  async function execute(){
    if(!allowed()||state.saving||!state.pending)return;const seq=++mutationSequence,request=state.pending;
    state.saving=true;state.message='';state.saveError='';render();
    const canFocusResult=captureResultFocus();
    try{const result=await api(request.path,{method:'POST',body:JSON.stringify(request.payload)});if(seq!==mutationSequence||!allowed())return;
      if(getSession().user?.id!==request.payload.expectedUserId){clear();render();return;}
      const refreshList=state.listLoading;listSequence++;state.listLoading=false;
      Object.assign(state,{record:result.record,selectedId:result.record.id,base:clone(result.values),draft:clone(result.values),draftUserId:request.payload.expectedUserId,history:result.history||[],pending:null,uncertain:false,conflict:false,compare:false,errors:{},message:'saved'});
      state.records=state.records.map(record=>record.id===result.record.id?result.record:record);syncURL();announce(s('saved'));
      try{const channel=new BroadcastChannel('mutialine-scenarios');channel.postMessage({type:'changed'});channel.close();}catch{}
      if(refreshList)loadList();
    }catch(error){if(seq!==mutationSequence||!allowed())return;
      if(error.status===401||error.status===403||error.code==='sessionChanged'){clear();return;}
      if(error.status===409){state.pending=null;state.uncertain=false;state.conflict=true;state.saveError='conflict';}
      else if(error.status===400&&!state.uncertain){state.pending=null;state.errors=Object.fromEntries(Object.entries(error.errors||{}).map(([path,code])=>[path,['required','tooLong','dateOrder','timeOrder','completionOrder'].includes(code)?code:'invalidValue']));state.saveError=Object.keys(state.errors).length?'invalid':'errorSave';}
      else if(error.status>=400&&error.status<500&&!state.uncertain){state.pending=null;state.saveError=error.status===404?'errorMissing':'errorSave';}
      else{state.uncertain=true;state.saveError='pendingOperation';}
    }finally{if(seq===mutationSequence){
      const focusResult=allowed()&&getSession().user?.id===request.payload.expectedUserId&&canFocusResult();
      state.saving=false;render();
      if(focusResult&&canFocusResult()){if(Object.keys(state.errors).length)focusError();else byId(state.uncertain?'scenario-retry-operation':state.saveError?'scenario-save-error':'scenario-save-success')?.focus();}
    }}
  }
  function errorHTML(path){return state.errors[path]?`<span class="admin-field-error" id="${fieldId(path)}-error">${esc(s(state.errors[path],{max:SCENARIO_TEXT_LIMITS[path.split('.')[0]]}))}</span>`:'';}
  function fieldAttrs(path){return `${state.errors[path]?'aria-invalid="true" aria-describedby="'+fieldId(path)+'-error"':''} ${locked()?'disabled':''}`;}
  function dateField(key,type){return `<div class="admin-field"><label for="${fieldId(key)}">${esc(s(key))}</label><input id="${fieldId(key)}" type="${type}" data-scenario-field="${key}" value="${esc(state.draft[key])}" ${fieldAttrs(key)} required>${errorHTML(key)}</div>`;}
  function textField(key){const lang=state.contentLanguage,path=`${key}.${lang}`,value=state.draft[key]?.[lang]||'';return `<div class="admin-field"><div class="notice-field-heading"><label for="${fieldId(path)}">${esc(s(key))}</label><span class="admin-field-count" id="${fieldId(path)}-count">${[...value].length} / ${SCENARIO_TEXT_LIMITS[key]}</span></div><textarea id="${fieldId(path)}" rows="${key==='description'?5:3}" data-scenario-field="${path}" lang="${lang}" ${fieldAttrs(path)} required>${esc(value)}</textarea>${errorHTML(path)}</div>`;}
  function renderList(){const query=state.query.trim().toLocaleLowerCase(),records=state.records.filter(record=>!query||[record.id,record.stationId,...Object.values(record.title||{})].join(' ').toLocaleLowerCase().includes(query));
    return `<section class="admin-list-panel notice-list-panel" aria-labelledby="scenario-list-title" aria-busy="${state.listLoading}"><div class="admin-list-heading"><h2 id="scenario-list-title">${esc(s('collection'))}</h2><span class="admin-total">${state.listLoading?esc(common('loading')):esc(locale()==='en'&&records.length===1?'1 scenario':s('count',{count:records.length}))}</span></div><div class="notice-search"><label class="sr-only" for="scenario-search">${esc(s('search'))}</label><input type="search" id="scenario-search" value="${esc(state.query)}" placeholder="${esc(s('searchHint'))}" autocomplete="off"></div>
    ${state.listError?`<div class="admin-empty"><p role="alert">${esc(s(state.listError))}</p><button class="admin-button" data-scenario-action="list-retry">${esc(common('retry'))}</button></div>`:state.listLoading?`<div class="admin-empty" role="status">${esc(common('loading'))}</div>`:records.length?`<ul class="admin-record-list">${records.map(record=>`<li><button class="admin-record-button" id="scenario-record-${esc(record.id)}" data-scenario-record="${esc(record.id)}" aria-current="${record.id===state.selectedId}" ${locked()?'disabled':''}><span class="admin-record-title">${esc(content(record.title))}</span><span class="admin-record-meta admin-record-context"><span>${esc(stationLabel(record.id))}</span><span class="admin-badge admin-badge-status" data-status="${esc(record.status)}">${esc(s(record.status))}</span></span><span class="admin-record-meta admin-record-timing"><time datetime="${esc(record.impactStartAt)}">${esc(record.impactStartAt)}</time><span aria-hidden="true">–</span><time datetime="${esc(record.impactEndAt)}">${esc(record.impactEndAt)}</time></span><span class="admin-record-meta admin-record-reference"><span class="admin-record-id">${esc(record.id)}</span><span>${esc(s('version',{version:record.version||0}))}</span></span></button></li>`).join('')}</ul>`:`<div class="admin-empty"><p>${esc(s(query?'noResults':'empty'))}</p></div>`}</section>`;
  }
  function renderStatus(){return `${state.message?`<p id="scenario-save-success" class="admin-message" role="status" tabindex="-1">${esc(s(state.message))}</p>`:''}${state.saveError?`<div id="scenario-save-error" class="admin-message admin-message-error" role="alert" tabindex="-1">${esc(s(state.saveError))}${state.conflict?`<button type="button" class="admin-button" data-scenario-action="reload">${esc(s('reload'))}</button>`:''}${state.uncertain?`<button type="button" id="scenario-retry-operation" class="admin-button" data-scenario-action="retry-operation" ${state.saving?'disabled':''}>${esc(s(state.saving?'saving':'retryOperation'))}</button>`:''}</div>`:''}`;}
  function renderCompare(){if(!state.compare||!state.base)return '';const lang=state.contentLanguage;return `<details class="notice-compare" data-admin-disclosure="scenario-compare-${esc(state.record.id)}"><summary>${esc(s('latest'))} · ${esc(languageNames[lang])}</summary><dl>${textFields.map(key=>`<div><dt>${esc(s(key))}</dt><dd lang="${lang}">${esc(state.base[key]?.[lang])}</dd></div>`).join('')}</dl><p class="admin-help">${esc(s(state.base.status))} · ${esc(state.base.impactStartAt)} — ${esc(state.base.impactEndAt)} · ${esc(state.base.dailyStart)}–${esc(state.base.dailyEnd)}</p><p class="admin-help">${esc(s('expectedCompletionAt'))}: ${esc(state.base.expectedCompletionAt)}</p></details>`;}
  function renderDetail(){
    if(state.detailLoading)return `<section class="admin-detail"><div class="admin-empty admin-detail-placeholder" role="status"><h2 id="scenario-detail-title">${esc(common('loading'))}</h2></div></section>`;
    if(state.detailError)return `<section class="admin-detail"><div class="admin-empty"><h2 id="scenario-detail-title">${esc(s('choose'))}</h2><p role="alert">${esc(s(state.detailError))}</p><button class="admin-button" data-scenario-action="detail-retry">${esc(common('retry'))}</button></div></section>`;
    if(!state.record||!state.draft)return `<section class="admin-detail"><div class="admin-empty admin-detail-placeholder"><h2 id="scenario-detail-title">${esc(s('choose'))}</h2><p>${esc(s('chooseHelp'))}</p></div></section>`;
    const record=state.record,lang=state.contentLanguage;
    return `<section class="admin-detail notice-editor" aria-labelledby="scenario-detail-title"><div class="admin-detail-head admin-editor-head"><div class="admin-record-top"><span class="admin-record-id">${esc(record.id)} · ${esc(s('version',{version:record.version}))}</span></div><h2 id="scenario-detail-title" tabindex="-1">${esc(content(record.title))}</h2><div class="notice-detail-links"><a data-leave href="map.html?source=demo&view=streets&station=${encodeURIComponent(record.stationId)}&scenario=${encodeURIComponent(record.id)}&impacts=1&hoarding=1&detour=1&pedestrian=1" target="_blank" rel="noopener">${esc(s('map'))}${externalIcon}</a></div></div>
    <p class="admin-help" id="work-date-review" aria-live="polite">${reviewDates(state.draft,locale())}</p><form id="scenario-edit-form" class="admin-editor-form" novalidate><section class="admin-detail-section admin-editor-context"><h3>${esc(s('fixedDetails'))}</h3><p class="scenario-fixed-location">${esc(stationLabel(record.id))}</p><p class="admin-help notice-map-help">${esc(s('mapHelp'))}</p></section><section class="admin-detail-section admin-editor-settings"><h3>${esc(s('publication'))}</h3><div class="notice-settings-grid scenario-settings-grid"><div class="admin-field"><label for="scenario-status">${esc(s('status'))}</label><select id="scenario-status" data-scenario-field="status" ${fieldAttrs('status')}>${SCENARIO_STATUSES.map(value=>`<option value="${value}" ${state.draft.status===value?'selected':''}>${esc(s(value))}</option>`).join('')}</select>${errorHTML('status')}</div>${dateField('impactStartAt','date')}${dateField('impactEndAt','date')}${dateField('expectedCompletionAt','date')}${dateField('dailyStart','time')}${dateField('dailyEnd','time')}</div></section>
    <section class="admin-detail-section notice-content-section admin-editor-content"><h3>${esc(s('content'))}</h3><p class="admin-help">${esc(s('contentHelp'))}</p><div class="notice-language-tabs" role="group" aria-label="${esc(s('contentLanguage'))}">${locales.map(code=>`<button type="button" id="scenario-content-${code}" data-scenario-language="${code}" lang="${code}" aria-pressed="${lang===code}">${esc(languageNames[code])}${Object.keys(state.errors).some(path=>path.endsWith('.'+code))?' <span aria-hidden="true">!</span>':''}</button>`).join('')}</div><div class="notice-content-fields">${textFields.map(textField).join('')}</div>${renderCompare()}</section>
    <div class="notice-save-panel admin-editor-save"><div class="notice-operation-status admin-editor-state">${renderStatus()}</div><div class="admin-form-footer"><div class="admin-save-context"><span class="admin-draft-label" id="scenario-draft-label" ${dirty()?'':'hidden'}>${esc(s('draft'))}</span><p class="admin-help">${esc(s('allRequired'))}</p></div><button id="scenario-save" class="admin-button admin-button-primary" type="submit" ${locked()||state.conflict||!dirty()?'disabled':''}>${esc(s(state.saving?'saving':'save'))}${nextIcon}</button></div></div></form>
    <details class="notice-history" data-admin-disclosure="scenario-history-${esc(record.id)}"><summary>${esc(s('history'))}<span>${esc(s('version',{version:record.version}))}</span></summary><ol class="admin-activity">${state.history.length?state.history.slice().reverse().map(event=>`<li><div class="admin-activity-top"><strong>${esc(s('version',{version:event.version}))}</strong><time datetime="${esc(event.timestamp)}">${esc(date(event.timestamp))}</time></div><p class="admin-activity-actor">${esc(event.actor?.email||event.actor?.id||'')}</p></li>`).join(''):`<li><strong>${esc(s('original'))}</strong></li>`}</ol></details></section>`;
  }
  function html(){return `<div class="admin-title-row admin-module-heading"><div class="admin-module-intro"><h1>${esc(s('title'))}</h1><p>${esc(s('intro'))}</p></div><button type="button" class="admin-button admin-module-refresh" id="scenario-refresh" data-scenario-action="refresh" aria-label="${esc(common('refresh'))}" ${locked()?'disabled':''}>${refreshIcon}<span class="admin-refresh-text">${esc(common('refresh'))}</span></button></div><button type="button" class="admin-button admin-mobile-back" data-scenario-action="back" ${locked()?'disabled':''}>${backIcon}${esc(s('back'))}</button><div class="admin-workbench notice-workbench">${renderList()}${renderDetail()}</div>`;}
  function input(event){if(event.target.id==='scenario-search'){if(locked()||((dirty()||state.isNew)&&!allowDiscard())){event.target.value=state.query;return true;}
    state.query=event.target.value;
    detailSequence++;Object.assign(state,{selectedId:'',record:null,base:null,draft:null,history:[],detailLoading:false,detailError:'',mobileDetail:false,pending:null,conflict:false,errors:{},message:'',saveError:''});syncURL();
    render();return true;}const path=event.target.dataset.scenarioField;if(!path)return false;if(locked()||!state.draft)return true;const [key,lang]=path.split('.');if(lang)state.draft[key][lang]=event.target.value;else state.draft[key]=event.target.value;
    const review=byId('work-date-review');
    if(review&&['impactStartAt','impactEndAt','currentStatus','status'].includes(key))review.textContent=reviewDates(state.draft,locale());
    state.pending=null;state.message='';byId('scenario-save-success')?.remove();delete state.errors[path];const label=byId('scenario-draft-label');if(label)label.hidden=!dirty();const save=byId('scenario-save');if(save)save.disabled=!dirty()||state.conflict||locked();const count=byId(fieldId(path)+'-count');if(count)count.textContent=`${[...event.target.value].length} / ${SCENARIO_TEXT_LIMITS[key]}`;byId(fieldId(path)+'-error')?.remove();event.target.removeAttribute('aria-invalid');return true;}
  function click(target){
    if(target.dataset.scenarioLanguage){state.contentLanguage=target.dataset.scenarioLanguage;render();byId(target.id)?.focus({preventScroll:true});return true;}
    if(target.dataset.scenarioRecord){if(target.dataset.scenarioRecord===state.selectedId&&state.record){state.mobileDetail=true;render();byId('scenario-detail-title')?.focus();}else select(target.dataset.scenarioRecord);return true;}
    const action=target.dataset.scenarioAction;if(!action)return false;
    if(action==='refresh')refresh();if(action==='list-retry')loadList();if(action==='detail-retry')select(state.selectedId,{keepDraft:!!state.draft});if(action==='reload')select(state.selectedId,{keepDraft:true});if(action==='retry-operation')execute();if(action==='back'&&!locked()){state.mobileDetail=false;render();byId('scenario-record-'+state.selectedId)?.focus();}return true;
  }
  return {state,html,enter,refresh,clear,suspend,dirty,allowDiscard,input,click,save,resetDraft,busy:()=>state.saving,pending:()=>state.uncertain,submit:event=>{if(event.target.id!=='scenario-edit-form')return false;event.preventDefault();save();return true;}};
}
