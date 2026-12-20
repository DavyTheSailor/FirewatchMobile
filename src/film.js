import * as T from 'three';

// Session-only footage. No microphone, disk writes or automatic downloads.
export function film(renderer,world,run,rig,notify){
 const canvas=document.createElement('canvas');canvas.width=480;canvas.height=360;
 const ctx=canvas.getContext('2d'),lens=rig.lens;
 const finder=document.createElement('div');finder.id='finder';finder.hidden=true;
 finder.innerHTML='<section><b></b><meter min="0" max="1" aria-label="Camera battery"></meter><i>+</i><small></small></section>';
 document.body.append(finder);const gate=finder.firstChild;gate.prepend(canvas);
 const shade=ctx.createRadialGradient(240,180,105,240,180,298);shade.addColorStop(0,'transparent');shade.addColorStop(1,'rgba(14,5,0,.69)');
 const grain=document.createElement('canvas');grain.width=grain.height=128;
 const gc=grain.getContext('2d'),noise=gc.createImageData(128,128);
 for(let i=0;i<noise.data.length;i+=4){noise.data.fill(Math.random()*255,i,i+3);noise.data[i+3]=255}gc.putImageData(noise,0,0);
 const pattern=ctx.createPattern(grain,'repeat');
 const clips=[],limit=64*1024*1024;
 let active=null,bytes=0,last=-1,issue='',pending=0,serial=0;
 function stop(){
  finder.hidden=true;
  const take=active;active=null;
  if(take&&take.rec.state!=='inactive')take.rec.stop();
 }
 function fail(reason){stop();issue=reason;notify(reason+' · film counter only')}
 function start(){
  if(!window.MediaRecorder||!canvas.captureStream)return fail('Video unavailable');
  const stream=canvas.captureStream(24);
  try{
   const rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:650000});
   const reel=run.loaded,parts=[],number=++serial;
   rec.ondataavailable=({data})=>{
    if(!data.size)return;
    if(bytes+data.size>limit||issue){bytes-=parts.reduce((n,p)=>n+p.size,0);parts.length=0;if(!issue)fail('Film archive full');return}
    bytes+=data.size;parts.push(data);
   };
   rec.onerror=()=>fail('Encoder stopped');
   rec.onstop=()=>{
    pending--;stream.getTracks().forEach(t=>t.stop());
    if(parts.length){
     const blob=new Blob(parts,{type:rec.mimeType});
     clips.push({name:reel.label+' · take '+number,url:URL.createObjectURL(blob),size:blob.size});
    }
   };
   rec.start(1000);pending++;active={rec,reel};last=-1;
  }catch{stream.getTracks().forEach(t=>t.stop());fail('Video unavailable')}
 }
 function update(showFinder=false){
  const sony=run.byId.camera;
  if(active&&(!sony.on||active.reel!==run.loaded))stop();
  if(sony.on&&!active&&!issue)try{start()}catch{fail('Video unavailable')}
  finder.hidden=!showFinder;
  if(showFinder){
   gate.querySelector('b').textContent=sony.on?(issue?'COUNTER ONLY':'● REC'):'STBY';
   const battery=gate.querySelector('meter');battery.value=sony.charge;battery.classList.toggle('low',sony.charge<=.15);
   const r=run.loaded,n=r?Math.ceil(1800-r.used):0;
   gate.querySelector('small').textContent=(r?`${r.label}   ${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')} LEFT`:'NO REEL')+'   BAT '+Math.ceil(sony.charge*100)+'%';
  }
  if((!active&&!showFinder)||run.elapsed-last<1/24)return;
  last=run.elapsed;
  const {camera,scene}=world,body=rig.models.camera,visible=body.visible;
  lens.updateWorldMatrix(true,false);
  const viewport=renderer.getViewport(new T.Vector4());
  const scale=Math.min(1,viewport.z/480,viewport.w/360),width=Math.floor(480*scale),height=Math.floor(360*scale);
  try{
   camera.visible=false;body.visible=false;
   renderer.setViewport(0,0,width,height);renderer.render(scene,lens);
   const source=renderer.domElement,ratio=renderer.getPixelRatio();
   ctx.save();ctx.filter='saturate(82%) contrast(109%) sepia(12%)';
   ctx.drawImage(source,0,source.height-height*ratio,width*ratio,height*ratio,-1+Math.random()*.65,-1+Math.random()*.7,482,362);
   ctx.filter='none';ctx.fillStyle=shade;ctx.fillRect(0,0,480,360);ctx.globalAlpha=.062;ctx.translate(-128*Math.random(),-128*Math.random());ctx.fillStyle=pattern;ctx.fillRect(0,0,610,490);ctx.restore();
  }catch{fail('Capture interrupted')}
  finally{camera.visible=true;body.visible=visible;renderer.setViewport(viewport)}
 }
 function show(page){
  const status=document.createElement('p');page.append(status);
  let seen=-1;
  function refresh(){
   if(!page.contains(status))return;
   status.textContent=`${(bytes/1048576).toFixed(1)} / 64 MiB · ${issue||'Save before restarting.'}`;
   if(seen!==clips.length){
    for(const clip of clips.slice(Math.max(0,seen))){
     const v=document.createElement('video'),link=document.createElement('a');
     v.controls=true;v.preload='metadata';v.src=clip.url;v.style.width='100%';
     link.href=clip.url;link.download=clip.name+'.webm';link.textContent='Save '+clip.name;
     page.append(v,link);
    }seen=clips.length;
   }
   if(pending)setTimeout(refresh,150);
  }refresh();
 }
 return {update,stop,show};
}