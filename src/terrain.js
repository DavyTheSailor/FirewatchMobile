const {sin,cos,abs,hypot,max,min}=Math;
function ramp(a,b,x){const k=max(0,min(1,(x-a)/(b-a)));return k*k*(3-2*k)}
export const riverZ=x=>-264+9*sin(x*.026)+3*sin(x*.061);
export const halfRiver=x=>5.1+1.4*sin(x*.034)**2;
export const waterLevel=x=>-2.4-.009*x;
export const shore=(x,z)=>abs(z-riverZ(x))-halfRiver(x);
export const bridge=(x,z)=>abs(x)<1.96&&abs(z+264)<10;
export const roadX=z=>ramp(58,120,z)*(17*sin((z-95)*.028)+6*sin(z*.055));
export const driveX=z=>roadX(z)+1.65+5.35*(1-ramp(38,65,z));
export function trailX(z){
 if(z>=0)return 0;
 const t=-z;
 if(t<264)return ramp(0,34,t)*ramp(10,44,264-t)*(11*sin(t*.029)+3*sin(t*.088));
 return ramp(274,308,t)*(1-ramp(395,421,t))*26.525*sin((t-287)*.095);
}
export function clearance(x,z){
 const path=z>52?roadX:trailX;
 return abs(x-path(z))/hypot(1,path(z+.5)-path(z-.5));
}
// Tabulate distance along the switchbacks so hairpins do not take the steepest grades.
const climb=[0];
for(let t=276;t<=416;t++)climb.push(climb.at(-1)+hypot(1,trailX(-t)-trailX(1-t)));
function elevation(t){
 const i=max(0,min(141,t-275)),k=Math.floor(i);
 return 54*(climb[k]+(i-k)*((climb[k+1]??climb[k])-climb[k]))/climb.at(-1);
}
export function groundHeight(x,z){
 const d=shore(x,z),valley=ramp(2,35,d);
 const hills=sin(x*.026+z*.012)*4+cos(z*.031)*3+1.4*sin((x-z*.16)*.048)+cos(x*.066+z*.03)*.7;
 const ridge=ramp(30,475,abs(x))*(78+30*cos(z*.029)+20*sin(x*.044+z*.018)+11*abs(sin(x*.095+z*.027)));
 const summit=elevation(-z)*(1-.67*ramp(48,195,abs(x)));
 const yard=ramp(0,27,max(abs(x-4)-35,abs(z-30)-32));
 const detail=.45*sin(.23*x+.07*z)*cos(.16*z)+.16*cos(.49*x)*sin(.45*z);
 const relief=(hills+detail)*ramp(15,38,hypot(x,z+430))*ramp(12,28,hypot(x-17,z+153));
 const bank=waterLevel(x)+.35+.1*d-1.6*ramp(0,3,-d);
 const road=ramp(64,150,z)*(4+2.7*sin(z*.018)+.014*z);
 const edge=abs(x-roadX(z));
 const wall=ramp(35,74,abs(x)+8*sin(z*.057))*(29+9*sin(x*.14+z*.071)+8*cos(z*.12));
 const spurs=ramp(5,15,clearance(x,z))*ramp(75,120,-z)*(1-ramp(397,420,-z));
 const natural=(relief+ridge+wall+spurs*(7*sin(z*.13+x*.09)+4*cos(x*.16)))*yard+summit;
 const grade=z>55?road-.32*ramp(4.8,6.4,edge):summit+(3.2*sin(z*.034)+1.3*cos(z*.081))*yard*(1-ramp(221,255,-z));
 const blend=z>55?ramp(6.4,22,edge):ramp(2,15,clearance(x,z));
 return bank*(1-valley)+(grade+(natural-grade)*blend)*valley;
}
export function floorHeight(x,z){return bridge(x,z)?-1.63:groundHeight(x,z)}
export function blocked(x,z,r){
 if(abs(z+264)<8&&abs(x)<2.35)return abs(x)+r>1.98;
 return shore(x,z)<r+.15&&!bridge(x,z);
}
// Distance along the centreline, including the level bridge deck, sampled every 10 cm.
const route=new Float64Array(4621);
for(let i=1;i<route.length;i++){
 const z=32-i/10,x=trailX(z),a=trailX(z+.1);
 route[i]=route[i-1]+hypot(.1,x-a,floorHeight(x,z)-floorHeight(a,z+.1));
}
export function metres(z){
 const t=min(4620,max(0,(32-z)*10)),i=Math.floor(t);
 return route[i]+(t-i)*((route[i+1]??route[i])-route[i]);
}
export function gradient(x,z){
 if(z>0||bridge(x,z)||clearance(x,z)<1.55)return 0;
 return hypot(groundHeight(x+.5,z)-groundHeight(x-.5,z),groundHeight(x,z+.5)-groundHeight(x,z-.5));
}
