import {valleyMist} from './fog.js';
import {roof,conditions} from './storm.js';
﻿import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {groundHeight,trailX} from './world.js';
import {shore} from './terrain.js';
const {sin,cos,PI}=Math;
export function atmosphere(renderer,world,camera,high=false){
 const {scene,terrain}=world;
 const key=new T.DirectionalLight(0xfff2d7), fill=new T.HemisphereLight(0xb6cdea,0x555044);
 scene.add(key,key.target,fill);key.castShadow=true;key.shadow.mapSize.setScalar(high?2048:1024);
 Object.assign(key.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:210});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.035;
 const saturation={value:0};
 const uniforms={flash:{value:0},sun:{value:new T.Vector3()},day:{value:0},time:{value:0},cloud:{value:0}};
 const sky=new T.Mesh(new T.SphereGeometry(1600,48,24),new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;uniform vec3 sun;uniform float day,time,cloud,flash;
 float hash(vec2 p){return fract(sin(dot(p,vec2(17.71,89.5)))*4321.38);}
 float noise(vec2 p){vec2 a=floor(p),u=smoothstep(0.,1.,fract(p));return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+1.),u.x),u.y);}
 void main(){vec3 d=normalize(dir);float h=max(0.,d.y),a=dot(d,sun);
 vec2 p=d.xz/(h+.16)*3.+time*.008;float c=smoothstep(.46,.85,noise(p)*.65+.25*noise(p*3.)+.1*noise(p*9.)+cloud*.35);
 vec3 col=mix(vec3(.004,.007,.016),mix(vec3(.96,1.07,1.15),vec3(.14,.33,.61),sqrt(h)),day);
 col+=vec3(1.,.31,.08)*exp(-abs(sun.y)*7.-h*6.)*(.6+.4*a);
 col+=vec3(1.,.78,.51)*(12.*smoothstep(.99986,.99997,a)+.55*pow(max(a,0.),64.));
 col+=vec3(.52,.67,.91)*(1.-day)*(2.*smoothstep(.9997,.99993,-a)+.045*pow(max(0.,-a),45.)+.3*step(.998,hash(floor(d.xz/(h+.35)*380.))));
  float dusk=exp(-abs(sun.y)*7.)*day;
  float wisps=noise(p*5.-time*.013)*.28+noise(p*13.)*.1;
  float mass=smoothstep(.32,.85,c*.65+wisps);
  col+=vec3(1.,.39,.12)*dusk*exp(-h*3.)+vec3(.24,.19,.12)*day*exp(-h*6.);
  col+=vec3(.42,.51,.83)*pow(max(0.,-a),190.)*(1.-day);
  vec3 vapor=mix(vec3(.013,.021,.046),mix(vec3(.93,.92,.88),vec3(.24,.29,.37),mass),day);
  vapor+=dusk*vec3(1.5,.43,.14)*(1.-mass)*(.65+.35*a);
  gl_FragColor=vec4(mix(col,vapor,c*.96)+flash*vec3(.46,.57,.88)*(.4+mass),1.);}` }));scene.add(sky);
 const {cliffs,pebbles,litter,soil,road}=world.materials;
 const positions=terrain.geometry.attributes.position,blend=new Float32Array(positions.count);
 for(let i=0;i<blend.length;i++)blend[i]=shore(positions.getX(i),positions.getZ(i));
 terrain.geometry.setAttribute('bank',new T.BufferAttribute(blend,1));
 const path=new Float32Array(positions.count*2);
 for(let i=0;i<positions.count;i++){
  const z=positions.getZ(i);path[i*2]=positions.getX(i)-trailX(z);
  path[i*2+1]=Math.hypot(1,trailX(z+.5)-trailX(z-.5));
 }
 terrain.geometry.setAttribute('track',new T.BufferAttribute(path,2));
 terrain.material.onBeforeCompile=s=>{
  if(!cliffs.map||!pebbles.map)return;
  Object.assign(s.uniforms,{litter:{value:litter},soil:{value:soil},cliff:{value:cliffs.map},stones:{value:pebbles.map},wet:{value:pebbles.roughnessMap},rockN:{value:cliffs.normalMap}});
  s.uniforms.saturation=saturation;
  s.uniforms.footpath={value:world.materials.trail.map||soil};
  s.vertexShader='attribute vec2 track;varying vec2 trail;attribute float bank;varying vec4 ground;varying float slope;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrail=track;ground=vec4(position,bank);slope=normal.y;');
  s.fragmentShader='uniform float saturation;varying vec2 trail;varying vec4 ground;varying float slope;uniform sampler2D footpath,litter,soil,cliff,stones,wet,rockN;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec2 gravelUV=ground.xz*.5,rockUV=(ground.xz+ground.y*vec2(.35,.72))*.16;
   float patchy=sin(ground.x*.33+ground.z*.14)+cos(ground.z*.4)+sin(ground.x*.84-ground.z*.37)*.45;
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(litter,ground.xz*.29).rgb,.78*smoothstep(-1.,1.,patchy));
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(soil,ground.xz*.18).rgb,.65*smoothstep(.25,1.8,-patchy));
   float bankMix=1.-smoothstep(1.,5.,ground.w+sin(ground.x*.7));
   float stone=(1.-smoothstep(.72,.94,slope))*(1.-bankMix);
   diffuseColor.rgb=mix(mix(diffuseColor.rgb*vec3(1.35,1.08,.87),texture2D(cliff,rockUV).rgb,stone),texture2D(stones,gravelUV).rgb,bankMix);
   float width=abs(trail.x)/trail.y+.14*patchy+.08*sin(ground.z*3.);
   float wear=(1.-smoothstep(.48,.99,width))*smoothstep(-426.,-417.,ground.z)*(1.-smoothstep(20.,21.,ground.z))*smoothstep(8.,10.,abs(ground.z+264.));
   diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(footpath,ground.xz*.39).rgb*vec3(.83,.61,.41),wear*.93);
   diffuseColor.rgb*=1.-saturation*.33;`);
  {
   s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,texture2D(wet,gravelUV).g*.7,bankMix);
    roughnessFactor=mix(roughnessFactor,.26+.06*patchy,saturation*smoothstep(.68,.98,slope));`);
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    #ifdef USE_NORMALMAP_TANGENTSPACE
     vec3 rockDetail=texture2D(rockN,rockUV).xyz*2.-1.;
     normal=normalize(mix(normal,normalize(tbn*rockDetail),stone));
    #endif`);
  }
 };
 let seed=712;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const dummy=new T.Object3D();
 const pos=new Float32Array((high?2700:1500)*6);for(let i=0;i<pos.length;i+=6){pos[i]=rnd()*29-14.5;pos[i+1]=rnd()*20-6;pos[i+2]=rnd()*29-14.5;}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));const rain=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xcbd9f3,transparent:true,opacity:.27,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
 const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
 const bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.26,.38,1.08);composer.addPass(bloom);
 composer.addPass(new OutputPass());
 for(let j=0;j<3;j++){
  const geo=new T.CylinderGeometry(735+j*155,740+j*155,1,360,1,true),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
   const a=Math.atan2(p.getX(i),p.getZ(i))+j*7;
   p.setY(i,p.getY(i)<0?-90:122+70*j+45*sin(6*a)+26*sin(17*a)+16*cos(42*a)+9*sin(93*a));
  }
  geo.computeVertexNormals();scene.add(new T.Mesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,color:[0x334457,0x625474,0x7e7a98][j],flatShading:true})));
 }
 const drift=new T.InstancedMesh(new T.PlaneGeometry(.105,.065),new T.MeshStandardMaterial({side:T.DoubleSide,color:0xca6226}),150);drift.frustumCulled=false;scene.add(drift);
 let last=-1,mist;
 const amber=new T.Color(0xff924c),direction=new T.Vector3();
 return {prepare(){mist=valleyMist(world,high)},resize(){composer.setSize(innerWidth,innerHeight)},draw(dt,time,hour,drive,inside,finder,settings,capture,state=conditions(0,0)){
  world.firetower.pulse?.(time);
  const {cloud,day,wind,wet,rain:amount,flash}=state;
  const sun=uniforms.sun.value.set(-.85,day*.39-.25,-.52).normalize();
  uniforms.day.value=day;uniforms.time.value=time;uniforms.cloud.value=cloud;uniforms.flash.value=flash;
  sky.position.copy(camera.position);key.target.position.copy(camera.position);
  if(flash>.005)direction.set(sin(state.azimuth),1,cos(state.azimuth)).normalize();
  else direction.copy(sun).multiplyScalar(sun.y>0?1:-1);
  key.position.copy(camera.position).addScaledVector(direction,90);
  key.color.set(day>.45?0xffedd4:0xa3c3ec);
  key.intensity=(.075+day*2.4)*(1-cloud*.78)*Math.min(1,Math.abs(sun.y)*10)+flash*4;
  fill.intensity=(.125+day*1.22)*(1-cloud*.49)+flash*1.1;
  const sunset=day*Math.exp(-Math.abs(sun.y)*5);
  key.color.lerp(amber,sunset);
  scene.fog.color.setRGB(.009+day*.37+sunset*.37+flash*.35,.016+day*.32+flash*.45,.032+day*.29+flash*.63);
  scene.fog.density=.0024+(1-day)*.004+amount*.018;
  renderer.toneMappingExposure=T.MathUtils.damp(renderer.toneMappingExposure,settings.exposure*(.77+.19*day),1.1,dt);
  road.roughness=.98-.69*wet;saturation.value=wet;
  world.materials.breeze.value.set(time,wind);mist?.(time,state,world.beam);
  rain.position.copy(camera.position);rain.visible=amount>0;
  const drops=Math.floor(amount*pos.length/6);geo.setDrawRange(0,drops*2);
  rain.material.opacity=.04+.1*day+.1*flash+.05*amount;
  for(let i=0;i<drops*6;i+=6){
   pos[i+1]-=dt*(10+amount*6);if(pos[i+1]<-5)pos[i+1]+=19;
   pos[i]=(pos[i]+14.5+dt*wind*4)%29-14.5;
   const x=pos[i]+rain.position.x,z=pos[i+2]+rain.position.z;
   const sheltered=pos[i+1]+rain.position.y<roof(x,z)+.45||(Math.abs(x-7)<1.2&&Math.abs(z-37)<2.5);
   pos[i+3]=pos[i]+(sheltered?0:.105*wind);pos[i+4]=pos[i+1]-(sheltered?0:.25+amount*.13);pos[i+5]=pos[i+2];
  }
  drift.visible=!inside;
  for(let i=0;i<drift.count;i++){
   const x=camera.position.x+((i*17.31+time*(.4+2*wind))%28)-14,z=camera.position.z+((i*13.231)%28)-14;
   dummy.position.set(x,groundHeight(x,z)+10-((time*.85+i*.437)%10),z+sin(i+time)*.35);
   dummy.rotation.set(time+i,time*1.7-i,sin(time+i));dummy.scale.setScalar(1);dummy.updateMatrix();drift.setMatrixAt(i,dummy.matrix);
  }drift.instanceMatrix.needsUpdate=true;
  geo.attributes.position.needsUpdate=true;bloom.enabled=settings.bloom;
  const frame=Math.floor(time*24);if(finder&&last===frame)return;last=finder?frame:-1;capture?.();if(!finder)composer.render();
 }};
}
