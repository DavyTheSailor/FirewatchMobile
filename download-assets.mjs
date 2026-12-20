import {readFile,writeFile,mkdir} from 'node:fs/promises';
const ids='forest_floor leaves_forest_ground rock_path rock_face_03 ganges_river_pebbles pine_bark knotted_pine_bark bark_brown_01 weathered_planks brown_mud_leaves_01 gravelly_sand old_planks_02'.split(' ');
const valid=b=>b.length>4096&&b.readUInt16BE()===65496&&b.readUInt16BE(b.length-2)===65497;
for(const id of ids){
 const dir=new URL(`assets/polyhaven/${id}/textures/`,import.meta.url);await mkdir(dir,{recursive:true});
 for(const suffix of ['diff','nor_gl','rough']){
  const name=`${id}_${suffix}_2k.jpg`,dest=new URL(name,dir);
  try{if(valid(await readFile(dest)))continue;throw Error('Invalid existing file')}catch(e){if(e.code!=='ENOENT')throw e}
  for(let i=0;i<3;i++)try{
   const r=await fetch(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/${id}/${name}`,{signal:AbortSignal.timeout(45000)});
   if(!r.ok)throw Error(String(r.status));const b=Buffer.from(await r.arrayBuffer());if(!valid(b))throw Error('Invalid jpg');
   await writeFile(dest,b,{flag:'wx'});console.log(name,b.length);break;
  }catch(e){if(i===2){console.error(name,e.message);process.exitCode=1}}
 }
}