import {metres} from './terrain.js';
function smooth(a,b,x){const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
export function conditions(progress,time){
 const d=Math.min(600,progress+Math.min(36,time*.055));
 const rain=.32*smooth(225,330,d)+.68*smooth(310,550,d);
 return {day:1-smooth(0,180,d),cloud:.12+.88*smooth(0,370,d),rain,
  wind:(.06+.94*smooth(90,530,d))*(.79+.15*Math.sin(time*.71)+.06*Math.sin(time*1.83)),
  thunder:smooth(220,540,d),flash:0,wet:0,rumble:null};
}
export function storm(){
 let next=0,strike=-100,distance=0,azimuth=0,due=Infinity;
 return (run,z,dt,reduced)=>{
  run.progress=Math.max(run.progress,metres(z));
  const t=run.elapsed,s=conditions(run.progress,t);
  run.wet+=(s.rain-run.wet)*(1-Math.exp(-dt/14));s.wet=run.wet;
  if(s.thunder>0&&t>=next){
   strike=t;distance=160+1700*(1-s.thunder)+260*Math.random();azimuth=Math.random()*Math.PI*2;
   due=t+distance/343;next=t+9+18*(1-s.thunder)+9*Math.random();
  }
  s.azimuth=azimuth;
  if(t>=due){s.rumble={distance,azimuth};due=Infinity}
  if(!reduced)s.flash=smooth(260,390,run.progress)*Math.exp(-(t-strike)*6);
  return s;
 };
}
export function roof(x,z){
 if(x>10&&x<26&&z>8&&z<23)return 5;
 if(x>23.7&&x<34.6&&z>14&&z<48)return 3.5;
 if(x>-22.5&&x< -5.5&&z>7&&z<22.5)return 4;
 if(x>11&&x<23&&z> -159&&z< -147)return 9;
 return -Infinity;
}