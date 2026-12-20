import {defaults,assign,slots,REEL} from './simulation.js';
const el=id=>document.getElementById(id);
export const ui={book:el('book'),hint:el('hint'),sub:el('subtitle'),touch:el('touch')};
const storage='pine-ridge-1970';
let stored={};try{stored=JSON.parse(localStorage.getItem(storage))||{}}catch{}
export const settings={exposure:1,bloom:true,motion:1,volume:.55,sensitivity:1,captions:true,mute:false,...stored,keys:{...defaults,...stored.keys}};
export function save(){try{localStorage.setItem(storage,JSON.stringify(settings))}catch{}}
export const key=a=>settings.keys[a].replace(/^Key|^Digit/,'');
export function journal(run,w,rig,actions){
 const page=el('page'),nav=el('tabs');let binding=null;
 function line(text){const p=document.createElement('p');p.textContent=text;page.append(p)}
 function button(name,fn,parent=page){const b=document.createElement('button');b.textContent=name;b.onclick=fn;parent.append(b)}
 function show(tab='Journal'){
  binding=null;ui.book.hidden=false;ui.book.classList.toggle('pack',tab==='Pack');
  el('summary').textContent=actions.title()?'06:30 PM  ·  The north road':actions.goal();
  el('section').textContent=tab.toUpperCase();page.replaceChildren();nav.replaceChildren();
  for(const name of ['Journal','Objectives','Film','Settings','Controls'])button(name,()=>show(name),nav);
  if(!actions.title())button('Resume',actions.resume,nav);
  if(tab==='Journal'){
   line('Pine Ridge, October 1970. The trail begins between the office and the hiking store.');
   button(actions.title()?'Turn the key →':'Continue →',actions.resume);
   if(actions.canSave())button('Save checkpoint',()=>{try{actions.checkpoint();line('Checkpoint saved. Download film separately.')}catch{line('Storage unavailable. Checkpoint not saved.')}});
   if(actions.title())button('Begin at the motel',actions.skip);else button('Return to title',actions.menu);
   line(`${key('use')} · interact   /   ${key('watch')} · wristwatch   /   ${key('skip')} · skip drive`);
  }else if(tab==='Pack'){
   for(const i of run.items.filter(i=>['bag','hand'].includes(i.at))){
    button(i.label+(i.at==='hand'?' · held':'')+(i.on?' · on':'')+(i.type==='film_reel'?` · ${Math.ceil(REEL-i.used)}s`:''),()=>{
      if(slots.includes(i.id)){rig.equip(i.at==='hand'?null:i.id);actions.resume()}
     else if(i.type==='film_reel'){if(run.load(i.id))actions.resume();else line('Hold the Sony and choose an unspent reel.')}
     else if(i.id==='cells'&&rig.held){run.byId[rig.held].charge=1;i.at='consumed';show(tab)}
     else line(i.label+' · packed');
    });
   }
  }else if(tab==='Settings'){
   button(`Graphics · ${settings.high?'High':'Balanced'} (next launch)`,()=>{settings.high=!settings.high;save();show(tab)});
   for(const [name,max] of [['volume',1],['sensitivity',3],['motion',1],['exposure',2]]){
    const label=document.createElement('label'),range=document.createElement('input');range.type='range';range.min=['exposure','sensitivity'].includes(name)?.25:0;range.max=max;range.step=.05;range.value=settings[name];range.oninput=()=>{settings[name]=+range.value;save()};label.append(name+' ',range);page.append(label,document.createElement('br'));
   }
   for(const k of ['bloom','reducedFlashes','captions','mute'])button(`${k} · ${settings[k]?'on':'off'}`,()=>{settings[k]=!settings[k];save();show(tab)});
  }else if(tab==='Controls'){
   line('Select an action, then press a key. Conflicts swap. Escape cancels.');
   for(const action in defaults)button(`${action}  ·  ${key(action)}`,()=>{binding=action;el('section').textContent='Press a key for '+action});
   button('Restore defaults',()=>{settings.keys={...defaults};save();show(tab)});
  }else if(tab==='Film'){
   actions.film.show(page);
   for(const i of run.items.filter(i=>i.type==='film_reel'))line(`${i.label} · ${i.at} · ${Math.floor(i.used)} / 1800 s`);
  }else line(actions.goal());
  if(actions.title()){nav.replaceChildren();button('Back to main menu',()=>{ui.book.hidden=true;el('title').hidden=false},nav)}
  page.parentNode.scrollTop=0;
 }
 return {show,capture(code){if(!binding)return false;assign(settings.keys,binding,code);save();show('Controls');return true}};
}
