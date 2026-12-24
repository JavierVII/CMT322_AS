import {businessDirectoryLink} from './navigation-context.js';
import {testLabel} from './portal-context.js';
const copy = {
  en: { preview:'Business preview', close:'Close business preview', details:'View details', hours:'Opening hours', access:'Entrance & access', choose:'Businesses at this access point', open:'Open during works', closed:'Temporarily closed' },
  ms: { preview:'Ringkasan perniagaan', close:'Tutup ringkasan perniagaan', details:'Lihat butiran', hours:'Waktu operasi', access:'Pintu masuk & akses', choose:'Perniagaan di titik akses ini', open:'Dibuka semasa kerja', closed:'Ditutup sementara' },
  'zh-Hans': { preview:'商家简略信息', close:'关闭商家信息', details:'详细信息', hours:'营业时间', access:'入口与通行', choose:'此接入点的商家', open:'施工期间营业', closed:'暂时停业' },
  'zh-Hant': { preview:'商家簡略資訊', close:'關閉商家資訊', details:'詳細資訊', hours:'營業時間', access:'入口與通行', choose:'此接入點的商家', open:'施工期間營業', closed:'暫時停業' },
};
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const text = (value, lang) => typeof value === 'string' ? value : value?.[lang] ?? value?.en ?? '';
export const businessPreviewWords = lang => copy[lang] ?? copy.en;

export function businessPreviewMarkup(records, id, lang='en', source='demo') {
  const item=records.find(record=>record.id===id);
  if(!item || source!=='demo')return null;
  const words=businessPreviewWords(lang), entrance=item.entranceId || item.id;
  const group=records.filter(record=>(record.entranceId || record.id)===entrance && record.stationId===item.stationId);
  const closed=item.operatingStatus==='temporarilyClosed';
  return `<button type="button" class="business-preview-close" id="business-preview-close" aria-label="${escape(words.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    <h2 id="business-preview-title">${escape(text(item.name,lang))} ${testLabel(item,lang)}</h2>
    <div class="business-preview-scroll">
    <div class="business-preview-meta"><span class="business-preview-status${closed?' is-closed':''}">${escape(closed?words.closed:words.open)}</span><span>${escape(item.stationId)} · ${escape(text(item.locationText,lang))}</span></div>
    ${group.length>1?`<div class="business-preview-choice"><label for="business-preview-choice">${escape(words.choose)}</label><select id="business-preview-choice">${group.map(record=>`<option value="${escape(record.id)}" ${record.id===id?'selected':''}>${escape(text(record.name,lang))} ${testLabel(record,lang)}</option>`).join('')}</select></div>`:''}
    <dl class="business-preview-facts"><div><dt>${escape(words.hours)}</dt><dd>${escape(text(item.openingHours,lang))}</dd></div><div><dt>${escape(words.access)}</dt><dd class="business-preview-access">${escape(text(item.accessNote,lang))}</dd></div></dl>
    <a id="business-preview-details" class="business-preview-details" href="${escape(businessDirectoryLink(source,item.id,item.stationId))}">${escape(words.details)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
    </div>`;
}

// Shared by geographic markers, the fallback sketch and the keyboard-accessible
// business list. It never changes location or stores a second business snapshot.
export function createBusinessPreview({getRecords,getLanguage,getSource,getFallbackFocus,doc=document,win=window}) {
  let state=null, panel=null, timer=null, lastHTML='';
  const cancelClose=()=>{clearTimeout(timer);timer=null;};
  const close=({returnFocus=panel?.contains(doc.activeElement)}={})=>{
    cancelClose();const trigger=state?.trigger;state=null;lastHTML='';panel?.remove();panel=null;
    if(returnFocus)(trigger?.isConnected?trigger:getFallbackFocus?.())?.focus({preventScroll:true});
  };
  function position() {
    if(!state||!panel)return;
    const anchor=state.anchor?.(state.id);if(!anchor){close();return;}
    const width=doc.documentElement.clientWidth || win.innerWidth,height=win.innerHeight;
    const x=anchor.x+(anchor.width||0)/2,y=anchor.y;
    if(x < -24 || x > width+24 || y < -24 || y > height+24){close();return;}
    const rect=panel.getBoundingClientRect(),margin=12;
    const left=Math.max(margin,Math.min(width-rect.width-margin,x-rect.width/2));
    const above=y-rect.height-14;
    const top=Math.max(margin,Math.min(height-rect.height-margin,above>=margin?above:y+(anchor.height||0)+14));
    panel.style.left=`${left}px`;panel.style.top=`${top}px`;
  }
  function sync() {
    if(!state)return;
    const html=businessPreviewMarkup(getRecords(),state.id,getLanguage(),getSource());
    if(!html){close();return;}
    if(!panel){
      panel=doc.createElement('section');panel.id='business-preview';panel.className='business-preview';
      panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');panel.setAttribute('aria-labelledby','business-preview-title');
      panel.addEventListener('pointerenter',cancelClose);panel.addEventListener('pointerleave',scheduleClose);
      panel.addEventListener('focusin',cancelClose);
      panel.addEventListener('click',event=>{if(event.target.closest('#business-preview-close'))close({returnFocus:true});});
      panel.addEventListener('change',event=>{if(event.target.id==='business-preview-choice'){state.id=event.target.value;state.pinned=true;sync();panel?.querySelector('#business-preview-choice')?.focus({preventScroll:true});}});
      doc.body.append(panel);
    }
    if(html!==lastHTML){const focus=panel.contains(doc.activeElement)?doc.activeElement.id:null;panel.innerHTML=html;lastHTML=html;if(focus)panel.querySelector('#'+focus)?.focus({preventScroll:true});}
    position();
  }
  function scheduleClose(){cancelClose();if(state&&!state.pinned)timer=setTimeout(()=>{if(!panel?.contains(doc.activeElement))close();},280);}
  function open(id,{anchor,pinned=false,trigger=null,focus=pinned}={}){
    if(state?.pinned&&!pinned)return;
    cancelClose();state={id,anchor,pinned,trigger};sync();
    if(focus)panel?.querySelector('#business-preview-close')?.focus({preventScroll:true});
  }
  const outside=event=>{if(panel&&!panel.contains(event.target)&&!event.target.closest?.('[id^="top-locale-"]'))close({returnFocus:false});};
  const key=event=>{if(state&&event.key==='Escape'){event.preventDefault();close({returnFocus:true});}};
  const scroll=event=>{if(!panel?.contains(event.target))position();};
  doc.addEventListener('pointerdown',outside);doc.addEventListener('keydown',key);
  doc.addEventListener('scroll',scroll,true);win.addEventListener('resize',position);
  return {open,close,sync,scheduleClose,cancelClose,snapshot:()=>state?{id:state.id,pinned:state.pinned}:null,
    dispose(){close();doc.removeEventListener('pointerdown',outside);doc.removeEventListener('keydown',key);doc.removeEventListener('scroll',scroll,true);win.removeEventListener('resize',position);}};
}
