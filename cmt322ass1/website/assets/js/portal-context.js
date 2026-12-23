const testIds = new Set([
  'AN-ee4244f5-106b-4579-a9b0-f3319c38ee26','AN-f62b342c-5ed3-44b4-80b1-444d21dc6785',
  'BU-451f8ae6-008a-4baf-969b-2b5fefc5b91e','BU-66f35ebc-6803-413c-9ce3-9612f38717c2'
]);
export const isTestRecord = item => item.publication === 'test' || (item.publication !== 'community' &&
  (testIds.has(item.id) || /^(AN|BU)-/.test(item.id)));
export function publicationLabel(lang,kind) {
  if(kind==='test')return testLabel({publication:'test'},lang);
  if(kind==='community')return words(lang,'Community','Komuniti','社区发布','社區發佈');
  return words(lang,'Publication type','Jenis penerbitan','发布类型','發佈類型');
}
export function words(lang, en, ms, simplified, traditional) {
  return ({en,ms,'zh-Hans':simplified,'zh-Hant':traditional})[lang] || en;
}
export const testLabel = (item,lang) => isTestRecord(item) ? words(lang,'Test record','Rekod ujian','测试记录','測試記錄') : '';
export const snapshot = lang => words(lang,'Scenario · 26 Oct 2026','Simulasi · 26 Okt 2026','模拟情境 · 2026年10月26日','模擬情境 · 2026年10月26日');
export function detailURL(key,id,{location,history,window}=globalThis) {
  const url = new URL(location.href);
  if (id) url.searchParams.set(key,id);
  else url.searchParams.delete(key);
  history.replaceState(history.state,'',url);
  window.dispatchEvent(new Event('mutialine:context'));
}
export function filterHelp(list,filters,station,lang,reset) {
  const panel=list.querySelector('.empty-state');
  if(!panel || !panel.querySelector('[data-info]')) return;
  const help=panel.querySelector('p');
  help.textContent=[filters.querySelector('[aria-pressed="true"]')?.textContent,station.selectedOptions?.[0]?.textContent].filter(Boolean).join(' · ');
  const button=panel.querySelector('button') || document.createElement('button');
  button.className='text-link';
  button.textContent=words(lang,'Reset filters','Tetapkan semula penapis','重置筛选','重設篩選');
  button.onclick=reset;
  panel.append(button);
}

export function reviewDates(draft, lang) {
  const status=draft.currentStatus || draft.status;
  const expected=draft.impactStartAt>'2026-10-26'?'planned':draft.impactEndAt<'2026-10-26'?'completed':'inProgress';
  return snapshot(lang)+(expected===status?'':' · '+words(lang,'Check status against the work dates','Semak status dan tarikh kerja','请核对工期与状态','請核對工期與狀態'));
}
