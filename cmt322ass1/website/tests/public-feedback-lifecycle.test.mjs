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
 const old=app.query(id,key);await app.query(otherId,otherKey);finish({ok:true,record:record('demo')});await old;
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
