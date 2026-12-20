import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadEquipment} from './models.js';
import {groundHeight,roadX} from './terrain.js';
const loader=new GLTFLoader();
async function fitted(name,size,axis='y'){
 const {scene}=await loadEquipment(loader,new URL(`../assets/${name}.glb`,import.meta.url));
 const obj=new T.Group();obj.add(scene);
 const box=new T.Box3().setFromObject(obj),v=box.getSize(new T.Vector3());
 if(axis==='z'&&v.x>v.z)scene.rotation.y+=Math.PI/2;
 box.setFromObject(obj).getSize(v);scene.scale.multiplyScalar(size/v[axis]);
 box.setFromObject(obj);const center=box.getCenter(new T.Vector3());scene.position.sub(center);scene.position.y+=center.y-box.min.y;
 obj.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
 return obj;
}
export async function landmarks(w,panel){
 const {scene,firetower:t,colliders}=w;
 const tower=await fitted('fire_tower',26);
 const wood=await new T.TextureLoader().loadAsync(new URL('../assets/polyhaven/weathered_planks/textures/weathered_planks_diff_2k.jpg',import.meta.url).href);
 wood.colorSpace=T.SRGBColorSpace;wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.repeat.set(5,5);
 tower.traverse(m=>{if(m.isMesh&&!m.material.map){m.material.map=wood;m.material.color.set(0xe4c19a);m.material.roughness=.88}});
 t.group.clear();t.group.add(tower,t.beacon);t.beacon.position.set(0,26.25,0);
 const bulb=new T.Mesh(new T.SphereGeometry(.23),new T.MeshBasicMaterial({color:0xff3219}));t.beacon.add(bulb);
 t.pulse=time=>{const f=.1+Math.pow(Math.max(0,Math.cos(time*3)),6);t.beacon.intensity=f*24;bulb.material.color.setRGB(8*f,.07,.01)};
 const pole=await fitted('old_electric_pole',8);
 const wire=new T.LineBasicMaterial({color:0x191817});let last=new T.Vector3(23,4,21);
 for(let z=28;z<450;z+=24){
  const x=z<60?24:roadX(z)+7,y=groundHeight(x,z),post=pole.clone(),lod=new T.LOD();
  const low=new T.Mesh(new T.CylinderGeometry(.09,.16,8,7),w.materials.log);low.position.y=4;
  lod.addLevel(post,0);lod.addLevel(low,52);lod.position.set(x,y-.18,z);scene.add(lod);
  colliders.push({x,z,radius:.18});const end=new T.Vector3(x,y+7.4,z);
  for(const dx of [-.45,.45]){const a=last.clone(),b=end.clone();a.x+=dx;b.x+=dx;
   const mid=a.clone().lerp(b,.5);mid.y-=1.35;
   scene.add(new T.Line(new T.BufferGeometry().setFromPoints(new T.QuadraticBezierCurve3(a,mid,b).getPoints(20)),wire));}
  last=end;
 }
 document.body.dataset.landmarks='ready';
 const fuse=await fitted('freebie_-_game_art_vintage_fuse_box',1.56);
 fuse.position.copy(panel.position);fuse.position.y-=.78;fuse.position.z=9.38-new T.Box3().setFromObject(fuse).max.z;scene.add(fuse);panel.visible=false;
 const sedan=await fitted('1955_american_sedan_packard_based_free',4.65,'z');
 sedan.traverse(m=>{if(!m.isMesh)return;
  if(m.material.name==='glass'){m.material.transparent=true;m.material.opacity=.17;m.material.depthWrite=false}});
 // The steering wheel is on +Z in the source. Face the hood down -Z.
 sedan.rotation.y=Math.PI;
 const {group:car,lid,driverDoor,windshield,steering}=w.vehicle;
 for(const m of car.children)if(m.isMesh||w.vehicle.wheels.includes(m)||m===steering)m.visible=false;
 car.add(sedan);car.updateWorldMatrix(true,true);
 function hinge(pivot,name,x,y,z){
  const angle=pivot.rotation.y; pivot.clear();pivot.rotation.set(0,0,0);pivot.position.set(x,y,z);
  pivot.attach(sedan.getObjectByName(name));pivot.rotation.y=angle;
 }
 hinge(lid,'Cube006',0,.96,1.24);hinge(driverDoor,'Cube009',-.82,.78,-.84);
 windshield.position.set(0,1.08,-.78);windshield.scale.set(.9,.57,1);windshield.visible=true;
 document.body.dataset.scenery='ready';
}