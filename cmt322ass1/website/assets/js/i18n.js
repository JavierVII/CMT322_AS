import {strings as common} from './common-strings.js';
import {strings as information} from './info-strings.js';
import {strings as feedback} from './feedback-strings.js';
import {strings as map} from './map-strings.js';
import {historyStrings} from './legacy-data.js';

export const locales=['en','ms','zh-Hans','zh-Hant'];
export const languageNames={en:'English',ms:'Bahasa Melayu','zh-Hans':'简体中文','zh-Hant':'繁體中文'};
export const dictionaries=Object.fromEntries(locales.map(code=>[code,{...common[code],...information[code],...feedback[code],...map[code],...historyStrings[code]}]));
let selected='en';
try {const saved=localStorage.getItem('mutialine.locale.v1'); if(locales.includes(saved)) selected=saved;} catch {}
let saveFailed=false;
export const locale=()=>selected;
export const localeSaveFailed=()=>saveFailed;
export function t(key,vars={}) {let value=dictionaries[selected][key]??dictionaries.en[key]??key; for(const [k,v] of Object.entries(vars)) value=value.replaceAll(`{${k}}`,String(v));return value;}
export function content(value) {return typeof value==='string'?value:(value?.[selected]??value?.en??'');}
export function setLocale(code) {
  if(!locales.includes(code)) return;
  selected=code;
  try {localStorage.setItem('mutialine.locale.v1',code);saveFailed=false;} catch {saveFailed=true;}
  document.documentElement.lang=code;
  document.dispatchEvent(new CustomEvent('mutialine:locale'));
}
export function onLocaleChange(fn) {document.addEventListener('mutialine:locale',fn);return ()=>document.removeEventListener('mutialine:locale',fn);}
export function formatDate(iso,withTime=true) {
  if(!iso) return '';
  return new Intl.DateTimeFormat(selected,{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'short',day:'numeric',...(withTime?{hour:'2-digit',minute:'2-digit',hour12:false}:{})}).format(new Date(iso));
}
