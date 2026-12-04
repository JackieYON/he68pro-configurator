import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {applyLightingTheme} from '../docs/assets/color-presets.js';
import {colorThemes, lightingThemeVariant, pixelScenes, normalPalettes} from '../docs/assets/color-themes.js';

assert.equal(colorThemes.length, 16);
assert.equal(new Set(colorThemes.map(t=>t.name)).size,16);
for (const theme of colorThemes) {
  const originalColors = JSON.stringify(theme);
  const plain = lightingThemeVariant(theme,false);
  const gaming = lightingThemeVariant(theme,true);
  assert.equal(pixelScenes[theme.name].rows.length,5);
  assert.ok(pixelScenes[theme.name].rows.every(row=>row.length===14),theme.name+' scene dimensions');
  assert.notDeepEqual(gaming.customLedData,theme.customLedData);
  assert.deepEqual(gaming.ledEffect,theme.ledEffect);
  assert.equal(JSON.stringify(theme),originalColors);
  assert.equal(plain.customLedData.length,128);
  if (['Mario Mushroom Kingdom','Overworld','Sonic Green Hill'].includes(theme.name)) {
    const controls=new Set([34,49,50,51,83,88,89,90,91]);
    for(let id=0;id<128;id++) if(!controls.has(id))
      assert.deepEqual(plain.customLedData[id],gaming.customLedData[id]);
  }
  if (theme.name === 'Macintosh Rainbow') assert.deepEqual(plain,theme);
  else if (!['Mario Mushroom Kingdom','Overworld','Sonic Green Hill'].includes(theme.name)) {
    const colors = new Set(plain.customLedData.filter(c=>c.red||c.green||c.blue)
      .map(c=>[c.red,c.green,c.blue].map(v=>v.toString(16).padStart(2,'0')).join('')));
    assert.deepEqual(colors,new Set(normalPalettes[theme.name]),theme.name+' must display every palette color');
  }
  for (let id=0;id<128;id++) {
    const active = c => Boolean(c.red || c.green || c.blue);
    assert.equal(active(plain.customLedData[id]),active(theme.customLedData[id]));
  }
  assert.notDeepEqual(plain.customLedData,gaming.customLedData,theme.name+' gaming accents must be optional');
  assert.deepEqual(Object.keys(theme).sort(), ['customLedData','description','ledEffect','name']);
  for (const variant of [plain,gaming]) {
    const writes=[];
    await applyLightingTheme(variant,async (...args)=>{writes.push(args);return true;},'keyboard');
    assert.equal(writes.length,2);
  }
  const original = structuredClone(theme), calls = [];
  const result = await applyLightingTheme(theme, async (...args) => {calls.push(args); return true;}, 'keyboard');
  assert.deepEqual(calls.map(c => c[0]), ['setLEDEffect', 'setCustomLEDData']);
  assert.equal(calls[0][1], 'keyboard');
  assert.deepEqual(result.colors, theme.customLedData);
  result.colors[0].red = 0;
  assert.deepEqual(theme, original, 'Applying must not mutate bundled palettes');
}
let calls = [];
await assert.rejects(applyLightingTheme({ledEffect:{mode:128},customLedData:[]},
  async (...args) => {calls.push(args);return true;}, 'keyboard'));
assert.equal(calls.length, 0, 'Invalid palettes must not write anything');
await assert.rejects(applyLightingTheme(colorThemes[0], async (...args) => {
  calls.push(args); return false;
}, 'keyboard'));
assert.equal(calls.length, 1, 'Stop immediately when selecting custom mode fails');

// Execute the actual integration handler with device/profile services mocked.
const bundle = await fs.readFile(new URL('../docs/assets/layout-classic-9X_NWcrt.js',import.meta.url),'utf8');
const classicScreen = bundle.slice(bundle.indexOf('Nx=at({__name:"lighting"'), bundle.indexOf('Kx=Object.freeze'));
assert.ok(classicScreen.includes('handleApplyColorPreset:applyClassicColorPreset'));
assert.ok(classicScreen.includes('name:"presets",tab:"Color presets"'));
assert.ok(classicScreen.includes('U(ColorPresetPicker,{applyPreset:applyClassicColorPreset})'),
  'The active classic layout must render the picker');
const techScreen = await fs.readFile(new URL('../docs/assets/lighting-C1-W2K72.js',import.meta.url),'utf8');
assert.ok(techScreen.includes('e(a)==="presets"?r(ColorPresetPicker'));
assert.ok(techScreen.includes('r(ColorPresetPicker,{applyPreset:applyColorPreset})'),
  'The alternative tech layout must also render the picker');
const method = bundle.slice(bundle.indexOf('async function applyColorPreset(theme)'),
  bundle.indexOf('return Ze([tt,st]', bundle.indexOf('async function applyColorPreset(theme)')));
assert.ok(method.startsWith('async function applyColorPreset'));
const settings = {profileName:'User profile',keyList:[[{value:34,userKey:{page:'DKS',value:3}}]],
  fnKeyList:[[{value:17,userKey:{page:'KEYBOARD',value:58}}]],macroDataList:[{macroId:0,actions:[]}],
  magneticAxisRT:[{triggerKeyStroke:.1,pressRT:.2}],gameModeInfo:{fnSwitch:1}};
const before = structuredClone(settings);
let saved = false;
const context = vm.createContext({applyLightingTheme,Error,JSON,
  ae:false,tt:{value:true},We(){},q(){},ie(){},g:{value:'color'},r:'keyboard',
  l:async()=>true,m:{value:{}},u:{value:[]},i:{value:settings},v:{value:settings.keyList},
  oe(){},Y:{value:[]},sl:async()=>{saved=true;return true;},A:()=>false,J(){},theme:colorThemes[0]});
vm.runInContext(method, context);
await vm.runInContext('applyColorPreset(theme)',context);
for (const key of Object.keys(before)) assert.deepEqual(settings[key],before[key],key);
assert.deepEqual(settings.customLedData,colorThemes[0].customLedData);
assert.ok(saved,'Lighting must be saved to the active browser profile');
console.log('Passed: sixteen palettes, lighting-only commands, validation, failed-write handling, active profile save and non-lighting preservation.');
