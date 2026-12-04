import {aK as defineComponent, ae as ref, av as h} from './vendor-BBJKB6yS.js';
import {colorThemes, lightingThemeVariant} from './color-themes.js';

export default defineComponent({
  name: 'ColorPresetPicker',
  props: {applyPreset: {type: Function, required: true}},
  setup(props) {
    const busy = ref(false), message = ref(''), gaming = ref(true);
    async function apply(theme) {
      if (busy.value) return;
      busy.value = true;
      message.value = `Applying ${theme.name}…`;
      try {
        await props.applyPreset(lightingThemeVariant(theme, gaming.value));
        message.value = `${theme.name} saved. Key settings unchanged.`;
      } catch (error) {
        message.value = error.message || 'Could not apply lighting preset.';
      } finally { busy.value = false; }
    }
    return () => h('section', {style: {padding:'20px 0',borderBottom:'1px solid #7775',marginBottom:'20px'}}, [
      h('h3', {style:{fontSize:'18px',fontWeight:'600',marginBottom:'6px'}}, 'Color presets'),
      h('p', {style:{opacity:'.75',marginBottom:'12px'}}, 'Apply colors to your current profile. Key mappings and actuation stay the same.'),
      h('label', {style:{display:'flex',gap:'8px',alignItems:'center',marginBottom:'16px',cursor:'pointer'}}, [
        h('input', {type:'checkbox',checked:gaming.value,disabled:busy.value,onChange:event=>{gaming.value=event.target.checked;}}),
        h('span', null, 'Gaming accents (WASD and action keys)'),
      ]),
      h('div', {style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:'12px'}},
        colorThemes.map(theme => h('button', {
          type:'button', disabled:busy.value, title:theme.description,
          onClick:() => apply(theme),
          style:{padding:'14px',border:'1px solid #8886',borderRadius:'8px',textAlign:'left',
            background:'transparent',color:'inherit',cursor:busy.value?'wait':'pointer',opacity:busy.value?'.6':'1'}
        }, [
          h('strong', {style:{display:'block',marginBottom:'8px'}}, theme.name),
          h('div', {style:{display:'flex',height:'9px',borderRadius:'5px',overflow:'hidden',marginBottom:'8px'}},
            [...new Set(lightingThemeVariant(theme,gaming.value).customLedData.filter(c => c.red || c.green || c.blue)
              .map(c => `${c.red},${c.green},${c.blue}`))].slice(0,12)
              .map(color => h('span',{style:{flex:'1',background:`rgb(${color})`}}))),
          h('span', {style:{fontSize:'13px',opacity:'.75'}}, theme.description)
        ]))),
      h('p', {role:'status','aria-live':'polite',style:{minHeight:'24px',marginTop:'10px'}}, message.value)
    ]);
  }
});
