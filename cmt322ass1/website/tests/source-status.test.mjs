import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceStatus} from '../assets/js/source-status.js';
import {impactStrings} from '../assets/js/impact-strings.js';
test('source status separates planning, expired windows and unknown current conditions without implying an active closure',()=>{
  const today='2026-10-18';
  assert.equal(sourceStatus({planningOnly:true,impactEndAt:null},today),'planning');
  assert.equal(sourceStatus({impactEndAt:'2026-10-17'},today),'archived');
  assert.equal(sourceStatus({impactEndAt:'2026-10-18'},today),'unverified');
  assert.equal(sourceStatus({impactEndAt:'2026-11-30'},today),'unverified');
  assert.equal(sourceStatus({impactEndAt:null},today),'unverified');
});
test('construction controls, source states and uncertainty messages have all four translations',()=>{
  const keys=Object.keys(impactStrings.en).sort();
  for(const code of ['en','ms','zh-Hans','zh-Hant']) {
    assert.deepEqual(Object.keys(impactStrings[code]).sort(),keys);
    assert.ok(Object.values(impactStrings[code]).every(text=>typeof text==='string'&&text.trim()));
  }
});
