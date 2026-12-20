import * as T from 'three';
import {box} from './equipment.js';
import {trailX,groundHeight} from './world.js';
import {floorHeight,driveX,gradient} from './terrain.js';
import {lodge} from './lodge.js';
import {landmarks} from './landmarks.js';
import {traces} from './props.js';
export const park=driveX(37);
export function property(w){
 const {scene,colliders,materials:m}=w;
 // Recess the ground beneath the foundation; walls hide the edge of the cut.
 const g=w.terrain.geometry,p=g.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getX(i)>=12&&p.getX(i)<=24&&p.getZ(i)>=10&&p.getZ(i)<=20)p.setY(i,-3.35);
 p.needsUpdate=true;g.computeVertexNormals();
 const wood=m.planks,stone=0x585650;
 function wall(x,z,width,d){
  box(scene,[width,6.4,d],[x,.2,z],wood);
  colliders.push({minX:x-width/2,maxX:x+width/2,minZ:z-d/2,maxZ:z+d/2});
 }
 wall(11,15,.35,12);wall(25,15,.35,12);wall(18,9,14,.35);wall(14,21,6,.35);wall(22,21,6,.35);
 // Stairwell is on the west side. A rail separates the upper landing.
 box(scene,[12,.16,12],[19,0,15],wood);box(scene,[2,.16,3],[12,0,19.5],wood);
 box(scene,[14,.12,12],[18,-3,15],m.concrete).receiveShadow=true;box(scene,[14,.18,12],[18,3.4,15],wood);
 for(let i=0;i<17;i++)box(scene,[2,.2,.36],[12,-.02-i*.178,17.84-i*.35],wood);
 box(scene,[.12,1,6],[13,.55,15],m.darkWood);box(scene,[2,1,.12],[12,.55,12],m.darkWood);
 for(const dir of [-1,1])box(scene,[8.2,.27,13],[18+dir*3.6,5,15],m.darkWood).rotation.z=-dir*.4;
 box(scene,[7,.14,2],[18,.02,22],wood);box(scene,[7,.2,2],[18,2.8,22],m.darkWood);
 const glass=new T.MeshStandardMaterial({color:0x1c1b1a,emissive:0xff9b36,emissiveIntensity:0});
 for(const x of [14,22]){box(scene,[1.6,1.4,.1],[x,1.65,21.19],glass);box(scene,[.08,1.5,.15],[x,1.65,21.23],wood);}
 const bulbs=[[18,2.45,22],[17,2.6,16],[18,-.55,15]].map(v=>{const l=new T.PointLight(0xffad60,0,8);l.position.set(...v);scene.add(l);box(scene,[.14,.2,.14],v,glass);return l});
 const lever=box(scene,[.13,.34,.095],[19,-1.38,9.53],0xa33417);lever.rotation.x=.7;
 const panel=box(scene,[1.65,1.6,.23],[18.8,-1.37,9.3],0x35433f);
 let replacement;
 for(let i=0;i<4;i++){
  const fuse=new T.Mesh(new T.CylinderGeometry(.09,.09,.16,16),new T.MeshStandardMaterial({color:0xc4bda7}));fuse.rotation.x=Math.PI/2;fuse.position.set(18.25+i*.33,-1.85,9.48);scene.add(fuse);
  if(i===2){replacement=fuse;fuse.visible=false;fuse.material.color.set(0xbb7e3b)}
 }
 const needles=[18.45,19.12].map(x=>{box(scene,[.5,.3,.08],[x,-.94,9.44],0xe5d2a4);return box(scene,[.018,.2,.035],[x,-.94,9.5],0x180f0a)});
 box(scene,[2,.95,.8],[23,-2.48,19],wood);const spare=box(scene,[.23,.15,.15],[23,-1.94,19],0xbb7e3b);
 w.sceneryReady=landmarks(w,panel);
 traces(scene);
 lodge(w,glass);
 let stage=0;
 function restore(n){
  stage=n;spare.visible=n===0;replacement.visible=n>=2;lever.rotation.x=n===3?-.7:.6;
  glass.emissiveIntensity=n===3?1.6:0;bulbs.forEach(b=>b.intensity=n===3?23:0);needles.forEach(p=>p.rotation.z=n===3?-.9:0);
 }
 return {get power(){return stage===3},
  get stage(){return stage},restore,
  inside:(x,z)=>x>11&&x<25&&z>9&&z<21,
  floor(x,z,y){if(!this.inside(x,z))return floorHeight(x,z);
   if(x<13&&z>=12&&z<=18)return (z-18)*.5+.08;
   return y< -1.42?-2.94:.08},
  pass(x,z,y){if(gradient(x,z)>.84||!w.isPassable(x,z,.31))return false;
   if(y>-.5&&Math.abs(x-21)<2.4&&Math.abs(z-16)<.81)return false;
   if(Math.abs(x-park)<1.4&&Math.abs(z-37)<2.73)return false;
   if(x>12.7&&x<13.3&&z>12&&z<18)return false;
   if(x>11&&x<13&&z<=12&&y> -1.4&&z>9)return false;
   return Math.abs(this.floor(x,z,y)-y)<.46;},
  action(x,z,y){if(y> -2)return null;
   if(Math.hypot(x-23,z-19)<2&&stage===0)return ['Take spare fuse',()=>restore(1)];
   if(Math.hypot(x-19,z-9.5)<2&&stage<3)return [['Find spare on bench','Fit marked fuse','Throw main lever'][stage],()=>{if(stage)restore(stage+1)}];
  }};
}
export function drive(w,t,look,motion){
 const {group:car,driverDoor,steering,lamp,radioGlow}=w.vehicle;
 w.vehicle.wipe(0);
 const z=37+Math.max(0,285-t)*1.48,x=driveX(z),a=Math.atan2(driveX(z+.5)-driveX(z-.5),1);
 const wheel=(side,axle)=>groundHeight(x+side,z+axle)+motion*(t<180?.008:.043)*Math.sin((z+axle)*2.4+side)*Math.cos((z+axle)*.63);
 const fl=wheel(-1,-1.5),fr=wheel(1,-1.5),bl=wheel(-1,1.5),br=wheel(1,1.5),roll=(fr+br-fl-bl)/4;
 const k=T.MathUtils.smoothstep(t,280,285);
 car.position.set(x,(fl+fr+bl+br)/4+.04,z);car.rotation.set((fl+fr-bl-br)/6,a*(1-k),roll*(1-k),'YXZ');steering.rotation.z=-a*2;
 w.vehicle.wheels.forEach(o=>o.rotation.x=z/.43);driverDoor.rotation.y=-1.16*(T.MathUtils.smoothstep(t,289,291)-T.MathUtils.smoothstep(t,296,298));
 car.children.forEach(o=>{if(o.isSpotLight)o.intensity=t<288?480:0});radioGlow.intensity=t<288?.18:0;lamp.emissiveIntensity=t<288?2:0;
 const exit=T.MathUtils.smoothstep(t,291,296);w.camera.position.copy(car.localToWorld(new T.Vector3(-.36,1.15,.09))).lerp(new T.Vector3(park-1.95,1.72,37.5),exit);
 w.camera.rotation.set(-.065+look.pitch*(1-exit),a*(1-k)+look.yaw*(1-exit)+exit*Math.PI,roll*.43*(1-k),'YXZ');
}
