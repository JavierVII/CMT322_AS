import {isTestRecord,publicationLabel} from './portal-context.js';
import {locale,locales,languageNames,t,content,formatDate} from './i18n.js';
import {stations} from './route-data.js';
import {businessAdminStrings} from './admin-business-strings.js';
import {BUSINESS_CATEGORIES as categories,BUSINESS_STATUSES as worksStatuses,BUSINESS_TEXT_LIMITS as limits,businessEntranceChoices} from './business-contract.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const businessText=(key,vars={})=>Object.entries(vars).reduce((s,[k,v])=>s.replaceAll(`{${k}}`,String(v)),businessAdminStrings[locale()][key]??businessAdminStrings.en[key]??key);
const n=businessText;
const textFields=['name','openingHours','accessNote','locationDescription'];
const clone=value=>JSON.parse(JSON.stringify(value));
const fieldLabel=key=>n(key);
const byId=id=>document.getElementById(id);
const fieldId=path=>'biz-'+path.replaceAll('.','-');
const date=value=>{try{return value?formatDate(value):n('original');}catch{return value||n('original');}};
const stationLabel=id=>`${id} · ${stations.find(item=>item.id===id)?.name||id}`;
const refreshIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6.1 6.1A8 8 0 0 1 19.7 10M4.3 14A8 8 0 0 0 17.9 17.9"/></svg>';
const backIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m10 5-7 7 7 7M3 12h18"/></svg>';
const nextIcon="<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M5 12h14m-6-6 6 6-6 6\"/></svg>";
const externalIcon="<svg viewBox=\"0 0 24 24\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M8 16 19 5M9 5h10v10\"/></svg>";
const addIcon="<svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><path d=\"M12 5v14M5 12h14\"/></svg>";
const entranceLabel=id=>content(businessEntranceChoices.find(item=>item.id===id)?.label)||id;
const entranceStation=id=>businessEntranceChoices.find(item=>item.id===id)?.stationId||'';
const validId=id=>/^DB0[1-8]$/.test(id)||/^BU-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const blankValues=()=>({publication:'test',category:'food',operatingStatus:'operatingDuringWorks',entranceId:'DB01',...Object.fromEntries(textFields.map(field=>[field,Object.fromEntries(locales.map(lang=>[lang,'']))]))});

export function createBusinessManager({api,render,getSession,announce,common,captureResultFocus}) {
  const state={records:[],loaded:false,listLoading:false,listError:'',selectedId:'',record:null,base:null,draft:null,draftUserId:null,history:[],detailLoading:false,detailError:'',contentLanguage:locale(),query:'',filter:'published',isNew:false,confirmation:null,saving:false,pending:null,uncertain:false,conflict:false,conflictTarget:'',errors:{},message:'',saveError:'',compare:false,mobileDetail:false};
  let listSequence=0,detailSequence=0,mutationSequence=0;
  const dirty=()=>!!state.draft&&JSON.stringify(state.draft)!==JSON.stringify(state.base);
  const locked=()=>state.saving||state.uncertain||!!state.confirmation;
  const readOnly=()=>locked()||!!state.record?.deletedAt;
  const allowed=()=>!!getSession()?.authorized;
  const allowDiscard=()=>!state.saving&&(!state.uncertain&&!dirty()||window.confirm(n(state.uncertain?'pendingLeave':'unsaved')));
  function clear(){listSequence++;detailSequence++;mutationSequence++;Object.assign(state,{records:[],loaded:false,listLoading:false,listError:'',selectedId:'',record:null,base:null,draft:null,draftUserId:null,history:[],detailLoading:false,detailError:'',query:'',filter:'published',isNew:false,confirmation:null,saving:false,pending:null,uncertain:false,conflict:false,conflictTarget:'',errors:{},message:'',saveError:'',compare:false,mobileDetail:false});}
  function suspend(){listSequence++;detailSequence++;if(state.listLoading)state.loaded=false;state.listLoading=false;state.detailLoading=false;}
  function resetDraft(){if(state.base)state.draft=clone(state.base);Object.assign(state,{pending:null,uncertain:false,conflict:false,conflictTarget:'',confirmation:null,errors:{},message:'',saveError:'',compare:false});}
  function syncURL(){const url=new URL(location.href);url.searchParams.set('section','businesses');url.searchParams.delete('id');url.searchParams.delete('announcement');if(state.isNew)url.searchParams.set('business','new');else if(state.selectedId)url.searchParams.set('business',state.selectedId);else url.searchParams.delete('business');history.replaceState(null,'',url);}
  function createNew(){
    if(!allowed()||locked()||!allowDiscard())return;
    detailSequence++;const base=blankValues();Object.assign(state,{selectedId:'',record:{id:'',version:0,name:clone(base.name),deletedAt:null},base,draft:clone(base),draftUserId:getSession().user.id,history:[],isNew:true,confirmation:null,detailLoading:false,detailError:'',errors:{},pending:null,uncertain:false,conflict:false,conflictTarget:'',compare:false,message:'',saveError:'',mobileDetail:true,filter:'published'});
    syncURL();render();byId('biz-detail-title')?.focus();
  }
  function clearSelection(){detailSequence++;Object.assign(state,{selectedId:'',record:null,base:null,draft:null,draftUserId:null,history:[],isNew:false,confirmation:null,detailLoading:false,detailError:'',errors:{},pending:null,uncertain:false,conflict:false,conflictTarget:'',compare:false,message:'',saveError:'',mobileDetail:false});syncURL();}
  async function loadList(){
    if(!allowed())return;
    const seq=++listSequence;state.listLoading=true;state.listError='';render();
    try{const result=await api('/api/admin/businesses');if(seq!==listSequence||!allowed())return;state.records=result.records||[];state.loaded=true;}
    catch(error){if(seq===listSequence&&allowed())state.listError='unavailable';}
    finally{if(seq===listSequence){state.listLoading=false;render();}}
  }
  async function select(id,{keepDraft=false,focus=true}={}){
    if(!allowed()||locked()||!validId(id))return;
    if(id!==state.selectedId&&!keepDraft&&!allowDiscard())return;
    const previous=keepDraft?state.draft:null,previousUser=state.draftUserId,seq=++detailSequence;
    Object.assign(state,{selectedId:id,isNew:false,confirmation:null,detailLoading:true,detailError:'',saveError:'',message:'',mobileDetail:true});
    if(!keepDraft){state.record=null;state.draft=null;state.base=null;state.errors={};state.conflict=false;state.compare=false;}
    render();
    try{
      const result=await api('/api/admin/businesses/'+encodeURIComponent(id));if(seq!==detailSequence||!allowed())return;
      state.record=result.record;state.base=clone(result.values);state.draft=previous||clone(result.values);state.draftUserId=previous?previousUser:getSession().user.id;state.history=result.history||[];
      Object.assign(state,{pending:null,conflict:false,conflictTarget:'',uncertain:false,compare:!!previous,message:previous?'reloaded':'',filter:result.record.deletedAt?'deleted':'published'});syncURL();
    }catch(error){if(seq===detailSequence&&allowed())state.detailError=error.status===404?'errorMissing':'unavailable';}
    finally{if(seq===detailSequence){state.detailLoading=false;render();if(focus)byId('biz-detail-title')?.focus({preventScroll:false});}}
  }
  async function enter(){if(!state.loaded)await loadList();if(!allowed())return;const id=new URL(location.href).searchParams.get('business');if(!state.record&&id==='new')createNew();else if(!state.record&&id&&validId(id))await select(id,{focus:false});}
  async function refresh(){if(!allowDiscard())return;const seq=++detailSequence,id=state.selectedId;resetDraft();await loadList();if(seq===detailSequence&&id===state.selectedId&&id&&!dirty()&&!locked())await select(id,{focus:false});}
  function validate(){
    const errors={},draft=state.draft;
    for(const field of textFields)for(const lang of locales){const value=String(draft[field]?.[lang]||'').trim();if(!value)errors[`${field}.${lang}`]='required';else if([...value].length>limits[field])errors[`${field}.${lang}`]='tooLong';}
    if(!categories.includes(draft.category))errors.category='invalidValue';
    if(!worksStatuses.includes(draft.operatingStatus))errors.operatingStatus='invalidValue';
    if(!businessEntranceChoices.some(item=>item.id===draft.entranceId))errors.entranceId='invalidValue';
    return errors;
  }
  function focusError(){const first=Object.keys(state.errors)[0];if(!first)return;const lang=first.split('.')[1];if(locales.includes(lang))state.contentLanguage=lang;render();byId(fieldId(first))?.focus();}
  async function save(){
    if(!allowed()||state.saving||state.conflict||!state.record||!state.draft||state.confirmation)return;
    if(state.pending)return execute();
    if(state.record.deletedAt||(!state.isNew&&!dirty()))return;
    state.errors=validate();state.message='';state.saveError='';if(Object.keys(state.errors).length){state.saveError='invalid';focusError();return;}
    try{const operation=state.isNew?'create':'edit';state.pending={operation,path:'/api/admin/businesses'+(state.isNew?'':'/'+encodeURIComponent(state.record.id)),payload:{...(state.isNew?{}:{expectedVersion:state.record.version}),expectedUserId:state.draftUserId,actionId:crypto.randomUUID(),values:clone(state.draft)}};}catch{state.saveError='errorSave';render();return;}
    await execute();
  }
  function requestConfirmation(operation){
    if(!allowed()||locked()||state.conflict||state.isNew||!state.record||!['delete','restore'].includes(operation))return;
    if(operation==='delete'&&state.record.deletedAt||operation==='restore'&&!state.record.deletedAt)return;
    state.confirmation={operation,id:state.record.id,version:state.record.version,expectedUserId:state.draftUserId};state.message='';state.saveError='';render();byId('biz-confirm-cancel')?.focus({preventScroll:false});
  }
  async function confirmOperation(){
    const confirm=state.confirmation;
    if(!allowed()||!confirm||state.saving||state.uncertain)return;
    try{state.pending={operation:confirm.operation,path:'/api/admin/businesses/'+encodeURIComponent(confirm.id)+'/'+confirm.operation,payload:{expectedVersion:confirm.version,expectedUserId:confirm.expectedUserId,actionId:crypto.randomUUID()}};}catch{state.saveError='errorSave';render();return;}
    state.confirmation=null;await execute();
  }
  async function execute(){
    if(!allowed()||state.saving||!state.pending)return;
    const seq=++mutationSequence,request=state.pending;
    const retainedDraft=request.operation==='restore'&&dirty()?clone(state.draft):null;
    state.saving=true;state.saveError='';state.message='';render();
    const canFocusResult=captureResultFocus();
    try{
      const result=await api(request.path,{method:'POST',body:JSON.stringify(request.payload)});
      if(seq!==mutationSequence||!allowed())return;
      if(getSession().user?.id!==request.payload.expectedUserId){clear();render();return;}
      const changedAfter=(request.operation==='delete'&&!result.record.deletedAt)||(['create','edit','restore'].includes(request.operation)&&result.record.deletedAt);
      const message=changedAfter?'confirmedLatest':{create:'created',edit:'saved',delete:'deleted',restore:retainedDraft?'restoredDraft':'restored'}[request.operation];
      Object.assign(state,{selectedId:result.record.id,record:result.record,base:clone(result.values),draft:retainedDraft||clone(result.values),draftUserId:request.payload.expectedUserId,history:result.history||[],isNew:false,confirmation:null,pending:null,uncertain:false,conflict:false,conflictTarget:'',compare:!!retainedDraft,errors:{},message,filter:result.record.deletedAt?'deleted':'published'});
      const refreshList=state.listLoading;listSequence++;state.listLoading=false;
      state.records=state.records.filter(record=>record.id!==result.record.id);state.records.unshift(result.record);
      if(state.query && ![result.record.id,result.record.stationId,...Object.values(result.record.name||{})].join(' ').toLocaleLowerCase().includes(state.query.trim().toLocaleLowerCase())) state.query='';
      syncURL();announce(n(message));
      try{const channel=new BroadcastChannel('mutialine-businesses');channel.postMessage({type:'changed'});channel.close();}catch{}
      if(refreshList)loadList();
    }catch(error){
      if(seq!==mutationSequence||!allowed())return;
      if(error.status===401||error.status===403||error.code==='sessionChanged'){clear();return;}
      if(error.status===409){state.conflictTarget=request.operation==='create'&&error.code==='actionConflict'?'BU-'+request.payload.actionId.toLowerCase():'';state.pending=null;state.uncertain=false;state.conflict=true;state.saveError='conflict';}
      else if(error.status===400&&!state.uncertain){state.pending=null;state.errors=Object.fromEntries(Object.keys(error.errors||{}).map(path=>[path,'invalidValue']));state.saveError=Object.keys(state.errors).length?'invalid':'errorSave';}
      else if(error.status>=400&&error.status<500&&!state.uncertain){state.pending=null;state.saveError=error.status===404?'errorMissing':'errorSave';}
      else{state.uncertain=true;state.saveError='pendingOperation';}
    }finally{if(seq===mutationSequence){
      const focusResult=allowed()&&getSession().user?.id===request.payload.expectedUserId&&canFocusResult();
      state.saving=false;render();
      if(focusResult&&canFocusResult()){if(Object.keys(state.errors).length)focusError();else byId(state.uncertain?'biz-retry-operation':state.saveError?'biz-save-error':'biz-save-success')?.focus();}
    }}
  }
  function errorHTML(path){const code=state.errors[path];return code?`<span class="admin-field-error" id="${fieldId(path)}-error">${esc(n(code,{max:limits[path.split('.')[0]]}))}</span>`:'';}
  function fieldAttrs(path){return `${state.errors[path]?'aria-invalid="true" aria-describedby="'+fieldId(path)+'-error"':''} ${readOnly()?'disabled':''}`;}
  function selectField(key,options){return `<div class="admin-field"><label for="${fieldId(key)}">${esc(n(key==='stationId'?'station':key))}</label><select id="${fieldId(key)}" data-biz-field="${key}" ${fieldAttrs(key)}>${options.map(([value,label])=>`<option value="${value}" ${state.draft[key]===value?'selected':''}>${esc(label)}</option>`).join('')}</select>${errorHTML(key)}</div>`;}
  function inputField(key,type){return `<div class="admin-field"><label for="${fieldId(key)}">${esc(n(key))}</label><input id="${fieldId(key)}" type="${type}" data-biz-field="${key}" value="${esc(state.draft[key])}" ${fieldAttrs(key)} required>${errorHTML(key)}</div>`;}
  function textField(key){const lang=state.contentLanguage,path=`${key}.${lang}`,value=state.draft[key]?.[lang]||'',rows=key==='accessNote'?5:3;return `<div class="admin-field ${key==='name'?'notice-title-field':''}"><div class="notice-field-heading"><label for="${fieldId(path)}">${esc(fieldLabel(key))}</label><span class="admin-field-count" id="${fieldId(path)}-count">${[...value].length} / ${limits[key]}</span></div>${key==='name'?`<input id="${fieldId(path)}" value="${esc(value)}" data-biz-field="${path}" lang="${lang}" ${fieldAttrs(path)} required>`:`<textarea id="${fieldId(path)}" rows="${rows}" data-biz-field="${path}" lang="${lang}" ${fieldAttrs(path)} required>${esc(value)}</textarea>`}${errorHTML(path)}</div>`;}
  function renderList(){
    const query=state.query.trim().toLocaleLowerCase();
    const records=state.records.filter(record=>(state.filter==='deleted'?!!record.deletedAt:!record.deletedAt)&&(!query||[record.id,record.stationId,...Object.values(record.name||{})].join(' ').toLocaleLowerCase().includes(query)));
    return `<section class="admin-list-panel notice-list-panel" aria-labelledby="biz-list-title" aria-busy="${state.listLoading}"><div class="admin-list-heading"><h2 id="biz-list-title">${esc(n('collection'))}</h2><span class="admin-total">${state.listLoading?esc(common('loading')):esc(locale()==='en'&&records.length===1?'1 business':n('count',{count:records.length}))}</span></div>
    <div class="notice-visibility-tabs" role="group" aria-label="${esc(n('visibilityFilter'))}">${['published','deleted'].map(filter=>`<button id="biz-filter-${filter}" type="button" data-biz-filter="${filter}" aria-pressed="${state.filter===filter}" ${locked()?'disabled':''}>${esc(n(filter+'Filter'))}<span>${state.records.filter(record=>filter==='deleted'?!!record.deletedAt:!record.deletedAt).length}</span></button>`).join('')}</div>
    <div class="notice-search"><label class="sr-only" for="biz-search">${esc(n('search'))}</label><input type="search" id="biz-search" value="${esc(state.query)}" placeholder="${esc(n('searchHint'))}" autocomplete="off"></div>
    ${state.listError?`<div class="admin-empty"><p role="alert">${esc(n(state.listError))}</p><button class="admin-button" data-biz-action="list-retry">${esc(common('retry'))}</button></div>`:state.listLoading?`<div class="admin-empty" role="status">${esc(common('loading'))}</div>`:records.length?`<ul class="admin-record-list">${records.map(record=>`<li><button class="admin-record-button" type="button" id="biz-record-${esc(record.id)}" data-biz-record="${esc(record.id)}" aria-current="${record.id===state.selectedId}" ${locked()?'disabled':''}><span class="admin-record-title">${esc(content(record.name))}</span><span class="admin-record-meta admin-record-context"><span>${esc(stationLabel(record.stationId||record.stationIds?.[0]))}</span>${worksStatuses.includes(record.operatingStatus)?`<span class="admin-badge admin-badge-status" data-status="${esc(record.operatingStatus)}">${esc(n(record.operatingStatus))}</span>`:''}</span><span class="admin-record-meta admin-record-reference"><span class="admin-record-id">${esc(record.id)}</span><span>${esc(n('version',{version:record.version||0}))}</span><span class="admin-record-category">${esc(t('category.'+record.category))}</span></span></button></li>`).join('')}</ul>`:`<div class="admin-empty"><p>${esc(n(query?'noResults':state.filter==='deleted'?'emptyDeleted':'emptyPublished'))}</p>${!query&&state.filter==='published'?`<button type="button" class="admin-button" data-biz-action="new" ${locked()?'disabled':''}>${esc(n('newBusiness'))}</button>`:''}</div>`}</section>`;
  }
  function renderConfirmation(){
    const confirm=state.confirmation;if(!confirm)return '';
    return `<section class="notice-confirm" aria-labelledby="biz-confirm-title"><h3 id="biz-confirm-title">${esc(n(confirm.operation+'Title'))}</h3><p class="notice-confirm-name">${esc(content(state.record.name))}</p><p>${esc(n(confirm.operation+'Help'))}</p>${confirm.operation==='delete'&&dirty()?`<p class="notice-confirm-draft">${esc(n('deleteDraft'))}</p>`:''}<div class="notice-confirm-actions"><button type="button" class="admin-button" id="biz-confirm-cancel" data-biz-action="cancel-confirm">${esc(n('cancel'))}</button><button type="button" class="admin-button ${confirm.operation==='delete'?'admin-button-danger':'admin-button-primary'}" id="biz-confirm-submit" data-biz-action="confirm">${esc(n(confirm.operation==='delete'?'confirmDelete':'confirmRestore'))}</button></div></section>`;
  }
  function renderMutationStatus(){return `${state.message?`<p id="biz-save-success" class="admin-message" role="status" tabindex="-1">${esc(n(state.message))}</p>`:''}${state.saveError?`<div id="biz-save-error" class="admin-message admin-message-error" role="alert" tabindex="-1">${esc(n(state.saveError))}${state.conflict&&(!state.isNew||validId(state.conflictTarget))?`<button class="admin-button" type="button" data-biz-action="reload">${esc(n('reload'))}</button>`:''}${state.uncertain?`<button id="biz-retry-operation" class="admin-button" type="button" data-biz-action="retry-operation" ${state.saving?'disabled':''}>${esc(n(state.saving?'saving':'retryOperation'))}</button>`:''}</div>`:''}`;}
  function renderCompare(){if(!state.compare||!state.base)return '';const lang=state.contentLanguage;return `<details class="notice-compare" data-admin-disclosure="biz-compare-${esc(state.record.id)}"><summary>${esc(n('latest'))} · ${esc(languageNames[lang])}</summary><dl>${textFields.map(key=>`<div><dt>${esc(fieldLabel(key))}</dt><dd lang="${lang}">${esc(state.base[key]?.[lang])}</dd></div>`).join('')}</dl><p class="admin-help">${esc(t('category.'+state.base.category))} · ${esc(n(state.base.operatingStatus))} · ${esc(entranceLabel(state.base.entranceId))}</p></details>`;}
  function renderDetail(){
    if(state.detailLoading)return `<section class="admin-detail"><div class="admin-empty admin-detail-placeholder" role="status"><h2 id="biz-detail-title">${esc(common('loading'))}</h2></div></section>`;
    if(state.detailError)return `<section class="admin-detail"><div class="admin-empty"><h2 id="biz-detail-title">${esc(n('choose'))}</h2><p role="alert">${esc(n(state.detailError))}</p><button class="admin-button" data-biz-action="detail-retry">${esc(common('retry'))}</button></div></section>`;
    if(!state.record||!state.draft)return `<section class="admin-detail"><div class="admin-empty admin-detail-placeholder"><h2 id="biz-detail-title">${esc(n('choose'))}</h2><p>${esc(n('chooseHelp'))}</p></div></section>`;
    const record=state.record,lang=state.contentLanguage;
    const operationStatus=`<div class="notice-operation-status admin-editor-state">${renderMutationStatus()}${state.saving?`<p class="admin-help" role="status">${esc(n({create:'creating',edit:'saving',delete:'deleting',restore:'restoring'}[state.pending?.operation]||'saving'))}</p>`:''}${record.deletedAt?`<p class="admin-help">${esc(n('deletedReadOnly'))} ${esc(n('deletedAt'))}: ${esc(date(record.deletedAt))}</p>`:''}</div>`;
    return `<section class="admin-detail notice-editor" aria-labelledby="biz-detail-title"><div class="admin-detail-head admin-editor-head"><div class="admin-record-top"><span class="admin-record-id">${state.isNew?esc(n('newId')):esc(record.id)+' · '+esc(n('version',{version:record.version}))}</span></div><h2 id="biz-detail-title" tabindex="-1">${esc(state.isNew?n('newTitle'):content(record.name))}</h2>
    ${state.isNew?`<div class="notice-new-intro"><p class="admin-help">${esc(n('newHelp'))}</p><button class="admin-button" type="button" data-biz-action="cancel-new" ${locked()?'disabled':''}>${esc(n('cancel'))}</button></div>`:`<div class="notice-record-actions">${record.deletedAt?`<span class="admin-badge notice-deleted-badge">${esc(n('deletedFilter'))}</span><button type="button" class="admin-button admin-button-primary" id="biz-restore" data-biz-action="restore" ${locked()||state.conflict?'disabled':''}>${esc(n('restore'))}</button>`:`<div class="notice-detail-links"><a data-leave href="directory.html?source=demo&business=${encodeURIComponent(record.id)}" target="_blank" rel="noopener">${esc(n('preview'))}${externalIcon}</a><a data-leave href="map.html?source=demo&view=streets&station=${esc(record.stationId||record.stationIds?.[0])}&impacts=1&entrances=1&pedestrian=1&business=${encodeURIComponent(record.id)}" target="_blank" rel="noopener">${esc(n('map'))}${externalIcon}</a></div><button type="button" class="admin-button notice-delete-button" id="biz-delete" data-biz-action="delete" ${locked()||state.conflict?'disabled':''}>${esc(n('delete'))}</button>`}</div>`}</div>
    ${renderConfirmation()}${record.deletedAt?operationStatus:''}
    <form id="biz-edit-form" class="admin-editor-form" novalidate><section class="admin-detail-section admin-editor-settings"><div class="admin-section-heading"><h3>${esc(n('publication'))}</h3></div><div class="notice-settings-grid business-settings-grid"><div class="admin-field"><label for="biz-publication">${esc(publicationLabel(locale()))}</label><select id="biz-publication" data-biz-field="publication" ${fieldAttrs("publication")}><option value="test" ${isTestRecord({...state.draft,id:state.record.id})?"selected":""}>${esc(publicationLabel(locale(),"test"))}</option><option value="community" ${!isTestRecord({...state.draft,id:state.record.id})?"selected":""}>${esc(publicationLabel(locale(),"community"))}</option></select></div>${selectField('category',categories.map(value=>[value,t('category.'+value)]))}${selectField('operatingStatus',worksStatuses.map(value=>[value,n(value)]))}${selectField('entranceId',businessEntranceChoices.map(item=>[item.id,content(item.label)]))}</div><p class="business-station-context" id="biz-derived-station"><span>${esc(n('derivedStation'))}</span><strong>${esc(stationLabel(entranceStation(state.draft.entranceId)))}</strong></p><p class="admin-help notice-map-help">${esc(n('mapHelp'))}</p></section>
    <section class="admin-detail-section notice-content-section admin-editor-content"><h3>${esc(n('content'))}</h3><p class="admin-help">${esc(n('contentHelp'))}</p><div class="notice-language-tabs" role="group" aria-label="${esc(n('contentLanguage'))}">${locales.map(code=>`<button type="button" id="biz-content-${code}" data-biz-language="${code}" lang="${code}" aria-pressed="${lang===code}">${esc(languageNames[code])}${Object.keys(state.errors).some(path=>path.endsWith('.'+code))?' <span aria-hidden="true">!</span>':''}</button>`).join('')}</div><div class="notice-content-fields">${textFields.map(textField).join('')}</div>${renderCompare()}</section>
    ${!record.deletedAt?`<div class="notice-save-panel admin-editor-save">${operationStatus}<div class="admin-form-footer"><div class="admin-save-context"><span class="admin-draft-label" id="biz-draft-label" ${dirty()?'':'hidden'}>${esc(n('draft'))}</span><p class="admin-help">${esc(n('allRequired'))}</p></div><button id="biz-save" class="admin-button admin-button-primary" type="submit" ${locked()||state.conflict||(!state.isNew&&!dirty())?'disabled':''}>${esc(n(state.saving?'saving':state.isNew?'publish':'save'))}${nextIcon}</button></div></div>`:''}</form>
    ${!state.isNew?`<details class="notice-history" data-admin-disclosure="biz-history-${esc(record.id)}"><summary>${esc(n('history'))}<span>${esc(n('version',{version:record.version}))}</span></summary><ol class="admin-activity">${state.history.length?state.history.slice().reverse().map(event=>`<li><div class="admin-activity-top"><strong>${esc(n('version',{version:event.version}))} · ${esc(n({create:'actionCreate',edit:'actionEdit',delete:'actionDelete',restore:'actionRestore'}[event.operation]||'actionEdit'))}</strong><time datetime="${esc(event.timestamp)}">${esc(date(event.timestamp))}</time></div><p class="admin-activity-actor">${esc(event.actor?.email||event.actor?.id||'')}</p></li>`).join(''):`<li><strong>${esc(n('original'))}</strong></li>`}</ol></details>`:''}</section>`;
  }
  function html(){return `<div class="admin-title-row admin-module-heading"><div class="admin-module-intro"><h1>${esc(n('title'))}</h1><p>${esc(n('intro'))}</p></div><div class="notice-title-actions admin-module-tools"><button type="button" class="admin-button admin-button-primary" id="biz-new" data-biz-action="new" ${locked()?'disabled':''}>${addIcon}${esc(n('newBusiness'))}</button><button type="button" class="admin-button" id="biz-refresh" data-biz-action="refresh" aria-label="${esc(common('refresh'))}" ${locked()?'disabled':''}>${refreshIcon}<span class="admin-refresh-text">${esc(common('refresh'))}</span></button></div></div><button type="button" class="admin-button admin-mobile-back" data-biz-action="back" ${locked()?'disabled':''}>${backIcon}${esc(n('back'))}</button><div class="admin-workbench notice-workbench">${renderList()}${renderDetail()}</div>`;}
  function input(event){if(event.target.id==='biz-search'){if(locked()||((dirty()||state.isNew)&&!allowDiscard())){event.target.value=state.query;return true;}
    state.query=event.target.value;
    clearSelection();
    render();return true;}const path=event.target.dataset.bizField;if(!path)return false;if(readOnly()||!state.draft)return true;const [key,lang]=path.split('.');if(lang)state.draft[key][lang]=event.target.value;else state.draft[key]=event.target.value;state.pending=null;state.message='';byId('biz-save-success')?.remove();delete state.errors[path];const label=byId('biz-draft-label');if(label)label.hidden=!dirty();const save=byId("biz-save");if(save)save.disabled=(!state.isNew&&!dirty())||state.conflict||readOnly();const count=byId(fieldId(path)+'-count');if(count)count.textContent=`${[...event.target.value].length} / ${limits[key]}`;byId(fieldId(path)+'-error')?.remove();event.target.removeAttribute('aria-invalid');if(key==='entranceId'){render();byId('biz-entranceId')?.focus({preventScroll:true});}return true;}
  function click(target){
    if(target.dataset.bizLanguage){state.contentLanguage=target.dataset.bizLanguage;render();byId(target.id)?.focus({preventScroll:true});return true;}
    if(target.dataset.bizFilter){const filter=target.dataset.bizFilter;if(!['published','deleted'].includes(filter)||filter===state.filter||locked()||!allowDiscard())return true;clearSelection();state.filter=filter;render();byId('biz-filter-'+filter)?.focus({preventScroll:true});return true;}
    if(target.dataset.bizRecord){if(target.dataset.bizRecord===state.selectedId&&state.record){state.mobileDetail=true;render();byId('biz-detail-title')?.focus();}else select(target.dataset.bizRecord);return true;}
    const action=target.dataset.bizAction;if(!action)return false;
    if(action==='new')createNew();if(action==='delete'||action==='restore')requestConfirmation(action);if(action==='confirm')confirmOperation();if(action==='retry-operation')execute();
    if(action==='cancel-confirm'){const operation=state.confirmation?.operation;state.confirmation=null;render();byId('biz-'+operation)?.focus({preventScroll:true});}
    if(action==='cancel-new'&&!locked()&&allowDiscard()){clearSelection();render();byId('biz-new')?.focus({preventScroll:true});}
    if(action==='refresh')refresh();if(action==='list-retry')loadList();if(action==='detail-retry')select(state.selectedId,{keepDraft:!!state.draft});if(action==='reload')select(state.conflictTarget||state.selectedId,{keepDraft:true});if(action==='back'&&!locked()){state.mobileDetail=false;render();byId(state.selectedId?'biz-record-'+state.selectedId:'biz-new')?.focus({preventScroll:false});}return true;
  }
  return {state,html,enter,refresh,clear,suspend,dirty,allowDiscard,input,click,save,resetDraft,busy:()=>state.saving,pending:()=>state.uncertain,submit:event=>{if(event.target.id!=='biz-edit-form')return false;event.preventDefault();save();return true;}};
}
