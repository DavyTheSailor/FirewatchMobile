import * as T from 'three';
import {box} from './equipment.js';
import {roadX,trailX,groundHeight} from './terrain.js';

export function lodge({scene,colliders,materials:m},glass){
 const material=color=>new T.MeshStandardMaterial({color});
 const cream=material(0xe1c497),teal=material(0x205553),red=material(0x952f20),metal=material(0x464744);
 const light=new T.MeshStandardMaterial({color:0xffdfaf,emissive:0xffb96a,emissiveIntensity:2});
 const wood=m.planks,dark=m.darkWood;
 function block(x,y,z,w,h,d,mat,solid=false){
  const obj=box(scene,[w,h,d],[x,y,z],mat);obj.castShadow=h>.25;obj.receiveShadow=true;
  if(solid)colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});return obj;
 }
 function sign(text,x,y,z,w,h,bg='#174337',ink='#ffe4ab',glow=.4){
  const c=document.createElement('canvas');c.width=768;c.height=192;const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,768,192);g.strokeStyle=ink;g.lineWidth=5;g.strokeRect(10,10,748,172);
  g.fillStyle=ink;g.textAlign='center';g.font='bold 120px Georgia';g.fillText(text,384,135,704);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:glow}));
  obj.position.set(x,y,z);scene.add(obj);return obj;
 }
 // Motel office and return wing. The open end room is furnished and walkable.
 sign('MOTOR LODGE  •  OFFICE',18,3.24,21.27,9,.9,'#733827');
 block(21, .53,16,4,1,.86,teal);block(21,1.06,16,4.2,.11,1,wood);
 block(21,1.25,16,.52,.31,.43,metal);block(21,1.43,16,.45,.08,.38,cream);
 sign('REGISTRATION',21,.72,16.45,2,.38);
 block(30,1.57,29,8,3.14,28,wood,true);
 block(34,1.55,45,.28,3.1,4,wood,true);block(30,1.55,47,8,3.1,.25,wood,true);
 block(26,1.55,46,.24,3.1,2,wood,true);
 block(30,3.26,31,9,.34,33,dark);block(25,2.91,31,2.5,.2,32,teal);
 block(25, .04,31,2.5,.12,32,m.concrete);
 for(let i=0;i<8;i++){
  const z=17+4*i;
  block(24,1.46,z+1.9,.13,2.9,.13,cream,true);
  if(i<7){block(25.94,1.16,z-1,.15,2.32,1.08,teal);block(25.83,1.1,z-.63,.1,.08,.07,cream)}
  block(25.82,1.58,z+.77,.17,1.4,1.76,cream);block(25.71,1.58,z+.77,.08,1.26,1.63,i%3?glass:m.window);
  block(25.63,1.58,z+.77,.08,1.32,.07,cream);block(25.69,2.56,z-.95,.22,.15,.4,light);
  sign('0'+(i+1),25.78,2.04,z-.98,.64,.32).rotation.y=-Math.PI/2;
 }
 block(31,.32,45,3,.58,1.75,cream,true);block(31,.66,45,2.95,.15,1.77,red);block(32,.8,45,.58,.15,1.38,cream);
 // Store, with a central aisle and a covered timber porch.
 block(-14,1.9,8,16,3.8,.3,wood,true);
 for(const side of [-1,1]){
  block(-14+8*side,1.9,14,.32,3.8,12,wood,true);
  const x=-14+side*4.6;
  block(x,1.9,20,6.9,3.8,.3,wood,true);block(x,1.65,20.18,4.8,1.85,.12,cream);
  block(x,1.65,20.26,4.6,1.68,.08,m.window);
  for(let j=-1;j<=1;j++)block(x+j*1.12,1.65,20.33,.09,1.7,.09,teal);
  for(const dx of [2,7.6])block(-14+dx*side,1.5,22,.22,3,.22,dark,true);
  for(let i=0;i<4;i++){
   block(x,.35+i*.46,13,4,.1,.82,wood,i===0);
   for(let j=0;j<10;j++)if(i!==2||j<3||j>6)block(x-1.76+j*.39,.55+i*.46,13,.27,.32,.46,[teal,cream,red][(i+j)%3]);
  }
  for(const z of [8.7,17.1])block(x,3.5,z,3,.12,.23,light);
 }
 block(-14,3.92,14,17,.32,13,dark);block(-14,3.14,21,17,.25,3.4,teal).rotation.x=.12;
 block(-14,.04,21,16,.13,2.5,wood);sign('PINE RIDGE   •   HIKING & SUPPLY',-14,3.78,20.54,15,1.16);
 block(-14,1.1,9,5,2,.22,dark);sign('TRAIL MAPS   /   FILM   /   BAIT',-14,1.67,9.13,4,.61);
 const storeLight=new T.PointLight(0xffcf93,32,9);storeLight.position.set(-14,3,14);scene.add(storeLight);
 // Road sign, floodlights and period drinks machine.
 for(const x of [-8,-4])block(x,2.45,50,.18,4.9,.18,metal,true);
 block(-6,4.52,50,6,2.8,.34,teal);
 sign('Pine Ridge',-6,5.19,50.18,5.8,1.18,'#19494b','#fff3bf',1.8);
 sign('M O T E L',-6,3.88,50.18,5.8,1.26,'#962f22','#ffd394',2);
 sign('VACANCY',-6,2.61,50.19,3.62,.66,'#231817','#ff5b36',1.6);
 block(10,.97,22,1,1.94,.86,red,true);sign('Cola',10,1.46,22.45,.89,.55,'#9f1a10');block(10,.44,22.45,.66,.21,.05,metal);
 for(const [x,z] of [[4,41],[-19,25],[21,25]]){
  block(x,2.6,z,.12,5.2,.12,metal,true);block(x,5.19,z,1.25,.14,.55,teal);block(x,5.09,z,1.12,.08,.47,light);
  const lamp=new T.SpotLight(0xffcc88,88,16,1.17,.65,1.85);
  lamp.target.position.set(x,0,z);scene.add(lamp.target);lamp.castShadow=x===4;lamp.shadow.mapSize.setScalar(512);lamp.shadow.normalBias=.025;lamp.position.set(x,4.93,z);scene.add(lamp);
 }
 for(const z of [168,78,12,-51,-202,-245,-281,-338,-400]){
  const x=z>55?roadX(z)+5.6:trailX(z)+(z< -270?5:2.6),y=groundHeight(x,z);
  const text=z>55?(z>100?'PINE RIDGE  ¼ MI':'MOTEL  ↑'):z===12?'FIRE LOOKOUT  ↑':z===-245?'RIVER CROSSING':'LOOKOUT  ↑';
  block(x,y+.95,z,.15,2,.15,wood,true);block(x,y+1.77,z,2.3,.65,.16,dark);
  sign(text,x,y+1.77,z+.09,2.2,.57,'#493425','#f1d6a7',.18);
 }
}