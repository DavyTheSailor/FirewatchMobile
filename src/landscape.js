import * as T from 'three';
import {groundHeight as height,clearance,roadX,trailX,shore} from './terrain.js';
const {abs,sin,cos}=Math;
export async function landscape(scene,m,colliders,rnd,loader,high){
 async function texture(name,color=true){
  const t=await loader.loadAsync(new URL('../assets/'+name,import.meta.url).href);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(color)t.colorSpace=T.SRGBColorSpace;return t;
 }
 const [map,roughnessMap,normalMap,litter,soil,shoulder,...trees]=await Promise.all([
  texture('ridge/asphalt0.jpg'),texture('ridge/asphalt1.jpg',false),texture('ridge/asphalt2.jpg',false),texture('ridge/ground0.jpg'),
  texture('polyhaven/leaves_forest_ground/textures/leaves_forest_ground_diff_2k.jpg'),texture('ridge/forest_ground_04.jpg'),
  ...['tree_small_02','fir_tree_01'].flatMap(id=>[0,1].map(i=>texture(`ridge/${id}-${i}.png`)))]);
 const road=new T.MeshStandardMaterial({map,normalMap,roughnessMap,color:0x999895,normalScale:new T.Vector2(.45,.45)});
 Object.assign(m,{litter,soil,road});
 const gravel=new T.MeshStandardMaterial({map:shoulder,color:0x9f927b});
 const paint=color=>new T.MeshStandardMaterial({map,color,transparent:true,opacity:.77,depthWrite:false});
 const yellow=paint(0xffc03c),white=paint(0xfff6d5);
 function ribbon(path,start,end,left,right,mat,lift,tile,wobble=0){
  const points=[],uv=[],indices=[];let length=0,last;
  for(let z=start,i=0;z>=end;z-=.5,i++){
   const x=path(z),dx=path(z+.5)-path(z-.5),scale=Math.hypot(dx,1);
   if(i)length+=Math.hypot(x-last,.5);last=x;
   for(const offset of [left,right]){
    const d=offset*(1+wobble*(sin(z*.51)+cos(z*1.1)))/scale;
    const px=x+d,pz=z-d*dx;
    points.push(px,height(px,pz)+lift,pz);uv.push(offset/tile,length/tile);
   }
   const n=i*2;if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh);
 }
 ribbon(roadX,510,55,-3.85,3.85,road,.049,5);
 for(const side of [-1,1]){
  ribbon(roadX,510,55,side*4.28-.58,side*4.28+.58,gravel,.035,3,.018);
  for(const [d,mat] of [[.12,yellow],[3.42,white]])ribbon(roadX,510,59,side*d-.063,side*d+.063,mat,.063,3);
 }
 function flat(x,z,width,depth,mat,y){
  const g=new T.PlaneGeometry(width,depth),attr=g.attributes.uv;
  for(let i=0;i<4;i++)attr.setXY(i,attr.getX(i)*width/5,attr.getY(i)*depth/5);
  const obj=new T.Mesh(g,mat);obj.rotation.x=-Math.PI/2;obj.position.set(x,y,z);obj.receiveShadow=true;scene.add(obj);
 }
 flat(3,37.5,43,35,road,.025);flat(3,37.5,44,36,gravel,.012);
 for(let i=-7;i<=5;i++)if(i!==-2){
  const x=7+i*3.1;flat(x-1.55,37,.105,5.8,white,.035);
  if(i!==5&&i!==-3){const stop=new T.Mesh(new T.BoxGeometry(1.7,.16,.23),m.concrete);stop.position.set(x,.1,34.24);scene.add(stop)}
 }
 const rail=new T.MeshStandardMaterial({color:0x8b887b,metalness:.32});
 for(const [start,side] of [[106,1],[225,-1],[342,1]])for(let z=start;z<start+70;z+=3){
  const point=z=>new T.Vector3(roadX(z)+side*4.42,height(roadX(z),z)+.73,z),a=point(z),b=point(z+3);
  const post=new T.Mesh(new T.BoxGeometry(.16,1,.16),m.log);post.position.copy(a);post.position.y-=.44;scene.add(post);colliders.push({x:a.x,z,radius:.14});
  const beam=new T.Mesh(new T.BoxGeometry(.1,.25,a.distanceTo(b)+.06),rail);beam.position.lerpVectors(a,b,.5);beam.lookAt(b);scene.add(beam);
 }
 const groups=new Map(),dummy=new T.Object3D();
 for(let i=0;i<20800;i++){
  const z=rnd()*1000-500,side=rnd()<.5?-1:1;
  const x=i<6100?(z>55?roadX:trailX)(z)+side*(2+rnd()*71):rnd()*1000-500;
  if((x>-32&&x<42&&z>-6&&z<65)||clearance(x,z)<(z>55?6.7:2.1)||shore(x,z)<2||
   (z< -402&&abs(x)<14)||(abs(x-17)<10&&abs(z+153)<12))continue;
  const fir=rnd()<(z< -270?.74:.23),h=(fir?12:7)+rnd()*9,y=height(x,z);
  const tint=fir?0xb6c0a7:[0xffab53,0xff732d,0xeb5329,0xffcf65,0xc89a52][i%5];
  const cell=Math.floor(z/128)*32+Math.floor(x/128);
   if(!groups.has(cell))groups.set(cell,[[],[]]);
   groups.get(cell)[+fir].push({x,y,z,h,tint,angle:rnd()*Math.PI});colliders.push({x,z,radius:h*.016});
 }
 const trunkMat=new T.MeshStandardMaterial({map:m.bark,color:0xa59380});
 const breeze=m.breeze={value:new T.Vector2()};
 function sway(mat){
  mat.onBeforeCompile=s=>{
   s.uniforms.breeze=breeze;
   s.vertexShader='uniform vec2 breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float gust=breeze.x*1.7+instanceMatrix[3].x*.18+instanceMatrix[3].z*.12;
    transformed.x+=breeze.y*.043*uv.y*uv.y*(sin(gust)+.3*sin(gust*2.3));`);
  };
 }
 const crowns=trees.map(map=>{const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.34,roughness:1});sway(mat);return mat});
 const trunkGeo=new T.CylinderGeometry(.005,.017,.65,7),canopy=new T.PlaneGeometry(1,1,1,3);
 for(const pair of groups.values())pair.forEach((list,k)=>{
  if(!list.length)return;
  const trunks=new T.InstancedMesh(trunkGeo,trunkMat,list.length);
  scene.add(trunks);trunks.receiveShadow=true;trunks.castShadow=true;
  for(let j=0;j<2;j++){
   const mat=crowns[k*2+j];
   const crown=new T.InstancedMesh(canopy,mat,list.length);
   list.forEach(({x,y,z,h,angle,tint},i)=>{
    dummy.position.set(x,y+h*.48,z);dummy.rotation.set(0,angle+j*Math.PI/2,0);dummy.scale.set(h,h,1);dummy.updateMatrix();
    crown.setMatrixAt(i,dummy.matrix);crown.setColorAt(i,new T.Color(tint));
    if(!j){dummy.position.y=y+h*.29;dummy.scale.setScalar(h);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix)}
   });scene.add(crown);crown.receiveShadow=true;crown.castShadow=true;
  }
 });

 // Clumps of tapered, arching blades. Reuse one small mesh per patch.
 const vertices=[],uv=[];
 for(let n=0;n<12;n++){
  const a=n*2.4,x=cos(a),z=sin(a),h=.32+rnd()*.5;
  vertices.push(0,0,0,x*.2-z*.058,h*.8,z*.2+x*.058,x*.2+z*.058,h*.8,z*.2-x*.058,
   x*.2-z*.058,h*.8,z*.2+x*.058,x*.5,h,z*.5,x*.2+z*.058,h*.8,z*.2-x*.058);
  uv.push(.5,0,0,.65,1,.65,0,.65,.5,1,1,.65);
 }
 const greens=new T.MeshStandardMaterial({color:0x83804c,side:T.DoubleSide});sway(greens);
 const fern=new T.BufferGeometry();fern.setAttribute('position',new T.Float32BufferAttribute(vertices,3));fern.setAttribute('uv',new T.Float32BufferAttribute(uv,2));fern.computeVertexNormals();
 const stone=new T.MeshStandardMaterial({map:m.cliffs.map,normalMap:m.cliffs.normalMap,color:0x918c77});
 const rocks=new T.DodecahedronGeometry(1),log=new T.CylinderGeometry(.14,.2,1,7);
 const chunks=[];
 for(let z0=-416;z0<0;z0+=32){
  const group=new T.Group();scene.add(group);chunks.push({group,z:z0+16});
  for(const [geometry,material,n] of [[fern,greens,930],[rocks,stone,235],[log,trunkMat,18]]){
   const mesh=new T.InstancedMesh(geometry,material,n);mesh.count=0;mesh.receiveShadow=true;mesh.castShadow=geometry!==fern;
   for(let i=0;i<n;i++){
    const z=z0+32*rnd(),x=trailX(z)+(rnd()<.5?1:-1)*(1+38*rnd()**2),d=clearance(x,z);
    if(z> -6||shore(x,z)<1||d<1.05||(abs(x-17)<8&&abs(z+153)<9))continue;
    const scale=.18+rnd()**3*1.35;
    dummy.position.set(x,height(x,z)-.045,z);dummy.rotation.set(0,rnd()*6.28,0);dummy.scale.setScalar(scale);
    if(geometry===log){if(d<4)continue;dummy.rotation.z=Math.PI*.5;dummy.scale.set(1,2.6,1);dummy.position.y+=.13}
    if(geometry===rocks){const r=Math.min(d-.85,scale*(d<3?.22:1.15));dummy.scale.set(r,.65*r,r*.83);if(r>.54)colliders.push({x,z,radius:r*.75})}
    dummy.updateMatrix();mesh.setMatrixAt(mesh.count++,dummy.matrix);
   }
   group.add(mesh);
  }
 }
 m.detail=z=>{for(const c of chunks)c.group.visible=abs(c.z-z)<(high?170:105)};
}
