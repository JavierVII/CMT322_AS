import {locale} from './common.js';
import {courseStrings} from './course-strings.js';
export const courseWords=()=>courseStrings[locale()]??courseStrings.en;
export const initialSource=(fallback='demo')=>{const value=new URLSearchParams(location.search).get('source');return ['demo','official'].includes(value)?value:fallback;};
export function setSourceURL(source){const url=new URL(location.href);url.searchParams.set('source',source);history.replaceState(null,'',url);document.dispatchEvent(new CustomEvent('mutialine:source'));}
