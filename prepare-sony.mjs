// Grid-cluster the two vertex-coloured scans. Material 1 is the rigid cable.
import fs from 'node:fs';
const src=fs.readFileSync(new URL('assets/camera_sony_portapak_video_rover_ii_av-3400.glb',import.meta.url));
const end=20+src.readUInt32LE(12),g=JSON.parse(src.subarray(20,end));
const out={asset:g.asset,scene:0,scenes:[{nodes:[0,1]}],nodes:[],meshes:[],bufferViews:[],accessors:[],buffers:[],materials:g.materials};
const data=[];let size=0;
function add(array,type,extra={}){
 const bufferView=data.length,byteLength=array.byteLength;
 out.bufferViews.push({buffer:0,byteLength,byteOffset:size});size+=byteLength;data.push(Buffer.from(array.buffer));
 out.accessors.push({bufferView,componentType:type==='SCALAR'?5125:5126,count:array.length/(type==='SCALAR'?1:3),type,...extra});return bufferView;
}
function read(i,Type,n){const a=g.accessors[i],v=g.bufferViews[a.bufferView];return new Type(src.buffer,src.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*n)}
for(const material of [0,2]){
 const grid=new Map(),verts=[],indices=[],pitch=material?3.5:2;
 for(const mesh of g.meshes){
  const p=mesh.primitives[0];if(p.material!==material)continue;
  const xyz=read(p.attributes.POSITION,Float32Array,3),rgb=read(p.attributes.COLOR_0,Float32Array,4),norm=read(p.attributes.NORMAL,Float32Array,3),idx=read(p.indices,Uint32Array,1);
  const ids=new Uint32Array(xyz.length/3);
  for(let j=0;j<ids.length;j++){
   const k=j*3,x=xyz[k],y=xyz[k+1],z=xyz[k+2],key=Math.round(x/pitch)+1024*Math.round(y/pitch)+1048576*Math.round(z/pitch);
   if(!grid.has(key)){grid.set(key,verts.length);verts.push(new Float64Array(10))}
   const v=verts[ids[j]=grid.get(key)];v[9]++;
   for(let d=0;d<3;d++){v[d]+=xyz[k+d];v[d+3]+=norm[k+d];v[d+6]+=rgb[j*4+d]}
  }
  for(let j=0;j<idx.length;j+=3){const a=ids[idx[j]],b=ids[idx[j+1]],c=ids[idx[j+2]];if(a!==b&&a!==c&&b!==c)indices.push(a,b,c)}
 }
 const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x),pos=[],nor=[],col=[];
 for(const v of verts){
  const n=Math.hypot(v[3],v[4],v[5])||1;
  for(let d=0;d<3;d++){const x=Math.fround(v[d]/v[9]);pos.push(x);min[d]=Math.min(min[d],x);max[d]=Math.max(max[d],x);nor.push(v[d+3]/n);col.push(v[d+6]/v[9])}
 }
 out.nodes.push({mesh:out.meshes.length,name:material?'Recorder':'CameraHead'});
 out.meshes.push({primitives:[{material,attributes:{POSITION:add(new Float32Array(pos),'VEC3',{min,max}),NORMAL:add(new Float32Array(nor),'VEC3'),COLOR_0:add(new Float32Array(col),'VEC3')},indices:add(new Uint32Array(indices),'SCALAR')}]});
 console.log(material,verts.length,indices.length/3,min,max);
}
out.buffers.push({byteLength:size});let json=JSON.stringify(out);json+=' '.repeat((4-Buffer.byteLength(json)%4)%4);
const len=Buffer.byteLength(json),header=new Uint32Array([0x46546c67,2,28+len+size,len,0x4e4f534a]);
fs.writeFileSync(new URL('assets/sony_runtime.glb',import.meta.url),Buffer.concat([Buffer.from(header.buffer),Buffer.from(json),Buffer.from(new Uint32Array([size,0x004e4942]).buffer),...data]));