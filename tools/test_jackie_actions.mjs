import assert from 'node:assert/strict';
import {runJackieAction} from '../docs/assets/jackie-profile-actions.js';
import {jackieProfiles} from '../docs/assets/jackie-profiles-data.js';
import {colorThemes} from '../docs/assets/color-themes.js';

for (const [name, themeName] of Object.entries({Defaultnew:'Macintosh Rainbow',Gamer:'Super Nintendo',Minecraft:'Overworld'})) {
  const profile=jackieProfiles.find(p=>p.profileName===name);
  const theme=colorThemes.find(t=>t.name===themeName);
  assert.deepEqual(profile.ledEffect,theme.ledEffect);
  assert.deepEqual(profile.customLedData,theme.customLedData);
}
const source=jackieProfiles[2];
const data={deviceId:'keyboard',profile:{...structuredClone(source),profileName:'Jackie - Minecraft'}};
function scenario(existing=[]) {
  const profiles=structuredClone(existing), events=[], calls=[];
  return {profiles,events,calls,api:{
    saveCurrent:async()=>{calls.push('save');return true;},
    readLibrary:async()=>{calls.push('read');return {profileList:profiles};},
    importFile:async payload=>{calls.push('import');profiles.push(structuredClone(payload.profile));return {success:true,profileIndex:profiles.length-1};},
    applyProfile:async index=>{calls.push(['apply',index]);return true;},
    notify:event=>events.push(event)
  }};
}
let s=scenario();
await runJackieAction(data,false,s.api);
assert.deepEqual(s.calls,['import']);assert.equal(s.events.length,0);
s=scenario([{profileName:'Current',keyList:[]}]);
assert.equal(await runJackieAction(data,true,s.api),1);
assert.deepEqual(s.calls,['save','read','import',['apply',1]]);
assert.deepEqual(s.events,[{type:'start',index:1},{type:'finish',index:1,success:true}]);
assert.equal(s.profiles[0].profileName,'Current');
assert.deepEqual(s.profiles[1].macroDataList,source.macroDataList);
assert.deepEqual(s.profiles[1].fnKeyList,source.fnKeyList);
s.calls.length=0;s.events.length=0;
await runJackieAction(data,true,s.api);
assert.deepEqual(s.calls,['save','read',['apply',1]],'Reuse the identical preset instead of making duplicates');
assert.equal(s.profiles.length,2);
s.profiles[1].customLedData[0].red ^= 1;
await runJackieAction(data,true,s.api);
assert.equal(s.profiles.length,3,'Keep an edited imported profile intact');
s=scenario();s.api.saveCurrent=async()=>false;
await assert.rejects(runJackieAction(data,true,s.api),/save your current/);
assert.equal(s.profiles.length,0);
s=scenario();s.api.applyProfile=async()=>false;
await assert.rejects(runJackieAction(data,true,s.api),/applying it/);
assert.equal(s.events.at(-1).success,false);
console.log('Passed: requested theme assignments, import-only behavior, save-before-apply, instant use, reuse, edited-copy preservation, failure handling and Fn/macros.');
