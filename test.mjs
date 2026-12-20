import test from 'node:test';
import assert from 'node:assert/strict';
import {createRun, hour, assign, defaults, parseCheckpoint} from './src/simulation.js';
function savedRun(){
 const {items,phase,elapsed,stamina,recorded,exhausted}=createRun();
 return {layout:3,items,clock:{progress:0,wet:0,phase,elapsed,stamina,recorded,exhausted},p:[12,0,40],look:{pitch:0,yaw:0},open:true,done:false,stage:2};
}
test('autosaves validate drive time and accept older on-foot checkpoints',()=>{
 const data=savedRun();
 assert.equal(parseCheckpoint(JSON.stringify(data)).drive,null);
 for(const drive of [0,83.25,299.99])assert.equal(parseCheckpoint(JSON.stringify({...data,drive})).drive,drive);
 for(const drive of [-1,301,'82',true])assert.equal(parseCheckpoint(JSON.stringify({...data,drive})),null);
});
test('checkpoint preserves placed gear and partial reels without restarting recording',()=>{
 const data=savedRun(),get=id=>data.items.find(i=>i.id===id);
 Object.assign(get('camera'),{at:'world',transform:[1,0,2,.4],charge:.37,on:true});
 Object.assign(get('lamp'),{at:'world',transform:[3,0,4,.5],charge:.24,on:true});
 Object.assign(get('film1'),{at:'loaded',used:118.25});data.clock.recorded=true;
 const restored=parseCheckpoint(JSON.stringify(data));
 assert.equal(restored.stage,2);assert.equal(restored.open,true);
 const byId=Object.fromEntries(restored.items.map(i=>[i.id,i]));
 assert.equal(byId.camera.on,false);assert.equal(byId.camera.charge,.37);assert.deepEqual(byId.camera.transform,get('camera').transform);
 assert.equal(byId.lamp.on,true);assert.equal(byId.lamp.charge,.24);assert.equal(byId.film1.used,118.25);assert.equal(byId.film1.at,'loaded');
});
test('corrupt or incomplete checkpoints cannot be continued',()=>{
 for(const text of [null,'{','{}','[]'])assert.equal(parseCheckpoint(text),null);
 for(const change of [d=>delete d.clock.stamina,d=>d.clock.progress=-2,d=>d.open='true',d=>d.stage=4,d=>d.p[0]=999,
  d=>d.items.pop(),d=>d.items[0].at='loaded',d=>d.items[1].charge=-1,d=>d.items[8].used=1801,
  d=>d.items[8].at=d.items[9].at='loaded',d=>d.items[2].at='world',d=>d.items[1].id='lamp']){
  const data=savedRun();change(data);assert.equal(parseCheckpoint(JSON.stringify(data)),null,String(change));
 }
});
test('storage cannot overwrite simulation methods or equipment definitions',()=>{
 const data=savedRun();data.clock.tick=null;data.items[0].label='other';data.look.extra=1;
 const restored=parseCheckpoint(JSON.stringify(data));
 assert.ok(!('tick' in restored.clock));assert.ok(!('extra' in restored.look));assert.equal(restored.items[0].label,'Canvas pack');
});
import {floorHeight,groundHeight,trailX,riverZ,waterLevel,blocked,driveX} from './src/terrain.js';
test('motel clearing, drive grades and parking alignment',()=>{
 for(let z=8;z<=55;z++)for(let x=-23;x<=35;x++)assert.equal(groundHeight(x,z),0);
 assert.equal(driveX(37),7);
 for(let z=37;z<460;z++)assert.ok(Math.abs(groundHeight(driveX(z+1),z+1)-groundHeight(driveX(z),z))<.16);
});
test('switchback grades follow distance along the trail up to a level summit',()=>{
 let length=0;
 for(let z=-300;z> -419;z--){
  const x=trailX(z),next=trailX(z-1),d=Math.hypot(1,x-next),rise=groundHeight(next,z-1)-groundHeight(x,z);
  assert.ok(rise>=0&&rise<.25*d,`grade at ${z}`);length+=d;
 }
 assert.ok(length>210);assert.equal(groundHeight(0,-430),54);
});
test('trail walks across bridge to summit; riverbed below water',()=>{
 let last=0;for(let z=37;z>=-430;z-=.12){const x=trailX(z),h=floorHeight(x,z);assert.ok(!blocked(x,z,.31)&&Math.abs(h-last)<.46,`trail at ${z}`);last=h}
 assert.ok(last>40);for(let x=-490;x<490;x+=5){assert.ok(groundHeight(x,riverZ(x))<waterLevel(x));if(Math.abs(x)>3)assert.ok(blocked(x,riverZ(x),.31))}
});
test('finder standby, transport, power loss and stowing',()=>{
 const s=createRun(),cam=s.byId.camera;for(const id of ['camera','film1','lamp'])s.take(id);
 s.equip('camera');s.load();s.tick(144,false,false,true);assert.equal(cam.charge,.99);assert.equal(s.loaded.used,0);
 cam.charge=1/3600;s.toggle('camera');s.tick(3,false,false,true);assert.equal(s.loaded.used,1);assert.equal(cam.charge,0);assert.ok(!cam.on);
 cam.charge=1;s.toggle('camera');s.equip('lamp');assert.ok(!cam.on);
});
test('clock boundaries',()=>{assert.deepEqual([0,300,525].map(hour),[6,18,6]);assert.ok(Math.abs(hour(createRun().phase)-18.5)<1e-8)});
test('unique reels, no phantom film time, placed recording',()=>{
 const s=createRun();assert.equal(s.items.filter(i=>i.type==='film_reel').length,8);
 assert.ok(!s.equip('camera'));s.take('camera');assert.ok(!s.take('camera'));s.equip('camera');assert.ok(!s.toggle('camera'));
 s.take('film1');s.take('film2');s.load();s.tick(50);assert.equal(s.loaded.used,0);s.toggle('camera');s.place('camera');s.tick(1801);assert.equal(s.loaded.used,1800);assert.equal(s.byId.camera.on,false);s.take('camera');s.equip('camera');s.load();assert.equal(s.loaded.id,'film2');assert.equal(s.byId.film1.used,1800);
});
test('stamina and batteries',()=>{const s=createRun();s.take('lamp');s.equip('lamp');s.toggle('lamp');s.tick(20,true,true);assert.ok(s.exhausted);s.tick(1500);assert.ok(!s.exhausted&&!s.byId.lamp.on&&!s.toggle('lamp'))});
test('binding conflicts swap',()=>{const k={...defaults};assign(k,'forward','KeyS');assert.equal(k.back,'KeyW');assign(k,'back','Escape');assert.equal(k.back,'KeyW')});
test('one hand, stowing the lamp and persistent radio charge',()=>{
 const s=createRun();
 for(const id of ['lamp','cb'])assert.ok(s.take(id));
 s.equip('lamp');s.toggle('lamp');s.equip('cb');
 assert.equal(s.byId.lamp.on,false);assert.equal(s.items.filter(i=>i.at==='hand').length,1);
 s.toggle('cb');s.place('cb');s.tick(450);const charge=s.byId.cb.charge;
 assert.equal(charge,.7);assert.ok(!s.place('cb'));s.take('cb');s.equip('cb');
 assert.equal(s.byId.cb.charge,charge);assert.ok(s.byId.cb.on);
});
test('swapping a partially exposed reel does not erase or duplicate it',()=>{
 const s=createRun();for(const id of ['camera','film1','film2'])s.take(id);
 s.equip('camera');s.load('film1');s.toggle('camera');s.tick(123);
 assert.ok(s.load('film2'));assert.equal(s.byId.camera.on,false);s.tick(5);
 assert.equal(s.loaded.used,0);assert.ok(s.load('film1'));assert.equal(s.loaded.used,123);
 assert.equal(s.items.filter(i=>i.at==='loaded').length,1);
});

import {metres} from './src/terrain.js';
import {storm,conditions,roof} from './src/storm.js';
test('route is 600 m in 3D and monotone',()=>{
 let total=0;for(let i=1;i<=9240;i++){
  const z=32-i/20,x=trailX(z),a=trailX(z+.05);
  total+=Math.hypot(.05,x-a,floorHeight(x,z)-floorHeight(a,z+.05));
  assert.ok(metres(z)>metres(z+.05));
 }
 assert.ok(Math.abs(total-600)<.5&&Math.abs(total-metres(-430))<.25);
});
test('legacy saves: store radios once, keep collected R-354',()=>{
 for(const layout of [1,2])for(const at of ['trunk','bag']){
  const data=savedRun();data.layout=layout;data.items.pop();data.items[4].at=at;
  const {items}=parseCheckpoint(JSON.stringify(data));assert.equal(items.length,17);
  assert.equal(items[4].at,at==='bag'?'bag':'store');assert.equal(items.at(-1).at,'store');
 }
});
test('weather persists on backtracking and save, reduced flashes and shelter',()=>{
 const run=createRun(),advance=storm();assert.equal(conditions(0,0).rain,0);
 assert.equal(conditions(152,0).rain,0);assert.equal(conditions(600,0).rain,1);
 let state=advance(run,-425,20,true);assert.equal(state.flash,0);assert.ok(run.wet>.5);
 state=advance(run,32,1,false);assert.equal(state.rain,1);
 const save=savedRun();Object.assign(save.clock,{progress:run.progress,wet:run.wet});
 assert.deepEqual(parseCheckpoint(JSON.stringify(save)).clock,save.clock);
 assert.ok(roof(-14,12)>3&&roof(18,14)>3&&roof(0,-264)<0);
});
