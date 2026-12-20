export const DAY=300, NIGHT=225, REEL=1800;
export const defaults={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',sprint:'ShiftLeft',slow:'AltLeft',crouch:'ControlLeft',use:'KeyE',lamp:'KeyF',finder:'KeyC',operate:'KeyR',reload:'KeyT',place:'KeyG',watch:'KeyH',journal:'KeyJ',bag:'Tab',mute:'KeyM',talk:'KeyV',skip:'Space',slot1:'Digit1',slot2:'Digit2',slot3:'Digit3',slot4:'Digit4',slot5:'Digit5',slot6:'Digit6'};
export function assign(keys,action,code){
    if(code==='Escape'||!Object.hasOwn(defaults,action)) return;
    const prior=Object.keys(keys).find(k=>keys[k]===code);
    if(prior) keys[prior]=keys[action];
    keys[action]=code;
}
export function hour(phase){
    const t=phase%(DAY+NIGHT);
    return t<DAY?6+12*t/DAY:(18+12*(t-DAY)/NIGHT)%24;
}
export const slots=['lamp','camera','cb','station','compass','receiver'];
// Decode v1 saves into known fields only: never merge arbitrary storage into the live run.
export function parseCheckpoint(text){
    let data;
    try{data=JSON.parse(text)}catch{return null}
    if(!data?.look||!data.clock)return null;
    const {items,p,open,done,stage}=data,{pitch,yaw}=data.look;
    const {phase,elapsed,stamina,recorded,exhausted}=data.clock;
    const range=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
    const position=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)&&
        range(v[0],-490,490)&&range(v[1],-50,250)&&range(v[2],-495,490);
    if(!position(p,3)||!range(pitch,-1.35,1.1)||!Number.isFinite(yaw)||
       !range(phase,0,DAY+NIGHT)||phase===DAY+NIGHT||!range(elapsed,0,Number.MAX_SAFE_INTEGER)||
       !range(stamina,0,1)||!Number.isInteger(stage)||stage<0||stage>3||
       ![open,done,recorded,exhausted].every(v=>typeof v==='boolean'))return null;
    const canonical=createRun().items,legacy=data.layout!==3;
    if(legacy){
        if(![undefined,1,2].includes(data.layout)||!Array.isArray(items)||items.length!==canonical.length-1)return null;
        items.push(canonical.at(-1));
    }else if(!range(data.clock.progress,0,601)||!range(data.clock.wet,0,1))return null;
    if(!Array.isArray(items)||items.length!==canonical.length)return null;
    let loaded=false;
    for(const [j,item] of canonical.entries()){
        const saved=items[j];
        if(saved?.id!==item.id)return null;
        const {at,on,charge,used,transform}=saved;
        if(at==='store'){
            if(!['station','receiver'].includes(item.id))return null;
        }else if(at==='world'){

            if(!slots.includes(item.id)||!position(transform,4))return null;
        }else if(at==='loaded'){
            if(loaded||item.type!=='film_reel')return null;
            loaded=true;
        }else if(at==='consumed'?item.id!=='cells':at!=='bag'&&at!=='trunk')return null;
        item.at=at==='trunk'&&item.at==='store'?'store':at;item.transform=at==='world'?transform:null;
        if(item.type==='film_reel'){
            if(!range(used,0,REEL))return null;
            item.used=used;
        }else{
            if(!range(charge,0,1)||typeof on!=='boolean')return null;
            item.charge=charge;item.on=on&&charge>0&&at==='world'&&item.id!=='camera';
        }
    }
    const drive=legacy?null:data.drive??null;
    if(drive!==null&&!range(drive,0,300))return null;
    return {drive,layout:data.layout??1,items:canonical,p,look:{pitch,yaw},clock:{phase:legacy?DUSK:phase,elapsed,stamina,recorded,exhausted,progress:legacy?0:data.clock.progress,wet:legacy?0:data.clock.wet},open,done,stage};
}
export const labels={bag:'Canvas pack',camera:'Sony Portapak',lamp:'Flashlight',cb:'Handheld CB',station:'R-354',compass:'Compass',matches:'Matches',cells:'Spare cells'};
const DUSK=DAY+NIGHT*.5/12;
export function createRun(){
    const items=Object.keys(labels).map(id=>({id,type:id,label:labels[id],at:'trunk',charge:1,on:false}));
    for(let i=1;i<=8;i++) items.push({id:`film${i}`,type:'film_reel',label:`Reel 0${i}`,at:'trunk',used:0});
    items.push({id:'receiver',type:'receiver',label:'Soviet radio - 1967',at:'store',charge:1,on:false});
    items.find(i=>i.id==='station').at='store';
    const byId=Object.fromEntries(items.map(item=>[item.id,item]));
    return {items,byId,phase:DUSK,progress:0,wet:0,elapsed:0,stamina:1,exhausted:false,recorded:false,
        get loaded(){return items.find(i=>i.at==='loaded')},
        take(id){const item=byId[id];if(!item||!['trunk','world','store'].includes(item.at))return false; item.at='bag';return true},
        equip(id){
            if(id && (!slots.includes(id)||byId[id].at!=='bag'))return false;
            const old=items.find(i=>i.at==='hand');
    if(old){old.at='bag';if(['lamp','camera'].includes(old.id))old.on=false;}
            if(id)byId[id].at='hand';return true;
        },
        place(id){if(byId[id]?.at!=='hand')return false;byId[id].at='world';return true},
        load(id){
            if(byId.camera.at!=='hand')return false;
            const next=items.find(i=>i.type==='film_reel'&&i.at==='bag'&&i.used<REEL&&(!id||i.id===id));
            if(!next)return false;
            byId.camera.on=false;
            if(this.loaded)this.loaded.at='bag';
            next.at='loaded';return true;
        },
        toggle(id){
            const item=byId[id];
            if(!item||!['world','hand'].includes(item.at)||!item.charge)return false;
            if(id==='camera'&&!(this.loaded?.used<REEL))return false;
            item.on=!item.on;return true;
        },
        tick(dt,moving,sprint,finder=false){
            const sony=byId.camera;
            if(finder&&sony.at==='hand'&&!sony.on)sony.charge=Math.max(0,sony.charge-dt/14400);
            this.elapsed+=dt;
            this.phase=DUSK+Math.min(81,this.progress*.095+this.elapsed*.012);
            this.stamina=Math.min(1,Math.max(0,this.stamina+dt*(moving&&sprint&&!this.exhausted?-.06:moving?.045:.09)));
            if(!this.stamina)this.exhausted=true;
            if(this.stamina>.32)this.exhausted=false;
            for(const i of items){
                if(!i.on)continue;
                const life=i.id==='camera'?3600:1500;
                const active=Math.min(dt,i.charge*life,i.id==='camera'?REEL-this.loaded.used:Infinity);
                i.charge=Math.max(0,i.charge-active/life);
                if(i.id==='camera'){
                    this.recorded=true;this.loaded.used+=active;
                    if(this.loaded.used>=REEL)i.on=false;
                }
                if(i.charge<1e-9){i.charge=0;i.on=false;}
            }
        }
    };
}
