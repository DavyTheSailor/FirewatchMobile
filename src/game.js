import {conditions,storm,roof} from './storm.js';
import {metres,gradient} from './terrain.js';
function loading(step,text){
 document.querySelector('#loadStage').textContent=text;
 document.querySelector('#loading progress').value=step;
}
import * as T from 'three';
import {createWorld} from './world.js';
import {atmosphere} from './weather.js';
import {createRun,slots,hour,parseCheckpoint} from './simulation.js';
import {property,park,drive} from './property.js';
import {equipment} from './equipment.js';
import {audio} from './audio.js';
import {film} from './film.js';
import {journal,settings,save,key,ui} from './journal.js';

async function boot(){
 const canvas=document.querySelector('#world');
 canvas.addEventListener('webglcontextlost',()=>{document.body.dataset.graphicsLost='true'});
 const renderer=new T.WebGLRenderer({canvas,antialias:!!settings.high});
 window.addEventListener('pagehide',event=>{
  if(!event.persisted){renderer.dispose();renderer.forceContextLoss()}
 });
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.setSize(innerWidth,innerHeight);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const camera=new T.PerspectiveCamera(68,innerWidth/innerHeight,.035,1900);camera.rotation.order='YXZ';
 loading(1,'Surveying terrain and planting woodland');
 const w=await createWorld(renderer,camera,settings.high),run=createRun(),home=property(w),view=atmosphere(renderer,w,camera,settings.high),sound=audio(),rig=equipment(w,run,sound);
 loading(2,'Loading equipment, landmarks and sound');
 let advance=storm();w.beam=rig.beam;
 let suspended=null,nextSave=0,saveWarning=false;
 const p=new T.Vector3(park-1.95,0,37.5),v=new T.Vector3(),look={pitch:0,yaw:0},down=new Set();
 let mode='title',paused=true,open=false,finder=false,done=false,intro=0,height=1.72,step=0,breath=0,noticeEnd=0,lastGoal='',last=performance.now();
 const dev=location.hostname==='127.0.0.1'?new URLSearchParams(location.search):new URLSearchParams();
 const archive=film(renderer,w,run,rig,notify);
 function goal(){return done?'Fire tower reached.':'Reach the fire tower.'}
 function notify(text){ui.sub.textContent=text;noticeEnd=run.elapsed+3}
 function arrive(){
  intro=300;mode='walk';drive(w,300,look,0);look.pitch=-.15;look.yaw=Math.PI;down.clear();
  if(dev.get('spawn')==='trunk'){p.set(park,0,40.3);look.yaw=0;look.pitch=-.58}
  if(dev.get('spawn')==='basement'){p.set(19,-2.94,11);look.yaw=0}
   if(dev.get('spawn')==='porch'){p.set(18,0,22);look.yaw=0}
  if(dev.get('equipment')==='all')run.items.forEach(i=>run.take(i.id));
 }
 function resume(){
  if(mode==='title'&&suspended){mode=suspended;suspended=null}
  camera.visible=true;ui.hint.hidden=ui.sub.hidden=false;
  document.querySelector('#title').hidden=true;
  if(mode==='title'){mode='drive';if(dev.get('skipIntro')==='1')arrive()}
  ui.book.querySelectorAll('video').forEach(video=>video.pause());
  paused=false;ui.book.hidden=true;ui.touch.hidden=!matchMedia('(pointer:coarse)').matches;last=performance.now();sound.start();
  if(ui.touch.hidden)canvas.requestPointerLock?.()?.catch(()=>{});
 }
 const saveKey='pine-ridge-checkpoint-v1',autoKey='pine-ridge-autosave-v1';
 function checkpoint(key=saveKey){
  const items=run.items.map(i=>{
   const model=rig.models[i.id];return {...i,at:i.at==='hand'?'bag':i.at,on:i.at==='world'&&i.id!=='camera'&&i.on,
    transform:i.at==='world'?[...model.position.toArray(),model.rotation.y]:null};
  });
  const {elapsed,phase,recorded,stamina,exhausted}=run;
  localStorage.setItem(key,JSON.stringify({layout:3,drive:mode==='drive'?intro:null,items,clock:{progress:run.progress,wet:run.wet,elapsed,phase,recorded,stamina,exhausted},p:p.toArray(),look,done,open,stage:home.stage}));
 }
 function autosave(){
  if(mode==='title')return;
  nextSave=performance.now()+15000;
  try{checkpoint(autoKey);saveWarning=false}
  catch{if(!saveWarning)notify('Browser storage unavailable. Progress kept in this tab only.');saveWarning=true}
 }
 window.addEventListener('pagehide',autosave);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)autosave()});
 function readCheckpoint(key=saveKey){
  try{
   const data=parseCheckpoint(localStorage.getItem(key));
   if(data?.layout===1){
    data.p=[park,0,40.3];data.look={pitch:-.3,yaw:0};
    for(const item of data.items)if(item.at==='world')Object.assign(item,{at:'bag',on:false,transform:null});
   }
   if(data?.layout===2){
    const [x,y,z]=data.p;
    if(z<0&&!home.pass(x,z,y))data.p=[w.getTrailX(z),home.floor(w.getTrailX(z),z,0),z];
    for(const i of data.items)if(i.at==='world'&&i.transform[2]<0)Object.assign(i,{at:'bag',on:false,transform:null});
    data.clock.progress=metres(z);
   }
   return data;
  }catch{}return null;
 }
 function restore(data){
  resetSession();
  if(data.drive!=null){mode='drive';intro=data.drive}else arrive();
  p.fromArray(data.p);Object.assign(look,data.look);Object.assign(run,data.clock);done=data.done;open=data.open;home.restore(data.stage);
  data.items.forEach(({transform,...i},index)=>{
   Object.assign(run.items[index],i);
   if(i.at==='world'){const m=rig.models[i.id];w.scene.add(m);m.position.fromArray(transform);m.rotation.set(0,transform[3],0)}
  });
  resume();
 }
 function resetSession(){
  const fresh=createRun();
  for(const key of ['elapsed','phase','progress','wet','recorded','stamina','exhausted'])run[key]=fresh[key];
  for(const item of run.items)Object.assign(item,fresh.byId[item.id]);
  rig.reset();bounds.clear();advance=storm();home.restore(0);w.vehicle.lid.rotation.x=0;
  suspended=null;nextSave=intro=step=breath=noticeEnd=0;open=finder=done=false;height=1.72;
  ui.hint.textContent=ui.sub.textContent=lastGoal='';
  p.set(park-1.95,0,37.5);look.pitch=look.yaw=0;v.set(0,0,0);down.clear();
 }
 function startGame(motel){resetSession();mode='drive';if(motel||dev.get('skipIntro')==='1')arrive();resume()}
 function menu(){
  autosave();suspended=mode;mode='title';camera.visible=false;
  ui.hint.hidden=ui.sub.hidden=ui.book.hidden=true;title.hidden=false;
  w.materials.detail(w.firetower.position.z);refreshSaves();
 }
 const book=journal(run,w,rig,{film:archive,title:()=>mode==='title',canSave:()=>mode==='walk',checkpoint,goal,resume,menu,skip:()=>startGame(true)});
 function pause(tab){archive.stop();finder=false;paused=true;down.clear();v.set(0,0,0);ui.touch.hidden=true;document.exitPointerLock?.();sound.pause();autosave();book.show(tab)}
 const ray=new T.Raycaster(),centre=new T.Vector2(),hit=new T.Vector3(),bounds=new Map();
 function nearby(){
  const {x,y,z}=p;
  const atCar=Math.hypot(x-park,z-39.4)<2.25&&z>38.75;
  camera.updateWorldMatrix(true,false);ray.setFromCamera(centre,camera);
  let best=2.72,item;
  for(const i of run.items){
   if(i.at==='trunk'&&(!atCar||!open||w.vehicle.lid.rotation.x> -1))continue;
   if(i.at==='store'&&(x< -22||x> -6||z<13.35||z>16))continue;
   if(!['trunk','store','world'].includes(i.at))continue;
   const model=rig.models[i.id];
   if(i.at==='world'&&model.position.distanceTo(p)>3)continue;
   if(!bounds.has(i.id)||i.at==='world'){
    model.updateWorldMatrix(true,true);bounds.set(i.id,new T.Box3().setFromObject(model).expandByScalar(.012));
   }
   if(!ray.ray.intersectBox(bounds.get(i.id),hit))continue;
   const distance=hit.distanceTo(camera.position);
   if(distance<best){best=distance;item=i}
  }
  if(item)return ['Pick up '+item.label,()=>{run.take(item.id);rig.models[item.id].visible=false;sound.click()}];
  if(atCar&&ray.ray.direction.z<-.38)return [open?'Close trunk':'Open trunk',()=>{open=!open;sound.click()}];
  return home.action(x,z,y);
 }
 function act(a){
  if(paused){if(mode!=='title'&&['journal','bag'].includes(a))resume();return}
  if(a==='journal'){pause();return}
  if(a==='mute'){settings.mute=!settings.mute;save();return}
  if(mode==='drive'){if(a==='skip')arrive();return}
  if(a==='bag'){if(run.byId.bag.at==='trunk')notify('Collect the canvas pack first.');else pause('Pack');return}
  if(a==='use'){nearby()?.[1]();return}
  if(rig.busy)return;
  const id=rig.held;
  if(a==='talk'&&['station','cb'].includes(id)){
   if(!run.byId[id].on)return notify('Switch on the radio first.');
   sound.transmit();
   return notify(id==='station'?'R-354 · … — …   /   … — …':home.power?'Dispatch: Follow the trail to the lookout.':'Dispatch: Try the fuse box under the house.');
  }
  if(a.startsWith('slot')){finder=false;const next=slots[Number(a.slice(4))-1];if(!rig.equip(id===next?null:next))notify('Not in pack.');return}
  if(a==='lamp'){finder=false;rig.toggle();return}
  if(a==='finder'&&id==='camera')finder=!finder;
  if(a==='reload')notify(run.load()?'Loaded '+run.loaded.label:'Hold the camera and collect a spare reel.');
  if(a==='operate'&&id){
   if(id==='lamp')rig.toggle();else if(['camera','cb','station','receiver'].includes(id)){
    if(run.toggle(id)){sound.click();notify(run.byId[id].label+(run.byId[id].on?' · running':' · stopped'))}else notify('Check film and battery.');
   }
  }
  if(a==='place'&&id){
   const point=p.clone();
   for(let i=0;i<6;i++){point.x-=Math.sin(look.yaw)*.2;point.z-=Math.cos(look.yaw)*.2;if(!home.pass(point.x,point.z,p.y))return notify('Not enough room.');}
   point.y=home.floor(point.x,point.z,p.y)+.06;finder=false;rig.place(point);
  }
 }
 function action(code){return code==='Escape'?'journal':Object.keys(settings.keys).find(a=>settings.keys[a]===code)}
 document.addEventListener('keydown',e=>{
  if(paused&&book.capture(e.code)){e.preventDefault();return}
  const a=action(e.code);if(!a)return;
  if(paused&&mode==='title')return;
  e.preventDefault();if(!e.repeat){if(!paused)down.add(a);act(a)}
 });
 document.addEventListener('keyup',e=>down.delete(action(e.code)));
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!paused)pause()});
 window.addEventListener('blur',()=>{if(!paused)pause()});
 let drag=false;
 canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)};canvas.onlostpointercapture=()=>drag=false;
 document.addEventListener('pointermove',e=>{
  if(paused||(!drag&&document.pointerLockElement!==canvas))return;
  look.yaw-=e.movementX*.002*settings.sensitivity;look.pitch=T.MathUtils.clamp(look.pitch-e.movementY*.002*settings.sensitivity,-1.35,1.1);
  if(mode==='drive')look.yaw=T.MathUtils.clamp(look.yaw,-1.5,1.5);
 });
 for(const b of ui.touch.children){const a=b.dataset.act;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);down.add(a);act(a)};b.onlostpointercapture=()=>down.delete(a)}
 window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);view.resize()});
 function walk(dt){
  const axis=(a,b)=>Number(down.has(a))-Number(down.has(b));
  const sprint=down.has('sprint')&&!down.has('crouch')&&!run.exhausted;
  const incline=gradient(p.x,p.z);
  const speed=down.has('crouch')?.85:down.has('slow')?.9:run.exhausted?1.1:sprint?4.8:1.65;
  const dir=new T.Vector3(axis('right','left'),0,axis('back','forward')).normalize().applyAxisAngle(new T.Vector3(0,1,0),look.yaw);
  v.lerp(dir.multiplyScalar(speed/(1+Math.max(0,incline-.21))),1-Math.exp(-12*dt));const prev=p.clone();
  const x=p.x+v.x*dt,z=p.z+v.z*dt;
  if(home.pass(x,p.z,p.y))p.x=x;if(home.pass(p.x,z,p.y))p.z=z;
  p.y=home.floor(p.x,p.z,p.y);
  const d=Math.hypot(p.x-prev.x,p.z-prev.z);step+=d;
  if(incline>.42&&p.y>prev.y)run.stamina=Math.max(0,run.stamina-(p.y-prev.y)*.15);
  if(!done&&Math.hypot(p.x,p.z+430)<12)done=true;
  if(step>.82){step-=.82;sound.step()}
  run.tick(dt,d>dt*.1,sprint,finder);breath-=dt;if(breath<=0){breath=1.4+run.stamina*3;sound.breath()}
  const bob=settings.motion*(Math.sin(step/.82*Math.PI*2)*Math.min(.03,d*.5)+.006*Math.sin(run.elapsed*2));
  height=T.MathUtils.damp(height,down.has('crouch')?1.08:1.72,9,dt);
  camera.position.copy(p);camera.position.y+=height+bob;camera.rotation.set(look.pitch,look.yaw,0,'YXZ');
  w.vehicle.lid.rotation.x=T.MathUtils.damp(w.vehicle.lid.rotation.x,open?-1.42:0,6,dt);
  const swapping=rig.busy;
  rig.update(dt,run.elapsed,hour(run.phase),down.has('watch'),bob,finder,false,settings.motion);
  if(rig.held!=='camera'||!run.byId.camera.charge)finder=false;
  else if(swapping&&!rig.busy)finder=true;
  const near=nearby(),g=goal();ui.hint.textContent=near?`${key('use')} · ${near[0]}`:'';
  if(lastGoal!==g){lastGoal=g;notify(g);sound.cue()}else if(run.elapsed>noticeEnd)ui.sub.textContent='';
 }
 const cues=[[0,'[Tires on asphalt. Music on the dashboard radio.]'],[75,'Radio: You’re still tuned to the evening programme.'],[81,'Radio: Here’s another one for the long drive home.'],[155,'Weather: Thunderstorms tonight. Watch the bridges.'],[163,'Weather: Heavy rain expected near Pine Ridge…'],[180,'[Static. Tires on gravel.]'],[193,'Should be somewhere up here.'],[229,'[The station fades out.]'],[268,'No lights.'],[288,'[Ignition off.]'],[294,'Christ, it’s cold.']];
 function frame(now){
  const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;
  if(mode==='title'&&now-preview>70){
   preview=now;const t=now*.001,pos=w.firetower.position;
   camera.position.set(9+Math.sin(t*.18)*2*settings.motion,pos.y+9,pos.z+39);
   camera.lookAt(-24,pos.y+12,pos.z);view.draw(.07,t,17.4,false,false,false,settings);
  }
  if(!paused){
   if(mode==='drive'){
    intro+=dt;
    if(intro>=300){arrive();ui.sub.textContent=''}
    else {
     drive(w,intro,look,settings.motion);rig.update(dt,intro,18.5,false,0,false,true);
     ui.hint.textContent='';ui.sub.textContent=settings.captions?(cues.find(([t])=>intro>=t&&intro<t+5)?.[1]||''):'';
    }
   }
   if(mode==='walk'){
    const steps=Math.max(1,Math.ceil(dt/.035));for(let j=0;j<steps;j++)walk(dt/steps);
   }
   const driving=mode==='drive',t=driving?intro:run.elapsed,inside=driving||camera.position.y<roof(p.x,p.z);
   const state=driving?conditions(0,0):advance(run,p.z,dt,settings.reducedFlashes);
    if(now>=nextSave)autosave();
   w.materials.detail(camera.position.z);
   w.update(dt,t);sound.update(t,driving&&intro<288,settings,run,rig,camera,inside,state);
   view.draw(dt,t,hour(run.phase),driving,inside,finder,settings,()=>archive.update(finder),state);
   if(dev.has('spawn'))Object.assign(document.body.dataset,{cargo:w.vehicle.cargo.intensity,rain:state.rain,progress:run.progress,done,mode,z:p.z,held:rig.held||'-',loaded:run.loaded?.id||'-',recording:run.byId.camera.on,finder,busy:rig.busy,light:run.byId.lamp.on,power:home.power});
  }
  requestAnimationFrame(frame);
 }
 // Loopback route test: advance actual movement substeps without waiting for GPU frames.
 if(dev.has('spawn')){
  window.aimGear=id=>{
   const model=rig.models[id];model.updateWorldMatrix(true,true);
   const point=new T.Box3().setFromObject(model).getCenter(new T.Vector3());
   camera.lookAt(point);look.yaw=camera.rotation.y;look.pitch=camera.rotation.x;
   return nearby()?.[0];
  };
  window.gearState=id=>run.byId[id].at;
 }
 if(dev.get('spawn')==='porch')window.routeStep=(direction,metres)=>{
  if(mode!=='walk'||paused)throw Error('Not walking');
  down.add(direction);
  for(let i=0;i<Math.round(metres/.033);i++)walk(.02);
  down.clear();for(let i=0;i<30;i++)walk(.02);
  return [...p.toArray(),nearby()?.[0],home.power];
 };
 if(dev.get('spawn')==='porch'){
  window.inspectRidge=(x,z,yaw=0,pitch=-.1)=>{
   p.set(x,home.floor(x,z,0),z);look.yaw=yaw;look.pitch=pitch;
  };
  window.checkRidge=()=>{
   let y=0,steps=0;
   for(let z=30;z>=-419;z-=.05){
    const x=w.getTrailX(z);if(!home.pass(x,z,y))throw Error('Path blocked: '+[x,y,z]);
    y=home.floor(x,z,y);steps++;
   }
   return {steps,y};
  };
 }
 let completed=2;
 await Promise.all([w.sceneryReady,rig.ready,sound.ready].map(async job=>{await job;loading(++completed,'Preparing the ridge')}));
 view.prepare();
 let preview=-100;
 drive(w,0,look,0);rig.update(0,0,18.5,false,0,true,true);
 loading(6,'Preparing textures and shadow maps');
 const textures=new Set();w.scene.traverse(o=>{if(o.material)for(const t of Object.values(o.material))if(t?.isTexture)textures.add(t)});
 for(const t of textures)renderer.initTexture(t);
 await renderer.compileAsync(w.scene,camera);
 loading(7,'Warming camera and flashlight');
 view.draw(.01,0,18.5,true,false,false,settings);
 rig.models.lamp.visible=rig.beam.visible=true;
 await renderer.compileAsync(w.scene,camera);
 view.draw(.01,0,18.5,true,false,false,settings,undefined,conditions(600,0));
 rig.models.lamp.visible=rig.beam.visible=false;
 renderer.render(w.scene,rig.lens);
 loading(8,'Pine Ridge');
 const summit=w.firetower.position;
 camera.position.set(9,summit.y+9,summit.z+39);
 camera.lookAt(-24,summit.y+12,summit.z);
 w.materials.detail(camera.position.z);
 view.draw(.07,0,18.5,false,false,false,settings);
 document.querySelector('#loading').hidden=true;
 const title=document.querySelector('#title'),start=document.querySelector('#start');
 title.querySelectorAll('button').forEach(b=>b.hidden=false);start.textContent='New game';start.disabled=false;start.onclick=()=>startGame(false);
 document.querySelector('#arrival').onclick=()=>startGame(true);
 function refreshSaves(){
  title.querySelectorAll('#continue,#manual').forEach(b=>b.remove());
  const manual=readCheckpoint(),auto=readCheckpoint(autoKey);
  if(!suspended&&!auto&&!manual)return;
  const b=document.createElement('button');b.id='continue';b.textContent='Continue';
  b.onclick=suspended?resume:()=>restore(auto??manual);start.before(b);
  if(manual&&(auto||suspended)){
   const load=document.createElement('button');load.id='manual';load.textContent='Load checkpoint';
   load.onclick=()=>restore(manual);b.after(load);
  }
 }
 refreshSaves();
 for(const [id,tab] of [['options','Settings'],['keys','Controls']])document.getElementById(id).onclick=()=>{title.hidden=true;book.show(tab)};
 document.querySelector('#credits').onclick=()=>{const el=document.querySelector('#creditText');el.hidden=!el.hidden};
 document.body.dataset.ready='true';requestAnimationFrame(frame);
}
boot().catch(error=>{console.error(error);loading(0,'Unable to start: '+error.message)});
