import test from 'node:test';
import assert from 'node:assert/strict';
import {mapController} from './helpers/public-map-controller.mjs';
import {demoScenarios} from '../assets/js/demo-impact-data.js';

// Simulate a 336px strip inside a wider document. These coordinates are
// viewport-relative, like getBoundingClientRect, not offsets from page 0.
async function narrowMap() {
  const app = await mapController('source=demo&station=S07&view=schematic');
  const strip = app.get('.scenario-list');
  Object.assign(strip, {
    scrollWidth:815, clientWidth:336, scrollLeft:0,
    getBoundingClientRect:()=>({left:12,right:12+strip.clientWidth}),
    querySelector(selector){
      assert.equal(selector,'[aria-pressed="true"]');
      const index = ['S07','S08','S09','S19','S20'].indexOf(app.state().selected);
      if (index < 0) return null;
      const left = 16 + index*163 - strip.scrollLeft;
      return { getBoundingClientRect:()=>({left,right:left+155}) };
    }
  });
  return {app,strip};
}

test('the active scenario follows station changes in both directions without moving a visible card', async()=>{
  const {app,strip}=await narrowMap();
  app.selectStation('S20');
  assert.equal(strip.scrollLeft,479);
  app.selectStation('S19');
  assert.equal(strip.scrollLeft,479,'adjacent visible card needs no scrolling');
  app.selectStation('S07');
  assert.equal(strip.scrollLeft,0);
  app.selectStation('S02');
  assert.equal(strip.scrollLeft,0,'a station outside the five scenarios has no selection to reveal');
});

test('locale, live scenario replacement and viewport changes all restore selected card visibility',async()=>{
  const {app,strip}=await narrowMap();
  app.selectStation('S20');
  for (const lang of ['ms','zh-Hans','zh-Hant','en']) {
    strip.scrollLeft=0;
    app.language(lang);
    assert.equal(strip.scrollLeft,479);
  }
  strip.scrollLeft=0;
  app.setScenarioSnapshot(demoScenarios);
  assert.equal(strip.scrollLeft,479);
  strip.scrollLeft=0;
  strip.clientWidth=900;
  app.resize();
  assert.equal(strip.scrollLeft,0);
  strip.clientWidth=400;
  app.resize();
  assert.equal(strip.scrollLeft,415);
});
