// Offline orthographic cutouts from Poly Haven glTF geometry. No runtime source binaries.
import fs from 'node:fs';
import {deflateSync} from 'node:zlib';
import {crc32} from 'node:zlib';
import {join} from 'node:path';
const size=1024;
function int(i){const b=Buffer.alloc(4);b.writeUInt32BE(i);return b}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([int(data.length),body,int(crc32(body))])}
for(const id of ['tree_small_02','fir_tree_01']){
 const {j}=JSON.parse(fs.readFileSync(join(process.argv[2],id+'.json')));
 const b=fs.readFileSync(join(process.argv[2],id+'.bin'));
 if(b.length!==j.buffers[0].byteLength)throw Error('Incomplete '+id);
 const fir=id.startsWith('fir'),scale=990/(fir?14.5:4.6);
 function array(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],Type=({5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType];
  if(v.byteStride)throw Error('Unexpected stride');return new Type(b.buffer,b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))}
 for(let side=0;side<2;side++){
  const pixels=Buffer.alloc((size*4+1)*size),depth=new Float32Array(size*size).fill(-Infinity);
  for(const p of j.meshes.at(-1).primitives){
   const leaf=/twig|leaves/.test(j.materials[p.material].name),pos=array(p.attributes.POSITION),indices=array(p.indices);
   const v=new Float32Array(pos.length),angle=side?1.1:-.42;
   for(let i=0;i<v.length;i+=3){const x=pos[i],z=pos[i+2];v[i]=512+scale*(Math.cos(angle)*x-Math.sin(angle)*z)*(fir?1:.86);v[i+1]=1018-scale*pos[i+1];v[i+2]=scale*(Math.sin(angle)*x+Math.cos(angle)*z)}
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,c=indices[i+1]*3,d=indices[i+2]*3,x=v[a],y=v[a+1],u=v[c]-x,w=v[c+1]-y,r=v[d]-x,h=v[d+1]-y,det=u*h-w*r;
    if(!det)continue;
    const light=(.48+.33*(1-y/1024)+.18*Math.sin(i*41)+.25*v[a+2]/300);
    const color=leaf?(fir?[124,156,106]:[255,231,175]):[84,71,59];
    for(let Y=Math.max(0,Math.ceil(y+Math.min(0,w,h)));Y<=Math.min(1023,y+Math.max(0,w,h));Y++)for(let X=Math.max(0,Math.ceil(x+Math.min(0,u,r)));X<=Math.min(1023,x+Math.max(0,u,r));X++){
     const t=((X-x)*h-(Y-y)*r)/det,s=((Y-y)*u-(X-x)*w)/det;
     if(t<0||s<0||t+s>1)continue;
     const z=v[a+2]*(1-t-s)+t*v[c+2]+s*v[d+2],n=Y*1024+X;
     if(z<depth[n])continue;depth[n]=z;
     const k=n*4+Y+1;for(let l=0;l<3;l++)pixels[k+l]=Math.min(255,color[l]*light);pixels[k+3]=255;
    }
   }
  }
  fs.writeFileSync(new URL(`./assets/ridge/${id}-${side}.png`,import.meta.url),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(size),int(size),Buffer.from([8,6,0,0,0])])),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]));
 }
}