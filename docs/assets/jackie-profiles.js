import {aK as defineComponent, ae as ref, av as h} from './vendor-BBJKB6yS.js';
import {a as useDeviceStore, a8 as importProfile, ah as useProtocolStore,
  a6 as saveCurrentProfile, ag as readLibrary, ae as applyProfile,
  ad as profileSwitchBus} from './layout-classic-9X_NWcrt.js';
import {jackieProfiles} from './jackie-profiles-data.js';
import {runJackieAction} from './jackie-profile-actions.js';

export function makeJackieImport(source, deviceId, gameModeInfo) {
  if (!/^3141:32971:/.test(deviceId || ''))
    throw Error('These profiles are for the wired HE68 Pro MK922.');
  const profile = JSON.parse(JSON.stringify(source));
  profile.profileName = `Jackie - ${source.profileName}`;
  if (!profile.gameModeInfo && gameModeInfo)
    profile.gameModeInfo = JSON.parse(JSON.stringify(gameModeInfo));
  return {deviceId, profile};
}

export default defineComponent({
  name: 'JackieProfiles',
  props: {onImported: Function, collapsed: Boolean},
  setup(props) {
    const busy = ref(false), status = ref('');
    const store = useDeviceStore();
    async function add(profile, useNow = false) {
      if (busy.value) return;
      busy.value = true;
      try {
        const data = makeJackieImport(profile, store.currentDeviceId,
          useProtocolStore().deviceStorage.gameModeInfo);
        const deviceId = store.currentDeviceId;
        await runJackieAction(data, useNow, {
          saveCurrent: () => saveCurrentProfile(deviceId, useProtocolStore().deviceStorage),
          readLibrary: () => readLibrary(deviceId),
          importFile: payload => importProfile(deviceId, new File([JSON.stringify(payload)],
            `${payload.profile.profileName}.json`, {type:'application/json'})),
          applyProfile: index => applyProfile(deviceId,index),
          notify: event => profileSwitchBus.emit(event)
        });
        await props.onImported?.();
        status.value = useNow ? `${data.profile.profileName} is now active.`
          : `${data.profile.profileName} imported. Select it later or click Use it.`;
      } catch (error) { status.value = error.message || 'Import failed.'; }
      finally { busy.value = false; }
    }
    return () => props.collapsed ? null : h('details', {
      style:{margin:'12px 0',padding:'12px',border:'1px solid #8885',borderRadius:'8px'}
    }, [
      h('summary', {style:{cursor:'pointer',fontWeight:'600'}}, "Jackie's profiles"),
      h('p', {style:{fontSize:'12px',opacity:'.75',margin:'8px 0'}},
        'Import saves a local copy. Use it saves your current profile and applies this configuration to your keyboard.'),
      ...jackieProfiles.map(profile => h('div', {
        style:{borderTop:'1px solid #8883',padding:'10px 0'}
      }, [
        h('strong', {style:{display:'block'}}, profile.profileName),
        h('span', {style:{display:'block',fontSize:'12px',opacity:'.75',marginBottom:'6px'}},
          `${profile.fnKeyList.flat().filter(k=>k.userKey).length} Fn mappings · ${(profile.macroDataList || []).length} macros`),
        h('button', {type:'button',disabled:busy.value,onClick:()=>add(profile),
          style:{border:'1px solid #ff7900',borderRadius:'6px',padding:'5px 12px',color:'inherit',
            background:'transparent',cursor:busy.value?'wait':'pointer',opacity:busy.value?'.5':'1'}}, 'Import'),
        h('button', {type:'button',disabled:busy.value,onClick:()=>add(profile,true),
          style:{border:'1px solid #ff7900',borderRadius:'6px',padding:'5px 12px',marginLeft:'8px',
            color:'#111',background:'#ff7900',cursor:busy.value?'wait':'pointer',opacity:busy.value?'.5':'1'}}, 'Use it')
      ])),
      h('p', {role:'status','aria-live':'polite',style:{fontSize:'12px',marginTop:'6px'}}, status.value)
    ]);
  }
});
