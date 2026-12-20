import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadEquipment} from './models.js';
import {portapak} from './cameraRig.js';
export function box(parent,size,pos,color){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),color?.isMaterial?color:new T.MeshStandardMaterial({color}));mesh.position.set(...pos);parent.add(mesh);return mesh;
}
export function equipment(world,run,sound){
 const {vehicle,camera,scene}=world,loader=new GLTFLoader(),models={},cache=new Map();
 const files={receiver:'radio_from_the_ussr_1967',lamp:'old_flashlight',camera:'sony_runtime',film_reel:'film_reel',station:'soviet_radio_station__r-354_game-ready'};
 const lengths={receiver:.34,lamp:.27,camera:.42,film_reel:.154,station:.39};
 const hand=new T.Group();camera.add(hand);
 const cloth=new T.MeshStandardMaterial({color:0x625440,roughness:.95});
 const glove=new T.MeshStandardMaterial({color:0x3e281b});
 const arm=box(hand,[.105,.12,.44],[.012,-.125,.23],cloth);arm.rotation.x=.31;
 box(hand,[.116,.084,.14],[0,-.052,.02],glove);
 const thumb=box(hand,[.034,.038,.083],[-.044,-.002,.032],glove);
 const beam=new T.SpotLight(0xffe3b5,85,52,.29,.64,1.45);beam.castShadow=true;beam.shadow.mapSize.set(1024,1024);
 const tray=new T.Group();vehicle.group.add(tray);
 box(tray,[1.28,.035,.79],[0,.672,1.77],0x543a28).receiveShadow=true;
 for(const z of [1.765,1.979,2.158])box(tray,[1.21,.023,.009],[0,.7,z],0xa27b48);
 const jobs=[];let queue=Promise.resolve();
 for(const [i,item] of run.items.entries()){
  const id=item.id,root=new T.Group();models[id]=root;vehicle.group.add(root);
  const reel=item.type==='film_reel';
  const slots={bag:[-.4,1.57],camera:[-.06,1.58],lamp:[.32,1.57],cb:[.51,1.57],compass:[-.51,1.88],matches:[-.3,1.88],cells:[-.09,1.88]};
  if(item.at==='store'){
   scene.add(root);root.position.set(id==='station'?-18.6:-9.4,1.32,13.12);
  }else{
   const [x,z]=reel?[i<11?.14+(i-8)*.174:-.38+(i-11)*.19,i<11?1.88:2.065]:slots[id];
   root.position.set(x,.69,z);
  }
  const file=files[item.type];
  const size=reel?[.15,.04,.15]:id==='bag'?[.42,.22,.28]:id==='lamp'?[.05,.05,.24]:id==='cb'?[.08,.16,.06]:[.19,.09,.15];
  const base=box(root,size,[0,size[1]/2,0],id==='bag'?0x66664c:reel?0x897c62:0x302e2b);
  if(file){
   if(!cache.has(file)){const task=queue.then(()=>loadEquipment(loader,new URL(`../assets/${file}.glb`,import.meta.url)));cache.set(file,task);queue=task.catch(()=>{});}
   jobs.push(cache.get(file).then(({scene:source})=>{
    const model=source.clone(),wrapper=new T.Group();wrapper.add(model);
    if(id==='camera'){sony.attach(model);root.remove(base);root.userData.loaded=true;return}
    const bounds=new T.Box3().setFromObject(model),dim=bounds.getSize(new T.Vector3());
    if(id==='lamp'||reel){
     if(id==='lamp')wrapper.rotation.y=Math.PI; // Glass faces +Z after the model's root transform.
     else if(dim.x<dim.y&&dim.x<dim.z)wrapper.rotation.z=Math.PI/2;else if(dim.z<dim.y)wrapper.rotation.x=Math.PI/2;
    }
    wrapper.scale.setScalar(lengths[item.type]/Math.max(dim.x,dim.y,dim.z));bounds.setFromObject(wrapper);
    wrapper.position.copy(bounds.getCenter(new T.Vector3())).negate();wrapper.position.y=-bounds.min.y;
    wrapper.traverse(o=>{if(o.isMesh){o.receiveShadow=true;if(o.material.name==='Flashlight_glass'){
     glass=o.material;const face=new T.Box3().setFromObject(o);face.getCenter(beam.position);beam.position.z=face.min.z-.003;
     beam.target.position.copy(beam.position);beam.target.position.z-=6;
    }}});
    root.remove(base);root.add(wrapper);root.userData.loaded=true;
   }).catch(err=>{console.error('Model unavailable',file,err)}));
  }
  if(id==='compass'){
   root.remove(base);
   for(const [radius,y,color] of [[.071,.015,0x967343],[.059,.021,0xeee0b6]]){
    const face=new T.Mesh(new T.CylinderGeometry(radius,radius,.03,24),new T.MeshStandardMaterial({color}));
    face.position.y=y;root.add(face);
   }
   for(let n=0;n<12;n++){
    const a=n*Math.PI/6;
    box(root,[.003,.003,.01],[.05*Math.sin(a),.037,.05*Math.cos(a)],0x201f18).rotation.y=a;
   }
   box(root,[.01,.005,.08],[0,.04,0],0xa12518).name='needle';
  }
  if(id==='matches'){
   base.scale.set(.68,.42,.56);base.position.y=.019;base.material.color.set(0xc9a56a);
   box(root,[.092,.002,.061],[0,.039,0],0x90322a);
   box(root,[.048,.003,.012],[0,.04,0],0xffd386);
  }
  if(id==='cells'){
   root.remove(base);
   for(const x of [-.027,.027]){
    const cell=new T.Mesh(new T.CylinderGeometry(.023,.023,.112,14),new T.MeshStandardMaterial({color:0x343c3d}));
    cell.rotation.x=Math.PI/2;cell.position.set(x,.023,0);root.add(cell);
    box(root,[.038,.038,.021],[x,.023,.049],0xe9ad50);
   }
  }
  if(id==='bag')for(const x of [-.14,.14])box(root,[.027,.23,.29],[x,.115,0],0x35281a);
  if(id==='cb'){
   box(root,[.005,.32,.005],[-.028,.31,0],0xbcbdb6);box(root,[.06,.04,.005],[0,.118,.032],0xebe0b5);
   for(let i=0;i<7;i++)box(root,[.058,.004,.003],[0,.02+i*.01,.031],0x0a0907);
  }
 }
 const cargo=new T.PointLight(0xffb369,0,1.45),cabin=new T.PointLight(0xffc580,0,1.65);
 cargo.position.set(0,1.16,1.84);cabin.position.set(0,1.29,.21);vehicle.group.add(cargo,cabin);
 vehicle.cargo=cargo;
 const sony=portapak(models.camera);
 let glass;
 const ready=Promise.all(jobs).then(()=>document.body.dataset.assets=String(Object.values(models).filter(m=>m.userData.loaded).length));
 models.lamp.add(beam,beam.target);beam.position.set(0,.03,-.14);beam.target.position.set(-.35,.25,-6);beam.visible=false;beam.intensity=0;
 const wrist=new T.Group();camera.add(wrist);box(wrist,[.41,.1,.115],[-.1,0,0],cloth);box(wrist,[.16,.086,.12],[.165,0,0],glove);box(wrist,[.067,.113,.125],[0,0,0],0x37241b);
 const dial=new T.Mesh(new T.CircleGeometry(.043,48),new T.MeshBasicMaterial({color:0xcfc6a7}));dial.position.z=.065;wrist.add(dial);
 const ink=new T.MeshBasicMaterial({color:0x191b18});
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(dial,[.002,.006,.001],[Math.sin(a)*.036,Math.cos(a)*.036,.002],ink).rotation.z=-a}
 const hands=[.022,.031].map(l=>{const pivot=new T.Group();dial.add(pivot);box(pivot,[.002,l,.001],[0,l/2,.004],ink);return pivot});
 let held=null,target=null,swap=0,press=0,watch=0;
 const origins=Object.values(models).map(model=>({model,parent:model.parent,position:model.position.clone()}));
 function reset(){
  held=target=null;swap=press=watch=0;
  beam.visible=hand.visible=false;beam.intensity=cargo.intensity=cabin.intensity=0;
  for(const {model,parent,position} of origins){
   parent.add(model);model.position.copy(position);model.rotation.set(0,0,0);
  }
 }
 function equip(id){if(swap||press||id&&run.byId[id]?.at!=='bag')return false;swap=1;target=id;return true}
 function place(point){if(!held||swap||press||!run.place(held))return;const root=models[held];scene.add(root);root.position.copy(point);root.rotation.set(0,camera.rotation.y,0);held=null;sound.click()}
 function update(dt,t,h,watching,bob,hide,driving,motion=1){
  if(held==='compass')models.compass.getObjectByName('needle').rotation.y=-camera.rotation.y;
  const lift=T.MathUtils.smoothstep(-vehicle.lid.rotation.x,.05,.75);cargo.intensity=lift*.95;cabin.intensity=lift*.52;
  if(swap){const prev=swap;swap=Math.max(0,swap-dt*1.12);if(prev>.5&&swap<=.5){
    if(held)models[held].removeFromParent();run.equip(target);held=target;
    if(held){const obj=models[held];(held==='camera'?camera:hand).add(obj);obj.position.set(0,0,0);obj.rotation.set(0,0,0)}sound.click();
  }}
  if(press){const prev=press;press=Math.max(0,press-dt);if(prev>.2&&press<=.2){run.toggle('lamp');sound.click()}}
  thumb.rotation.x=-.6*Math.sin(press/.44*Math.PI);
  const on=run.byId.lamp.on;beam.intensity=T.MathUtils.damp(beam.intensity,on?85*Math.min(1,run.byId.lamp.charge*7+.1):0,30,dt);beam.visible=beam.intensity>.1;
  if(glass?.emissive)glass.emissive.setRGB(beam.intensity*.025,beam.intensity*.019,beam.intensity*.01);
  for(const item of run.items)models[item.id].visible=item.at!=='bag'&&item.at!=='loaded'&&item.at!=='consumed'&&(item.at!=='trunk'||vehicle.lid.rotation.x<-.35);
  watch=T.MathUtils.damp(watch,watching?1:0,9,dt);
  wrist.position.set(-.32+watch*.27,(driving?-.32:-.48)+watch*.43+bob,-.64+watch*.3);wrist.rotation.z=.32-watch*.3;wrist.visible=!hide;
  hands[0].rotation.z=-h*Math.PI/6;hands[1].rotation.z=-h*Math.PI*2;
  const dip=Math.sin(swap*Math.PI);hand.visible=!!held&&!hide;
  hand.position.set(.264,-.225+bob-dip*.53-watch*.23,-.57);hand.rotation.set(-.48*dip,.043,.06*Math.sin(t*2)+press*.44);
  if(held==='lamp')hand.rotation.set(.016-.48*dip,.052,.02*Math.sin(t*2)+press*.14);
  sony.update(dt,t,run.byId.camera.at,camera.rotation.y,bob,hide,dip,motion);
  if(held==='camera')hand.position.copy(models.camera.position).add(new T.Vector3(0,-.059,0));
 }
 return {reset,ready,beam,models,lens:sony.lens,update,equip,place,get held(){return held},get busy(){return !!(press||swap)},toggle(){if(held==='lamp'&&!swap&&!press)press=.44;else if(held!=='lamp')equip('lamp')}};
}
