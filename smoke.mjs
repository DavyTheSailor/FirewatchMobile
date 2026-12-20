const port=Number(process.env.SMOKE_PORT||9426);
const tabs=await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(5000)}).then(r=>r.json());
const tab=tabs.find(t=>t.type==='page'&&(t.url==='about:blank'||t.url.startsWith('http://127.0.0.1:4170/')));
if(!tab)throw Error('Missing dedicated game tab');
const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>reject(Error('Edge connection timeout')),8000);
 ws.onopen=()=>{clearTimeout(timer);resolve()};ws.onerror=()=>{clearTimeout(timer);reject(Error('Edge connection failed'))};
});
let n=0,errors=0;const waiting=new Map();
ws.onmessage=({data})=>{const {id,method,params,result,error}=JSON.parse(data);if(id)waiting.get(id)?.(result,error);if(method==='Runtime.exceptionThrown'||method==='Runtime.consoleAPICalled'&&params.type==='error'||method==='Log.entryAdded'&&params.entry.level==='error'){errors++;console.log(JSON.stringify(params).slice(0,850))}};
ws.onclose=()=>{for(const finish of waiting.values())finish(null,{message:'Edge disconnected'})};
function rpc(method,params={}){return new Promise((resolve,reject)=>{
 const id=++n,timer=setTimeout(()=>finish(null,{message:'timeout'}),30000);
 function finish(value,error){clearTimeout(timer);waiting.delete(id);if(error)reject(Error(method+': '+error.message));else resolve(value)}
 waiting.set(id,finish);ws.send(JSON.stringify({id,method,params}));
})}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const evaluate=async expression=>{const r=await rpc('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
await rpc('Page.navigate',{url:'about:blank'});await delay(300);await rpc('Runtime.enable');await rpc('Log.enable');await rpc('Page.enable');errors=0;
await rpc('Emulation.setDeviceMetricsOverride',{width:720,height:480,deviceScaleFactor:1,mobile:false});
await rpc('Page.navigate',{url:'http://127.0.0.1:4170/?skipIntro=1&spawn=trunk'});
async function until(expr,label){
 for(let i=0;i<150;i++){await delay(400);if(await evaluate(expr)){console.log('PASS',label);return}}
 throw Error(label+' timed out: '+await evaluate('JSON.stringify(document.body.dataset)+document.body.innerText.slice(0,150)'));
}
const press=async code=>{for(const type of ['keyDown','keyUp'])await rpc('Input.dispatchKeyEvent',{type,code,key:code});await delay(120)};
async function screenshot(name){
 if(!process.env.SHOT_DIR)return;
 const {writeFile}=await import('node:fs/promises');const {join}=await import('node:path');
 const snap=await rpc('Page.captureScreenshot',{format:'jpeg',quality:85});
 await writeFile(join(process.env.SHOT_DIR,name+'.jpg'),Buffer.from(snap.data,'base64'));
}
try{
 await until('document.body?.dataset.ready','title');
 await until(`document.body.dataset.scenery==='ready'`,'tower, poles, panel and parked sedan');
 await screenshot('menu');
  await evaluate('document.querySelector("#start").click()');
 await until(`document.body.dataset.mode==='walk'`,'arrive');
 await screenshot('trunk');
 if(process.env.RESUME_ONLY){
  const journalButton=label=>evaluate(`[...document.querySelectorAll('#page button')].find(b=>b.textContent===${JSON.stringify(label)}).click()`);
  const click=id=>evaluate(`document.querySelector('#${id}').click()`);
  const menu=async()=>{
   await press('KeyJ');await journalButton('Return to title');
   await until(`window.originalCanvas===document.querySelector('#world')&&!document.querySelector('#title').hidden&&document.querySelector('#loading').hidden`,'same page and canvas at title');
  };
  await evaluate('window.originalCanvas=document.querySelector("#world");true');
  await press('KeyJ');await journalButton('Save checkpoint');await press('KeyJ');
  await press('KeyE');await until('+document.body.dataset.cargo>.9','trunk open');await delay(600);
  await evaluate("aimGear('lamp')");await press('KeyE');await press('Digit1');
  await until("document.body.dataset.held==='lamp'&&document.body.dataset.busy==='false'",'holding lamp');
  await menu();await click('continue');await delay(600);
  await until(`window.originalCanvas===document.querySelector('#world')&&document.querySelector('#title').hidden&&gearState('lamp')==='hand'`,'live session resumed');
  await until(`JSON.parse(localStorage.getItem('pine-ridge-autosave-v1')).open&&!JSON.parse(localStorage.getItem('pine-ridge-checkpoint-v1')).open`,'separate saves');
  await rpc('Page.navigate',{url:'about:blank'});await delay(1100);
  await rpc('Page.navigate',{url:'http://127.0.0.1:4170/?skipIntro=1&spawn=trunk'});await delay(700);
  await until(`document.body?.dataset.ready&&document.querySelector('#manual')!==null`,'saved choices after reopening');
  console.log('Cached asset responses:',await evaluate(`performance.getEntriesByType('resource').filter(e=>e.name.includes('/assets/')&&e.transferSize===0&&e.decodedBodySize>0).length`));
  await click('continue');await until(`gearState('lamp')==='bag'&&+document.body.dataset.cargo>.9`,'autosave restored');
  await evaluate('window.originalCanvas=document.querySelector("#world");true');
  await menu();await click('manual');await until(`gearState('lamp')==='trunk'&&+document.body.dataset.cargo===0`,'manual save restored in place');
  await menu();await click('start');await delay(500);
  await until(`window.originalCanvas===document.querySelector('#world')&&gearState('lamp')==='trunk'&&document.querySelector('#title').hidden`,'fresh game without reload');
  if(errors)throw Error('Browser reported errors');
  console.log('PASS resume checks, zero browser errors');
  await rpc('Page.navigate',{url:'about:blank'});
 }else{
 await press('KeyE');
 await until('Number(document.body.dataset.cargo)>.9','trunk lights');await delay(900);await screenshot('open');
 await until("document.body.dataset.assets==='12'",'all equipment preloaded');
 for(const id of ['bag','camera','lamp','cb','compass','matches','cells',...Array.from({length:8},(_,i)=>'film'+(i+1))]){
  const target=await evaluate("aimGear('"+id+"')");console.log(id,target);
  await press('KeyE');await until("gearState('"+id+"')==='bag'",'pickup '+id);
 }
 await press('KeyE');await until('+document.body.dataset.cargo===0','courtesy lights off');
 await press('KeyE');await until('+document.body.dataset.cargo>.9','reopen trunk');
 await press('Digit2');await until(`document.body.dataset.held==='camera'&&document.body.dataset.busy==='false'`,'Sony equipped');
 await until(`document.body.dataset.finder==='true'&&!document.querySelector('#finder').hidden`,'shoulder lens');
 await press('KeyC');await until(`document.body.dataset.finder==='false'`,'lower to shoulder');await screenshot('shoulder');await press('KeyC');
 await press('KeyT');await press('KeyR');
 await until(`document.body.dataset.loaded==='film1'&&document.body.dataset.recording==='true'&&document.body.dataset.finder==='true'`,'recording and finder');
 await screenshot('finder');
 await rpc('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyS',key:'s'});
 await until(`document.body.dataset.z>41.7`,'step back from bumper');
 await rpc('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyS',key:'s'});
 await press('KeyG');await until(`document.body.dataset.held==='-'&&document.body.dataset.recording==='true'`,'placed Sony rolling');
 await press('Digit1');await until(`document.body.dataset.held==='lamp'&&document.body.dataset.busy==='false'&&document.body.dataset.finder==='false'`,'lamp swap');
 await press('KeyF');await until(`document.body.dataset.light==='true'&&document.body.dataset.busy==='false'`,'switch on');
 await screenshot('nightLamp');
 await press('KeyF');await until(`document.body.dataset.light==='false'&&document.body.dataset.busy==='false'`,'switch off');
 await press('KeyJ');await until(`!document.querySelector('#book').hidden`,'pause journal');
 await evaluate(`[...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Film').click()`);
 await until(`document.querySelector('video')?.videoWidth===480&&document.querySelector('video').videoHeight===360`,'WebM clip metadata');
 await evaluate(`document.querySelector('video').muted=true;document.querySelector('video').play();true`);
 await until(`document.querySelector('video').currentTime>0`,'clip playback');
 const saveGear=async()=>evaluate(`(()=>{
  [...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Journal').click();
  [...document.querySelectorAll('#page button')].find(b=>b.textContent==='Save checkpoint').click();
  return JSON.parse(localStorage.getItem('pine-ridge-checkpoint-v1'));
 })()`);
 const before=await saveGear();
 const item=(save,id)=>save.items.find(i=>i.id===id);
 if(!before.open||!before.clock.recorded||item(before,'camera').at!=='world'||item(before,'lamp').at!=='bag'||
    !['lamp','camera'].every(id=>item(before,id).charge<1)||!(item(before,'film1').used>0))throw Error('Incomplete gear checkpoint');
 await rpc('Page.reload');await delay(900);await until(`document.querySelector('#continue')!==null`,'equipment checkpoint available');
 await evaluate(`document.querySelector('#continue').click()`);
 await until(`document.body.dataset.held==='-'&&document.body.dataset.recording==='false'&&document.body.dataset.loaded==='film1'`,'hands empty, transport stopped');
 await press('KeyJ');const after=await saveGear();
 for(const key of ['items','open'])if(JSON.stringify(before[key])!==JSON.stringify(after[key]))throw Error('Checkpoint mismatch: '+key);
 console.log('PASS placed camera pose, packed lamp, charges, exposure and trunk restored');
 await press('KeyJ');await press('Digit1');await until(`document.body.dataset.held==='lamp'&&document.body.dataset.busy==='false'`,'restored lamp available');
 await press('KeyF');await until(`document.body.dataset.light==='true'&&document.body.dataset.busy==='false'`,'restored lamp working');
 await press('KeyG');await until(`document.body.dataset.held==='-'&&document.body.dataset.light==='true'`,'placed lamp stays lit');
 await screenshot('placedLamp');
 if(await evaluate('document.body.dataset.graphicsLost'))throw Error('Lost WebGL context');
 await rpc('Page.navigate',{url:'http://127.0.0.1:4170/?spawn=porch'});await delay(600);
 await until('window.routeStep&&document.body.dataset.ready','porch test ready');
 await evaluate('document.querySelector("#start").click()');
 await until(`document.body.dataset.mode==='drive'`,'intro');await press('Space');
 await until(`document.body.dataset.mode==='walk'`,'skip to porch');
 const move=async (dir,m)=>evaluate(`window.routeStep('${dir}',${m})`);
 const check=(ok,label,state)=>{if(!ok)throw Error(label+': '+JSON.stringify(state));console.log('PASS',label)};
 await move('forward',2.5);await move('left',6);let state=await move('forward',8.5);
 check(state[1]<-2.9&&!state[4],'descend west stairs without power',state);
 await move('right',11);state=await move('back',7.5);check(state[3]==='Take spare fuse','bench',state);await press('KeyE');
 await move('forward',7.5);state=await move('left',4);check(state[3]==='Fit marked fuse','panel',state);
 await press('KeyE');state=await move('left',0);check(!state[4]&&state[3]==='Throw main lever','fuse fitted, still dark',state);
 await press('KeyE');await until(`document.body.dataset.power==='true'`,'power restored');
 await move('left',7);state=await move('back',8.5);check(state[1]>.05,'ascend stairs',state);
 await press('KeyJ');await evaluate(`[...document.querySelectorAll('#page button')].find(b=>b.textContent==='Save checkpoint').click()`);
 await rpc('Page.reload');await delay(900);await until(`document.querySelector('#continue')!==null`,'saved checkpoint available');
 await evaluate(`document.querySelector('#continue').click()`);await until(`document.body.dataset.power==='true'&&document.body.dataset.mode==='walk'`,'continued with electricity');
 await until(`document.body.dataset.scenery==='ready'`,'landmarks loaded for trail test');
 const route=await evaluate('window.checkRidge()');check(route.y>50,'lot to tower with scene colliders',route);
 for(const [id,x] of [['receiver',-9.4],['station',-18.6]]){
  await evaluate('inspectRidge('+x+',14.8)');await delay(800);
  console.log(id,await evaluate("aimGear('"+id+"')"));await delay(500);await screenshot(id);await press('KeyE');
  await until("gearState('"+id+"')==='bag'",'store '+id);
 }
 await press('Digit6');await until("document.body.dataset.held==='receiver'&&document.body.dataset.busy==='false'",'receiver equipped');
 await evaluate('inspectRidge(-14,16,0)');await delay(500);await press('KeyR');await press('KeyG');await until("gearState('receiver')==='world'",'receiver placed');
 if(process.env.SHOT_DIR)for(const [name,...args] of [['lot',1,52,.12],['office',9,41,-.5],['store',-10,36,.28],['trail',0,-1,0],['road',0,67,Math.PI],['car',4.4,41,-.55,-.27],['woods',6,-57,0],['creek',0,-254],['summit',0,-414,0,.34]]){
  await evaluate(`window.inspectRidge(${args.join(',')})`);await delay(950);await screenshot(name);
 }
 await evaluate('window.inspectRidge(0,-420)');
 await until("document.body.dataset.done==='true'&&+document.body.dataset.rain>.98",'tower in thunderstorm');
 await press('KeyJ');const summit=await saveGear();
 check(summit.clock.progress>588&&summit.done&&item(summit,'receiver').on&&item(summit,'station').at==='bag','storm and radio checkpoint',summit.clock);
 await rpc('Page.reload');await delay(900);await until(`document.querySelector('#continue')!==null`,'storm save available');
 await evaluate(`document.querySelector('#continue').click()`);
 await until("document.body.dataset.done==='true'&&+document.body.dataset.rain>.98&&gearState('receiver')==='world'&&gearState('station')==='bag'",'storm and both radios restored');
 if(await evaluate('document.body.dataset.graphicsLost'))throw Error('Lost WebGL context');
 console.log({errors});if(errors)throw Error('Browser reported errors');
 }
}finally{ws.close()}