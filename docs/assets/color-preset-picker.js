import {aK as defineComponent, ae as ref, av as h} from './vendor-BBJKB6yS.js';
import {colorThemes, lightingThemeVariant, sceneKeyRows} from './color-themes.js';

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
      h('p', {style:{opacity:'.75',marginBottom:'12px'}}, 'Gaming mode shows pixel-art scenes. Turn it off for normal versions without highlighted controls. Key settings stay the same.'),
      h('label', {style:{display:'flex',gap:'8px',alignItems:'center',marginBottom:'16px',cursor:'pointer'}}, [
        h('input', {type:'checkbox',checked:gaming.value,disabled:busy.value,onChange:event=>{gaming.value=event.target.checked;}}),
        h('span', null, 'Gaming mode: pixel art + highlighted controls'),
      ]),
      h('div', {style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))',gap:'12px'}},
        colorThemes.map(theme => h('button', {
          type:'button', disabled:busy.value, title:lightingThemeVariant(theme,gaming.value).description,
          onClick:() => apply(theme),
          style:{padding:'14px',border:'1px solid #8886',borderRadius:'8px',textAlign:'left',
            background:'transparent',color:'inherit',cursor:busy.value?'wait':'pointer',opacity:busy.value?'.6':'1'}
        }, [
          h('strong', {style:{display:'block',marginBottom:'8px'}}, theme.name),
          h('div', {'aria-label':'Approximate keyboard preview',style:{display:'grid',
            gridTemplateColumns:'repeat(15,1fr)',gridTemplateRows:'repeat(5,10px)',
            gap:'2px',background:'#151515',padding:'4px',borderRadius:'5px',marginBottom:'8px'}},
            sceneKeyRows.flatMap((keys,row)=>keys.map(([id,column])=>{
              const color=lightingThemeVariant(theme,gaming.value).customLedData[id];
              return h('span',{style:{gridRow:String(row+1),gridColumn:String(column+1),
                borderRadius:'2px',background:`rgb(${color.red},${color.green},${color.blue})`}});
            }))),
          h('span', {style:{fontSize:'13px',opacity:'.75'}}, lightingThemeVariant(theme,gaming.value).description)
        ]))),
      h('p', {role:'status','aria-live':'polite',style:{minHeight:'24px',marginTop:'10px'}}, message.value)
    ]);
  }
});
