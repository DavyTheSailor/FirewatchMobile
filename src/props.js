import * as T from 'three';
import {groundHeight,trailX} from './terrain.js';
export function traces(scene){
 const tin=new T.MeshStandardMaterial({color:0x918471,metalness:.64,roughness:.43});
 const ash=new T.MeshStandardMaterial({color:0x2a2422}),paper=new T.MeshStandardMaterial({color:0xe6d6bf});
 const ochre=new T.MeshStandardMaterial({color:0xb07036});
 const label=document.createElement('canvas');label.width=256;label.height=128;const c=label.getContext('2d');
 c.fillStyle='#812f23';c.fillRect(0,0,256,128);c.fillStyle='#edd3a1';c.fillRect(0,32,256,62);
 c.fillStyle='#392923';c.font='bold 19px Georgia';c.fillText('PINE RIDGE',5,62);c.fillText('PINE RIDGE',133,62);c.font='13px monospace';c.fillText('BAKED BEANS',18,82);c.fillText('BAKED BEANS',146,82);
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;const beans=new T.MeshStandardMaterial({map});
 function cylinder(parent,x,y,z,r,h,material){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,18),material);m.position.set(x,y,z);parent.add(m);m.castShadow=true;return m}
 function can(x,y,z,side=false){const g=new T.Group();scene.add(g);g.position.set(x,y+(side?.046:.061),z);if(side)g.rotation.z=1.57;
  cylinder(g,0,0,0,.044,.118,beans);for(const end of [-.059,.059])cylinder(g,0,end,0,.046,.005,tin);cylinder(g,0,.062,0,.04,.002,ash)}
 function butts(x,y,z){for(let i=0;i<4;i++){
  const g=new T.Group();scene.add(g);g.position.set(x+Math.sin(i*4)*.1,y+.005,z+i*.038);g.rotation.set(0,i*2.23,Math.PI/2,'YXZ');
  cylinder(g,0,0,0,.004,.022,paper);cylinder(g,0,-.019,0,.004,.016,ochre);cylinder(g,0,.012,0,.004,.004,ash);
 }}
 can(15.6,.09,21.85);butts(15.85,.09,21.79);can(23.65,-2.005,18.86,true);butts(22.5,-2.005,18.91);
 const x=trailX(-208)-4.2,z=-208,y=groundHeight(x,z);cylinder(scene,x,y,z,.53,.06,ash);
 for(let i=0;i<12;i++){const px=x+.54*Math.cos(i*.524),pz=z+.54*Math.sin(i*.524);cylinder(scene,px,groundHeight(px,pz),pz,.14,.22,tin)}
 for(const d of [.91,1.23])can(x+d,groundHeight(x+d,z),z,d>1);
}