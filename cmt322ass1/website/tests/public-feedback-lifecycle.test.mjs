import test from 'node:test';
import assert from 'node:assert/strict';
import {feedbackController,memoryStorage} from './helpers/public-feedback-controller.mjs';
import {readReceipt,saveReceipt} from '../assets/js/feedback-api.js';
import {locations} from '../assets/js/locations.js';

const languages=['en','ms','zh-Hans','zh-Hant'];
const id='FB-20261025-12345678',otherId='FB-20261025-87654321';
const key='a'.repeat(64),otherKey='b'.repeat(64);
const draft={category:'enquiry',title:'Access <question>',description:'Please confirm the walking access near this station.',email:'',consent:true};
const record=(source='demo',idValue=id)=>({schemaVersion:3,sourceType:'remote',source,id:idValue,category:draft.category,title:draft.title,description:draft.description,locationId:'S07',locationNameSnapshot:locations.find(item=>item.id==='S07').name,submittedAt:'2026-10-25T02:00:00.000Z',expectedReplyAt:null,status:'Submitted',history:[{status:'Submitted',timestamp:'2026-10-25T02:00:00.000Z'}]});
const mapLink=html=>new URL(html.match(/class="record-map-link" href="([^"]+)"/)[1].replaceAll('&amp;','&'),'https://example.test');
const enterDraft=app=>{for(const [field,value]of Object.entries(draft))app.fill(field,value);};
const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};

for(const source of ['demo','official'])test(`real feedback and tracking controllers preserve ${source}, station and drafts through four-language switches`,async()=>{
 const storage=memoryStorage();let finish;
 const feedback=await feedbackController('feedback',`source=${source}&station=S07`,{storage,submit:()=>new Promise(resolve=>finish=resolve)});
 enterDraft(feedback);
 for(const lang of languages){feedback.language(lang);assert.equal(feedback.get('locationId').value,'S07');for(const [field,value]of Object.entries(draft))assert.equal(field==='consent'?feedback.get(field).checked:feedback.get(field).value,value);}
 const submitting=feedback.submit();await settle();assert.equal(feedback.state.busy,true);
 const attempt=feedback.submitCalls[0];assert.equal(attempt.source,source);assert.equal(attempt.locationId,'S07');
 for(const lang of languages){feedback.language(lang);assert.equal(feedback.state.attempt,attempt);assert.equal(feedback.submitCalls.length,1);assert.ok(/<fieldset\b[^>]*\bdisabled(?:\s|>)/.test(feedback.markup()),'Submission fields stay locked');}
 finish({ok:true,id,record:record(source)});await submitting;
 const target=new URL(feedback.location.assigned,'https://example.test');assert.equal(target.pathname,'/track.html');assert.equal(target.searchParams.get('source'),source);assert.equal(target.searchParams.get('id'),id);assert.deepEqual([...target.searchParams.keys()].sort(),['id','source']);
 const receipt=readReceipt(id,storage);assert.equal(receipt.queryToken,attempt.queryToken);assert.equal(receipt.source,source);
 const track=await feedbackController('track',`source=${source}`,{storage,lookup:async()=>({ok:true,record:record(source)})});
 await track.runQuery(id);
 for(const lang of languages){
  track.language(lang);const link=mapLink(track.markup());assert.equal(link.searchParams.get('source'),source);assert.equal(link.searchParams.get('station'),'S07');assert.equal(link.searchParams.get('view'),'streets');
  assert.equal(track.get('feedback-id').value,id);assert.equal(track.get('query-token').value,attempt.queryToken);assert.equal(track.state.result.record.status,'Submitted');
  assert.equal((track.markup().match(/<li class="is-complete/g)??[]).length,1);assert.equal((track.markup().match(/<li class="is-pending/g)??[]).length,3);
  assert.ok(track.markup().includes('Access &lt;question&gt;'));assert.equal(new URL(track.location.href).searchParams.get('source'),source);
 }
 assert.equal(track.lookupCalls.length,1,'Changing language cannot repeat a private lookup');
});

test('uncertain submission and later rate limiting preserve one request and credentials across language changes',async()=>{
 let attempts=0;
 const app=await feedbackController('feedback','source=official&station=S20',{submit:async()=>++attempts===1?{ok:false,error:'network',ambiguous:true}:attempts===2?{ok:false,error:'rateLimited',ambiguous:false}:{ok:true,id,record:record('official')}});
 enterDraft(app);await app.submit();const original=app.state.attempt;
 app.language('ms');await app.submit();assert.equal(app.state.uncertain,true);assert.ok(/<fieldset\b[^>]*\bdisabled(?:\s|>)/.test(app.markup()),'Uncertain submission stays locked');
 app.language('zh-Hant');await app.submit();assert.equal(app.submitCalls.length,3);assert.ok(app.submitCalls.every(item=>item===original));assert.equal(original.locationId,'S20');assert.equal(original.source,'official');assert.equal(app.state.receipt.id,id);
});

test('blocked receipt storage keeps credentials visible locally and allows manual tracking without putting secrets in links',async()=>{
 const storage={getItem(){throw Error('Storage blocked');},setItem(){throw Error('Storage blocked');}};
 const app=await feedbackController('feedback','source=demo&station=S07',{storage,submit:async()=>({ok:true,id,record:record()})});enterDraft(app);await app.submit();
 const privateKey=app.state.receipt.queryToken;assert.equal(app.location.assigned,null);assert.equal(app.state.receipt.saved,false);
 for(const lang of languages){app.language(lang);assert.equal(app.get('receipt-id').value,id);assert.equal(app.get('receipt-key').value,privateKey);assert.ok(app.markup().includes('target="_blank"'));for(const match of app.markup().matchAll(/href="([^"]+)"/g))assert.ok(!match[1].includes(privateKey));}
 const track=await feedbackController('track','source=official',{storage,lookup:async()=>({ok:true,record:record('demo')})});await track.query(id,privateKey);
 assert.equal(track.state.result.ok,true);assert.equal(track.state.receiptSaved,false);assert.equal(track.state.receiptOpen,true);assert.equal(new URL(track.location.href).searchParams.get('source'),'demo');assert.equal(mapLink(track.markup()).searchParams.get('station'),'S07');assert.ok(!track.location.href.includes(privateKey));
});

test('tracking only changes progress after a confirmed administrator update and restores the record source in all languages',async()=>{
 const storage=memoryStorage();saveReceipt(id,key,'demo',storage);let current=record('official');
 const app=await feedbackController('track','source=demo',{storage,lookup:async()=>({ok:true,record:structuredClone(current)})});await app.runQuery(id);
 assert.equal(app.state.result.record.status,'Submitted');assert.equal(new URL(app.location.href).searchParams.get('source'),'official');assert.ok(app.sourceEvents.includes('mutialine:source'));
 current={...current,status:'In Review',history:[...current.history,{status:'In Review',timestamp:'2026-10-25T03:00:00.000Z',publicReply:'Review <started>'}]};
 await app.runQuery(id);
 for(const lang of languages){app.language(lang);assert.equal(app.state.result.record.status,'In Review');assert.equal((app.markup().match(/<li class="is-complete/g)??[]).length,2);assert.equal((app.markup().match(/<li class="is-pending/g)??[]).length,2);assert.ok(app.markup().includes('Review &lt;started&gt;'));assert.equal(mapLink(app.markup()).searchParams.get('source'),'official');assert.equal(readReceipt(id,storage).source,'official');}
});

test('a superseded lookup cannot replace the latest record, private receipt or source context',async()=>{
 let finish;const storage=memoryStorage();
 const app=await feedbackController('track','source=demo',{storage,lookup:async current=>current===id?new Promise(resolve=>finish=resolve):{ok:true,record:record('official',otherId)}});
 const old=app.query(id,key,{remember:true});await app.query(otherId,otherKey,{remember:true});finish({ok:true,record:record('demo')});await old;
 assert.equal(app.state.result.id,otherId);assert.equal(app.state.recordToken,otherKey);assert.equal(new URL(app.location.href).searchParams.get('source'),'official');assert.equal(new URL(app.location.href).searchParams.get('id'),otherId);assert.equal(readReceipt(id,storage),null);assert.equal(readReceipt(otherId,storage).queryToken,otherKey);
});

test('an authenticated feedback draft pauses on expiry, stays hidden in four languages and resumes for the same account',async()=>{
 const signedIn={authenticated:true,user:{id:'internal-user'}};
 const app=await feedbackController('feedback','source=official&station=S07',{session:signedIn,submit:async()=>({ok:true,id,record:record('official')})});
 enterDraft(app);app.sessionEnded();
 assert.equal(app.state.authBlocked,true);assert.equal(app.state.values.title,draft.title);
 for(const lang of languages){app.language(lang);assert.equal(app.get('feedback-form'),null);assert.equal(app.markup().includes(draft.description),false);assert.ok(app.markup().includes('target="_blank"'));}
 assert.equal(app.submitCalls.length,0);
 app.session(signedIn);
 assert.equal(app.state.authBlocked,false);assert.equal(app.get('title').value,draft.title);assert.equal(app.get('locationId').value,'S07');
 await app.submit();
 assert.equal(app.submitCalls.length,1);assert.equal(app.submitCalls[0].source,'official');assert.equal(app.state.receipt.id,id);
});

test('an expired signed-in draft cannot silently submit anonymously after its cookies have been cleared',async()=>{
 const app=await feedbackController('feedback','source=demo&station=S07',{session:{authenticated:true,user:{id:'internal-user'}}});
 enterDraft(app);
 app.session({authenticated:false},{notify:false});
 await app.submit();
 assert.equal(app.state.authBlocked,true);assert.equal(app.submitCalls.length,0);assert.equal(app.get('feedback-form'),null);
 assert.equal(app.sessionRequests.at(-1).refresh,true);
 app.session({authenticated:true,user:{id:'internal-other'}});
 assert.equal(app.state.authBlocked,true,'A different account cannot reveal or reuse the previous account draft');
 assert.equal(app.get('feedback-form'),null);
});

test('uncertain authenticated submission preserves its exact attempt and receipt credentials through expiry and same-user sign-in',async()=>{
 const signedIn={authenticated:true,user:{id:'internal-user'}};let count=0;
 const app=await feedbackController('feedback','source=demo&station=S07',{session:signedIn,submit:async()=>++count===1?{ok:false,error:'network',ambiguous:true}:{ok:true,id,record:record()}});
 enterDraft(app);await app.submit();const attempt=app.state.attempt;
 assert.equal(app.state.uncertain,true);
 app.sessionEnded();assert.equal(app.state.attempt,attempt);assert.equal(app.state.uncertain,true);
 app.language('zh-Hant');app.session(signedIn);await app.submit();
 assert.equal(app.submitCalls.length,2);assert.ok(app.submitCalls.every(value=>value===attempt));assert.equal(app.state.receipt.queryToken,attempt.queryToken);
});

test('concurrent submit clicks awaiting the session check initiate only one feedback request',async()=>{
 let finishSession,finishSubmit;
 const sessionPromise=new Promise(resolve=>finishSession=resolve);
 const app=await feedbackController('feedback','source=demo&station=S07',{sessionRead:()=>sessionPromise,submit:()=>new Promise(resolve=>finishSubmit=resolve)});
 enterDraft(app);const first=app.submit(),second=app.submit();
 finishSession({authenticated:false});await settle();
 assert.equal(app.submitCalls.length,1);
 finishSubmit({ok:true,id,record:record()});await Promise.all([first,second]);
 assert.equal(app.state.receipt.id,id);
});

for(const first of [true,false]) test('Q12 uncheck before typing = '+first,async()=>{
 const storage=memoryStorage();
 saveReceipt(id,key,'demo',storage);saveReceipt(otherId,otherKey,'demo',storage);
 const app=await feedbackController('track','?source=demo',{storage});
 const disable=()=>app.get('remember-key').onchange({target:{checked:false}});
 if(first)disable();
 app.fill('feedback-id',id);
 if(!first)disable();
 assert.equal(readReceipt(id,storage),null);
 assert.equal(readReceipt(otherId,storage).queryToken,otherKey);
 const fresh=await feedbackController('track','?source=demo&id='+id,{storage,lookup:async()=>({ok:true,record:record()})});
 await settle();assert.equal(fresh.lookupCalls.length,0);assert.equal(fresh.state.queryToken,'');
 await fresh.query(id,key);assert.equal(fresh.state.result.ok,true);assert.equal(readReceipt(id,storage),null);
});

test('offline draft gate offers one retry, keeps form private and never auto-submits after recovery',async()=>{
 const signedIn={authenticated:true,user:{id:'internal-user'}};
 const app=await feedbackController('feedback','?source=demo&station=S07',{session:signedIn});
 enterDraft(app);app.sessionEnded('unavailable');
 for(const lang of languages){
  app.language(lang);
  assert.equal(app.get('feedback-form'),null);
  assert.ok(app.get('feedback-retry-session'));
  assert.equal(app.markup().includes(draft.description),false);
  assert.equal(app.markup().includes('target="_blank"'),false);
 }
 app.session(signedIn);
 assert.equal(app.get('title').value,draft.title);
 assert.equal(app.submitCalls.length,0);
});

test('a failed pre-submit session read protects the signed-in draft and offers retry',async()=>{
 const session={authenticated:true,user:{id:'internal-user'}};
 const app=await feedbackController('feedback','?source=demo&station=S07',{session,sessionRead:async()=>({authenticated:false,unavailable:true})});
 enterDraft(app);await app.submit();
 assert.ok(app.get('feedback-retry-session'));
 assert.equal(app.submitCalls.length,0);
 app.session(session);
 assert.equal(app.get('title').value,draft.title);
});

for(const source of ['demo','official'])test(`Q12 · ${source} · declining storage survives manual lookup until explicit opt-in`,async()=>{
 for(const lang of languages){
  const storage=memoryStorage();
  const form=await feedbackController('feedback',`source=${source}&station=S07`,{storage,submit:async()=>({ok:true,id,record:record(source)})});
  form.language(lang);
  enterDraft(form);
  form.fill('remember-key',false);
  form.get('feedback-form').listeners.get('input')({target:form.get('remember-key')});
  await form.submit();
  assert.equal(form.location.assigned,null);
  const token=form.state.receipt.queryToken;
  const link=new URL(form.markup().match(/href="([^"]*track\.html\?[^"]+)"/)[1].replaceAll('&amp;','&'),'https://example.test');
  assert.deepEqual([...link.searchParams.keys()].sort(),['id','source']);
  assert.equal(link.searchParams.get('id'),id);
  assert.equal(link.searchParams.get('source'),source);
  assert.equal(readReceipt(id,storage),null);
  saveReceipt(otherId,otherKey,source,storage);
  const open=async()=>{
   const tracker=await feedbackController('track',link.search.slice(1),{storage,lookup:async()=>({ok:true,record:record(source)})});
   await settle();
   tracker.language(lang);
   return tracker;
  };
  const tracker=await open();
  assert.equal(tracker.get('remember-key').checked,false);
  await tracker.query(id,token);
  assert.equal(tracker.state.result.ok,true);
  assert.equal(tracker.state.receiptSaved,false);
  assert.equal(readReceipt(id,storage),null);
  assert.ok(!tracker.location.href.includes(token));
  const reopened=await open();
  assert.equal(reopened.lookupCalls.length,0);
  assert.equal(reopened.get('query-token').value,'');
  reopened.fill('feedback-id',otherId);
  assert.equal(reopened.get('remember-key').checked,true);
  assert.equal(reopened.get('query-token').value,otherKey);
  reopened.fill('feedback-id',id);
  assert.equal(reopened.get('remember-key').checked,false);
  assert.equal(reopened.get('query-token').value,'');
  await reopened.query(id,token,{remember:true});
  assert.equal(readReceipt(id,storage).queryToken,token);
  assert.equal(readReceipt(otherId,storage).queryToken,otherKey);
  assert.equal((await open()).lookupCalls.length,1);
 }
});

test('Q12 · manual entry on a new browser needs its own opt-in and refresh uses the displayed record',async()=>{
 const storage=memoryStorage();
 saveReceipt(otherId,otherKey,'demo',storage);
 const tracker=await feedbackController('track','source=demo',{storage,lookup:async()=>({ok:true,record:record()})});
 await tracker.query(id,key);
 assert.equal(tracker.get('remember-key').checked,false);
 assert.equal(readReceipt(id,storage),null);
 tracker.fill('feedback-id',otherId);
 assert.equal(tracker.get('remember-key').checked,true);
 tracker.get('record-refresh').listeners.get('click')();
 await settle();
 assert.equal(tracker.state.result.id,id);
 assert.equal(tracker.get('remember-key').checked,false);
 assert.equal(readReceipt(id,storage),null);
 assert.equal(readReceipt(otherId,storage).queryToken,otherKey);
});

test('N01 · correcting fields clears only the relevant errors and preserves all help across locales',async()=>{
 for(const lang of languages){
  const app=await feedbackController('feedback','source=demo',{submit:async()=>({ok:true,id,record:record()})});
  app.language(lang);
  await app.submit();
  assert.equal(app.submitCalls.length,0);
  const fields=[['locationId','S07','location-help'],['category',draft.category,null],['title',draft.title,'title-help'],
   ['description',draft.description,'description-help description-count'],['consent',true,'demo-terms']];
  for(const [index,[field,value,help]] of fields.entries()){
   const target=app.get(field);
   assert.equal(target.getAttribute('aria-invalid'),'true');
   assert.ok(app.get(field+'-error'));
   app.fill(field,value);
   const event=['locationId','category','consent'].includes(field)?'change':'input';
   app.get('feedback-form').listeners.get(event)({target});
   assert.equal(target.getAttribute('aria-invalid'),null);
   assert.equal(target.getAttribute('aria-describedby'),help);
   assert.equal(app.get(field+'-error'),null);
   assert.equal(Boolean(app.get('feedback-error-summary')),index<fields.length-1);
   app.language(languages[(languages.indexOf(lang)+index+1)%languages.length]);
   assert.equal(Object.keys(app.state.errors).length,fields.length-index-1);
   assert.equal(app.get(field+'-error'),null);
  }
  await app.submit();
  assert.equal(app.submitCalls.length,1);
  assert.equal(app.submitCalls[0].locationId,'S07');
  assert.equal(app.submitCalls[0].description,draft.description);
 }
});

test('Q12 · a lookup in flight cannot restore a key forgotten in another tab',async()=>{
 const storage=memoryStorage();
 saveReceipt(id,key,'demo',storage);
 let finish;
 const app=await feedbackController('track','source=demo',{storage,lookup:()=>new Promise(resolve=>finish=resolve)});
 const request=app.runQuery(id);
 const otherTab=await feedbackController('track','source=demo',{storage});
 otherTab.fill('feedback-id',id);
 otherTab.get('forget-key').onclick();
 assert.equal(readReceipt(id,storage),null);
 finish({ok:true,record:record('official')});
 await request;
 assert.equal(app.state.result.ok,true);
 assert.equal(app.get('remember-key').checked,false);
 assert.equal(readReceipt(id,storage),null);
});

test('Q12 · a pending opt-in while typing cannot be applied to a previous record by Refresh',async()=>{
 const storage=memoryStorage();
 const app=await feedbackController('track','source=demo',{storage,lookup:async()=>({ok:true,record:record()})});
 await app.query(id,key);
 app.fill('feedback-id',otherId.slice(0,-1));
 app.get('remember-key').onchange({target:{checked:true}});
 app.get('record-refresh').listeners.get('click')();
 await settle();
 assert.equal(app.state.result.id,id);
 assert.equal(app.get('remember-key').checked,false);
 assert.equal(readReceipt(id,storage),null);
});

test('Q12 · an unsuccessful removal leaves the saved receipt and its checkbox in sync',async()=>{
 const storage=memoryStorage();
 saveReceipt(id,key,'demo',storage);
 storage.removeItem=()=>{throw new Error('Unavailable');};
 const app=await feedbackController('track','source=demo',{storage});
 app.fill('feedback-id',id);
 app.get('remember-key').onchange({target:{checked:false}});
 assert.equal(app.get('remember-key').checked,true);
 assert.equal(app.get('query-token').value,key);
 assert.equal(readReceipt(id,storage).queryToken,key);
});

test('Q12 · opt-in before typing only authorizes a successful lookup of the next ID',async()=>{
 const storage=memoryStorage();
 let accepted=false;
 const app=await feedbackController('track','source=demo',{storage,lookup:async current=>accepted
  ? {ok:true,record:record('demo',current)} : {ok:false,error:'notFound'}});
 app.get('remember-key').onchange({target:{checked:true}});
 app.fill('feedback-id',id.slice(0,5));
 await app.query(id,key);
 assert.equal(app.state.result.ok,false);
 assert.equal(readReceipt(id,storage),null);
 accepted=true;
 await app.query(id,key);
 assert.equal(readReceipt(id,storage).queryToken,key);
 await app.query(otherId,otherKey);
 assert.equal(readReceipt(otherId,storage),null);
 assert.equal(app.get('remember-key').checked,false);
});
