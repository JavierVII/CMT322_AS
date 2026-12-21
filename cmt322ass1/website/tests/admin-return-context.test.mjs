import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {safeReturnTo as serverReturnTo} from '../server/accounts-api.js';

const origin='https://mutialine.test';
const source=(await readFile(new URL('../assets/js/auth-api.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace(/^export\s+\{[^}]+\}\s+from .*;\r?\n/gm,'').replaceAll('export ','');
const context=vm.createContext({URL,URLSearchParams,location:new URL('/admin?source=demo',origin)});
vm.runInContext(source+'\nglobalThis.authNavigation={safeReturnTo,loginURL};',context);
const {safeReturnTo,loginURL}=context.authNavigation;

test('admin login round trip preserves the selected workspace and record without private query fields',()=>{
  for(const [section,key,value] of [['businesses','business','BU-12345678-1234-4234-8234-123456789abc'],['announcements','announcement','DA06'],['feedback','id','FB-20261023-A42F49BD'],['scenarios','scenario','DEMO-S19']]){
    const target=`/admin?source=official&section=${section}&${key}=${value}&queryToken=private&access_token=private`;
    const login=new URL(loginURL(target),origin);
    const browserTarget=login.searchParams.get('returnTo');
    const completed=new URL(serverReturnTo(browserTarget,origin,'official'),origin);
    assert.equal(completed.pathname,'/admin');
    assert.equal(completed.searchParams.get('section'),section);
    assert.equal(completed.searchParams.get(key),value);
    assert.equal(completed.searchParams.get('source'),'official');
    assert.equal(completed.searchParams.has('queryToken'),false);
    assert.equal(completed.searchParams.has('access_token'),false);
  }
});
test('workspace context cannot create an external return target or an arbitrary admin section',()=>{
  assert.equal(safeReturnTo('https://outside.test/admin?section=businesses'),'/account');
  assert.equal(safeReturnTo('/api/admin/businesses?section=businesses'),'/account');
  assert.equal(new URL(safeReturnTo('/admin?section=permissions'),origin).searchParams.has('section'),false);
  assert.equal(new URL(safeReturnTo('/directory?section=businesses'),origin).searchParams.has('section'),false);
  assert.equal(new URL(safeReturnTo('/map?section=scenarios&scenario=DEMO-S19'),origin).searchParams.has('section'),false);
});
