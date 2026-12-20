import * as T from 'three';
export function audio(){
 let ctx,master,noise,wind,engine,radio,motor,last=-1;
 const devices={},clips={},loops={};
 const ready=Promise.all(['Field_cricket_unedited','Rain_and_thunder'].map(async name=>{
  try{
   const data=await fetch(new URL('../assets/ridge/'+name+'.ogg',import.meta.url));
   if(!data.ok)throw Error(name);
   clips[name]=await new OfflineAudioContext(1,1,44100).decodeAudioData(await data.arrayBuffer());
  }catch(err){console.warn('Optional ambience unavailable',err)}
 }));
 function layer(freq,type,parent=master){
  const source=type?ctx.createOscillator():ctx.createBufferSource(),gain=ctx.createGain();gain.gain.value=0;
  if(type){source.type=type;source.frequency.value=freq;source.connect(gain)}else{
   source.buffer=noise;source.loop=true;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;source.connect(f).connect(gain);
  }
  gain.connect(parent);source.start();return {source,gain:gain.gain};
 }
 function pulse(freq,duration,vol,type,parent){if(!ctx)return;const o=layer(freq,type,parent),now=ctx.currentTime;o.gain.setValueAtTime(vol,now);o.gain.exponentialRampToValueAtTime(.0001,now+duration);o.source.stop(now+duration)}
 return {ready,start(){if(ctx){ctx.resume();return}ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination);noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const d=noise.getChannelData(0);for(let n=0;n<d.length;n++)d[n]=Math.random()*2-1;
 for(const [id,buffer] of Object.entries(clips)){
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=true;
  source.connect(gain).connect(master);gain.gain.value=0;source.start();loops[id]=gain.gain;
 }
 wind=layer(340);engine=layer(53,'triangle');radio=layer(1600);motor=layer(24,'sawtooth');},
 pause(){ctx?.suspend()},click(){pulse(1580,.085,.32)},step(){pulse(350,.16,.6);pulse(2600,.25,.12)},breath(){pulse(700,.94,.17)},cue(){pulse(523,.4,.05,'sine')},
 transmit(){if(!ctx)return;pulse(2100,.22,.48);pulse(820,.16,.08,'sine');pulse(1150,1.25,.26)},
 update(time,drive,settings,run,rig,camera,inside,state){if(!ctx)return;const now=ctx.currentTime;
 master.gain.setTargetAtTime(settings.mute?0:settings.volume,now,.025);
 const shelter=inside||drive?.21:1;
 wind.gain.setTargetAtTime(shelter*(.04+.55*state.wind),now,.2);
 loops.Field_cricket_unedited?.setTargetAtTime(.23*shelter*Math.max(0,1-state.wind*2-state.rain),now,.6);
 loops.Rain_and_thunder?.setTargetAtTime(state.rain*.66*shelter,now,.5);
 if(state.rumble){
  const {distance,azimuth}=state.rumble,pan=ctx.createStereoPanner();pan.connect(master);
  pan.pan.value=Math.sin(azimuth+camera.rotation.y);const strength=shelter*650/(distance+200);
  pulse(85,5,strength*2,null,pan);pulse(180,2,strength,null,pan);pulse(52,3,strength*.085,'sine',pan);
 }
 engine.gain.setTargetAtTime(drive?.09:0,now,.12);engine.source.frequency.value=drive?52+6*Math.sin(time*.34):30;
 const signal=time<160?1:Math.max(.02,.55+.46*Math.sin(time*.74));radio.gain.setTargetAtTime(drive?.015+.12*(1-signal):0,now,.07);
 const beat=Math.floor(time*2.6);
 if(drive&&beat!==last){last=beat;const melody=[0,4,7,9,7,4,2,-3,0,7,12,9,4,2,0,-5];const base=[196,146.83,174.61,220][Math.floor(beat/16)%4];pulse(base*2**(melody[beat%16]/12),.8,.055*signal,'triangle');if(beat%2===0)pulse(base/2,.65,.06*signal,'sine')}
 for(const id of ['camera','station','cb','receiver']){
  const i=run.byId[id];if(!devices[id]){const pan=ctx.createStereoPanner();pan.connect(master);devices[id]={pan,src:layer(id==='camera'?24:1300,id==='camera'?'sawtooth':null,pan)}}
  const {pan,src}=devices[id],p=rig.models[id].getWorldPosition(new T.Vector3());camera.worldToLocal(p);const distance=i.at==='world'?Math.max(.01,p.length()):1;pan.pan.value=i.at==='world'?T.MathUtils.clamp(p.x/distance,-1,1):.15;src.gain.setTargetAtTime(i.on?(.095+(id==='receiver'?state.flash*.42+state.rain*.08:0))/Math.max(1,distance):0,now,.025);
  if(id==='camera'&&i.on&&devices[id].frame!==Math.floor(time*12)){devices[id].frame=Math.floor(time*12);pulse(2200,.034,.12/Math.max(1,distance),null,pan)}
 }
 }};
}
