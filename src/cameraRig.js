import * as T from 'three';
const V=T.Vector3;
export function portapak(root){
 const head=new T.Group(),pack=new T.Group(),socket=new T.Object3D(),plug=new T.Object3D();
 root.add(head,pack);head.add(socket);pack.add(plug);
 socket.position.set(-.039,-.015,-.066);plug.position.set(-.06,.108,-.045);
 const lens=new T.PerspectiveCamera(55,4/3,.035,1900);head.add(lens);lens.position.set(0,-.03,-.185);
 const count=20,points=Array.from({length:count+1},()=>new V()),old=points.map(p=>p.clone());
 const line=new T.CatmullRomCurve3(points),rubber=new T.MeshStandardMaterial({color:0x1e1918,roughness:.54});
 const cable=new T.Mesh(new T.BufferGeometry(),rubber);root.add(cable);
 const delta=new V(),next=new V(),end=points[count];let prior='',yaw=0,sway=0,raise=0;
 function attach(model){
  for(const [group,name,centre] of [[head,'CameraHead',[81,-70,2744]],[pack,'Recorder',[74,-137,2336]]]){
   const mesh=model.getObjectByName(name),pivot=new T.Group();pivot.add(mesh);group.add(pivot);
   mesh.position.set(...centre).negate();pivot.rotation.y=-Math.PI/2;pivot.scale.setScalar(.001);
  }
 }
 function update(dt,t,at,angle,bob,finder,dip,motion){
  if(at==='bag'){prior='';return}
  if(at==='trunk'&&prior===at)return;
  const worn=at==='hand',floor=at==='world',reset=at!==prior;
  sway=T.MathUtils.damp(sway,worn&&!reset?T.MathUtils.clamp((angle-yaw)/Math.max(dt,.001),-4,4)*motion:0,7,dt);
  yaw=angle;raise=T.MathUtils.damp(raise,finder?1:0,12,dt);
  head.position.set(0,0,0);head.rotation.set(0,0,0);
  if(worn){
   root.position.set(.208-.123*raise,-.125+.149*raise+bob*.45-.38*dip,-.395+.295*raise);
   root.rotation.set(-.17*(1-raise)-dip*.4,-sway*.018,bob*.48-sway*.012);
   pack.position.set(.09+sway*.02,-.42-.19*raise-bob*2,.21-.18*raise);pack.rotation.set(.09,0,sway*.07+bob*2);
  }else{
   head.position.y=.2;pack.position.set(floor?.21:.145,.19,0);pack.rotation.set(0,0,0);
  }
  points[0].copy(socket.position).applyQuaternion(head.quaternion).add(head.position);
  end.copy(plug.position).applyQuaternion(pack.quaternion).add(pack.position);
  const length=Math.max(points[0].distanceTo(end)*1.06,worn?.72:.41)/count;
  if(reset)for(let i=1;i<count;i++){points[i].lerpVectors(points[0],end,i/count);points[i].x+=(worn?-.1:.075)*Math.sin(Math.PI*i/count);old[i].copy(points[i])}
  const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps;
  for(let s=0;s<steps;s++){
   for(let i=1;i<count;i++){
    const p=points[i];next.copy(p);p.addScaledVector(delta.subVectors(p,old[i]),Math.exp(-5*h));old[i].copy(next);
    p.y-=7*h*h;p.x+=(sway*2+(worn?-1.6:.45))*h*h;
   }
   for(let pass=0;pass<8;pass++)for(let i=0;i<count;i++){
    const a=points[i],b=points[i+1];delta.subVectors(b,a);delta.multiplyScalar((1-length/Math.max(1e-6,delta.length()))*.5);
    if(i)a.add(delta);if(i+1<count){b.sub(delta);b.y=Math.max(worn?-.84:.008,b.y);b.x=Math.max(-.14,b.x);if(worn&&i<4)b.x=Math.min(b.x,-.039-.017*(i+1))}
   }
  }
  if(worn||reset){cable.geometry.dispose();cable.geometry=new T.TubeGeometry(line,28,.004,6,false)}prior=at;
 }
 return {attach,update,lens};
}