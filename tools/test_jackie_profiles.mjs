import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {jackieProfiles} from '../docs/assets/jackie-profiles-data.js';

const component = await fs.readFile(new URL('../docs/assets/jackie-profiles.js',import.meta.url),'utf8');
const helper = component.slice(component.indexOf('export function makeJackieImport'), component.indexOf('export default'))
  .replace('export function', 'function');
const scope = vm.createContext({structuredClone,Error,JSON});
vm.runInContext(helper,scope);
const deviceId = '3141:32971:Fantech Atom HE68 PRO';
assert.deepEqual(jackieProfiles.map(p=>p.profileName),['Defaultnew','Gamer','Minecraft']);
assert.deepEqual(jackieProfiles.map(p=>p.fnKeyList.flat().filter(k=>k.userKey).length),[21,12,12]);
assert.deepEqual(jackieProfiles[2].macroDataList.map(m=>m.actions.length),[4,8]);
for(const profile of jackieProfiles) {
  assert.equal(profile.deviceInfo,undefined);
  assert.equal(profile.sn,undefined);
  scope.source=profile;scope.deviceId=deviceId;scope.settings={fnSwitch:0};
  const result=vm.runInContext('makeJackieImport(source,deviceId,settings)',scope);
  assert.equal(result.deviceId,deviceId);
  assert.equal(result.profile.profileName,'Jackie - '+profile.profileName);
  assert.deepEqual(result.profile.keyList,profile.keyList);
  assert.deepEqual(result.profile.fnKeyList,profile.fnKeyList);
  assert.deepEqual(result.profile.macroDataList,profile.macroDataList);
  assert.notStrictEqual(result.profile.fnKeyList,profile.fnKeyList);
}
// Vue exposes gameModeInfo through a Proxy, which structuredClone rejects.
scope.source={...jackieProfiles[0],gameModeInfo:undefined};
scope.settings=new Proxy({fnSwitch:0,nested:new Proxy({enabled:true},{})},{});
const proxied=vm.runInContext('makeJackieImport(source,deviceId,settings)',scope);
assert.deepEqual(proxied.profile.gameModeInfo,{fnSwitch:0,nested:{enabled:true}});
assert.notStrictEqual(proxied.profile.gameModeInfo,scope.settings);
scope.deviceId='3141:12345:other';
assert.throws(()=>vm.runInContext('makeJackieImport(source,deviceId,settings)',scope));

// Exercise the actual vendor importer with a fake file reader and profile store.
const bundle=await fs.readFile(new URL('../docs/assets/layout-classic-9X_NWcrt.js',import.meta.url),'utf8');
const nativeImporter=bundle.slice(bundle.indexOf('lu=async'),bundle.indexOf(',Ho=Object.freeze'));
let saves=0;
const library={profileList:[{profileName:'Existing',keyList:[]}],currentProfileIndex:0};
class Reader { readAsText(file){queueMicrotask(()=>this.onload({target:{result:file.text}}));} }
const env=vm.createContext({console,Error,JSON,FileReader:Reader,
  jt:async()=>library,ta:async()=>{saves++;return true;},
  co:()=>{throw Error('Import must not apply settings to hardware');},$:s=>s});
vm.runInContext('const '+nativeImporter,env);
for(const source of jackieProfiles) {
  scope.source=source;scope.deviceId=deviceId;
  const payload=vm.runInContext('makeJackieImport(source,deviceId,settings)',scope);
  env.deviceId=deviceId;env.file={text:JSON.stringify(payload)};
  assert.equal((await vm.runInContext('lu(deviceId,file)',env)).success,true);
}
assert.equal(saves,3);assert.equal(library.currentProfileIndex,0);
assert.equal(library.profileList.length,4);
assert.equal(library.profileList[0].profileName,'Existing');
assert.equal(library.profileList[3].macroDataList[1].actions.length,8);
for(const [name,marker] of [
  ['index-C8q0Csqp.js','g(JackieProfiles,{onImported:e(Pe),collapsed:e(s)})'],
  ['profiles-CzgqDk0b.js','p(JackieProfiles,{onImported:t(F)})']
]) {
 const view=await fs.readFile(new URL('../docs/assets/'+name,import.meta.url),'utf8');
 assert.ok(view.includes(marker),name+' must render the library');
}
console.log('Passed: three profiles, exact Fn/macro copying, metadata exclusions, compatible device checks, native imports, existing-profile preservation and both layouts.');
