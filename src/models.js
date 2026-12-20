// Decode one embedded image at a time. Keep originals on disk for high-detail exports.
let pending=Promise.resolve();
export function loadEquipment(loader,url){
 const job=pending.then(()=>decode(loader,url));
 pending=job.catch(()=>{});
 return job;
}
async function decode(loader,url){
 const response=await fetch(url);
 if(!response.ok)throw Error('Missing model: '+url.pathname);
 const bytes=await response.arrayBuffer();
 const data=new DataView(bytes), end=20+data.getUint32(12,true);
 const manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,end-20)));
 if(!manifest.images?.length)return loader.parseAsync(bytes,'');
 const urls=[];
 function resource(blob){const ref=URL.createObjectURL(blob);urls.push(ref);return ref}
 try{
  for(const image of manifest.images){
   const view=manifest.bufferViews[image.bufferView];
   const blob=new Blob([new Uint8Array(bytes,end+8+(view.byteOffset||0),view.byteLength)],{type:image.mimeType});
   const src=new Image();src.src=resource(blob);await src.decode();URL.revokeObjectURL(src.src);
   const scale=Math.min(1,1024/Math.max(src.width,src.height));
   const canvas=document.createElement('canvas');canvas.width=Math.round(src.width*scale);canvas.height=Math.round(src.height*scale);
   canvas.getContext('2d').drawImage(src,0,0,canvas.width,canvas.height);
   const resized=await new Promise(resolve=>canvas.toBlob(resolve,image.mimeType,.93));
   if(!resized)throw Error('Texture resize failed');
   image.uri=resource(resized);delete image.bufferView;
   src.removeAttribute('src');canvas.width=0;
  }
  // Do not copy the embedded full-resolution images into a second geometry buffer.
  const views=manifest.bufferViews,parts=[];let offset=0;
  const geometry=new Set(manifest.accessors.map(a=>a.bufferView));
  for(const a of manifest.accessors)if(a.sparse){geometry.add(a.sparse.indices.bufferView);geometry.add(a.sparse.values.bufferView)}
  for(const mesh of manifest.meshes)for(const primitive of mesh.primitives){
   const draco=primitive.extensions?.KHR_draco_mesh_compression;if(draco)geometry.add(draco.bufferView);
  }
  for(const [i,v] of views.entries()){
   if(!geometry.has(i)){v.byteOffset=0;v.byteLength=4;continue}
   const pad=(4-offset%4)%4;
   parts.push(new Uint8Array(pad),new Uint8Array(bytes,end+8+(v.byteOffset||0),v.byteLength));
   v.byteOffset=offset+pad;offset=v.byteOffset+v.byteLength;
  }
  manifest.buffers[0].byteLength=offset;
  manifest.buffers[0].uri=resource(new Blob(parts));
  return await loader.parseAsync(JSON.stringify(manifest),'');
 } finally {urls.forEach(ref=>URL.revokeObjectURL(ref))}
}
