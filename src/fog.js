import * as T from 'three';
import {trailX,floorHeight} from './terrain.js';

// Analytic optical depth along the visible ray. The integral stops at the
// actual shaded surface, so trunks occlude mist in both camera pipelines.
export function valleyMist(world,high){
 const banks=[[-52,7,23,2],[-108,-6,21,3],[-189,4,30,3],[-264,0,34,4],
  [-312,1,19,4],[-366,3,22,4],[-412,0,36,10]].map(([z,offset,r,h])=>{
   const x=trailX(z);return new T.Vector4(x+offset,floorHeight(x,z)+h*.2,z,r);
  });
 const count=high?4:3,centres=banks.slice(0,count),air=new T.Vector4(),lamp=new T.Vector3(),aim=new T.Vector3();
 const seen=new Set();
 world.scene.traverse(obj=>{
  for(const mat of [obj.material].flat()){
   if(!mat?.fog||mat.isShaderMaterial||seen.has(mat))continue;
   seen.add(mat);
   const base=mat.onBeforeCompile,cache=mat.customProgramCacheKey();
   mat.customProgramCacheKey=()=>cache+'-valley'+count;
   mat.onBeforeCompile=function(s,r){
    base.call(this,s,r);
    Object.assign(s.uniforms,{mist:{value:centres},air:{value:air},torchPos:{value:lamp},torchDir:{value:aim}});
    s.vertexShader='varying vec3 mistPos;\n'+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
      mistPos=cameraPosition+mvPosition.xyz*mat3(viewMatrix);`);
    s.fragmentShader=`varying vec3 mistPos;uniform vec4 mist[${count}],air;uniform vec3 torchPos,torchDir;\n`+s.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
     if(mistPos.z < 0. || cameraPosition.z < 0.){
      vec3 delta=mistPos-cameraPosition;float tau=0.;
      for(int k=0;k<${count};k++){
       vec4 bank=mist[k];vec3 scale=vec3(bank.w,bank.z < -390.?10.:bank.w*.115,bank.w*.8);
       vec3 v=delta/scale,o=(cameraPosition-bank.xyz)/scale;
       float vv=max(.00001,dot(v,v)),mid=-dot(v,o)/vv;
       vec3 q=o+mid*v;float edge=max(0.,1.-dot(q,q));float span=sqrt(edge/vv);
       float chord=max(0.,min(1.,mid+span)-max(0.,mid-span));
       tau+=chord*edge*length(delta)*.042;
      }
      vec3 p=mix(cameraPosition,mistPos,.57);
      tau*=air.y*(.86+.16*sin(p.x*.47-air.x)*sin(p.z*.31+air.x*.37)+.1*cos(p.z*.65-p.y));
      float cone=smoothstep(.949,.997,dot(normalize(p-torchPos),torchDir))*air.z;
      vec3 scatter=fogColor*1.18+vec3(1.,.79,.47)*cone*.14;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,scatter,1.-exp(-tau));
     }`);
   };
  }
 });
 return (time,state,beam)=>{
  const eye=world.camera.position;
  banks.sort((a,b)=>Math.abs(a.z-eye.z)-Math.abs(b.z-eye.z));
  for(let i=0;i<count;i++)centres[i]=banks[i];
  beam.getWorldPosition(lamp);beam.target.getWorldPosition(aim).sub(lamp).normalize();
  air.set(time*.18,.51+.85*state.rain,beam.visible?beam.intensity/85:0,0);
 };
}