import {aK as defineComponent, av as h} from './vendor-BBJKB6yS.js';

export default defineComponent({
  name: 'LayoutPicker',
  props: {value: String, onChange: Function},
  setup(props) {
    return () => h('section', {style:{padding:'18px',marginBottom:'18px',border:'1px solid #8885',borderRadius:'8px'}}, [
      h('label', {style:{display:'flex',alignItems:'center',gap:'12px',flexWrap:'wrap'}}, [
        h('strong', 'Interface layout'),
        h('select', {
          value:props.value,
          onChange:event => props.onChange?.(event.target.value),
          style:{padding:'8px 12px',border:'1px solid #8888',borderRadius:'6px',background:'#303034',color:'#fff'}
        }, [h('option',{value:'classic'},'Classic'), h('option',{value:'tech'},'Tech')])
      ]),
      h('p', {style:{marginTop:'8px',opacity:'.75',fontSize:'13px'}},
        'Switching reloads the editor. Your saved profiles stay in this browser.')
    ]);
  }
});
