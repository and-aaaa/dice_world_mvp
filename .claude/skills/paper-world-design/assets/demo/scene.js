import * as T from './node_modules/three/build/three.module.js';
import {buildVillage, makeResident, makePetals, plaza, paperLeaves} from './paper-models.js';

const stage=document.querySelector('#stage');
const status=document.querySelector('#status');
const button=document.querySelector('button');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(n)=>Math.max(0,Math.min(1,n));
const ease=(t,a,b)=>{
  const p=clamp((t-a)/(b-a));
  return p*p*(3-2*p);
};
const theme=0xd7dad9;

function init() {
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.VSMShadowMap;
  stage.append(renderer.domElement);

  const scene=new T.Scene();
  scene.background=new T.Color(theme);
  const camera=new T.OrthographicCamera(-8,8,5,-5,.1,100);
  camera.position.set(9,13.13,15.8);
  camera.lookAt(0,.43,0);
  const resize=()=>{
    const {clientWidth:w,clientHeight:h}=stage;
    if(!w||!h) return;
    const aspect=w/h;
    const span=Math.max(10.5,13/aspect);
    Object.assign(camera,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const floor=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:theme,roughness:.96}));
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-.78;
  floor.receiveShadow=true;
  scene.add(floor,new T.HemisphereLight(0xf9fafd,0x797d76,2.1));
  const key=new T.DirectionalLight(0xfffcf4,1.85);
  key.position.set(-7,12,5);
  key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);
  Object.assign(key.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:.5,far:34});
  Object.assign(key.shadow,{bias:-.00032,normalBias:.025,radius:3.6,blurSamples:8});
  scene.add(key);

  const {wheel}=buildVillage(scene);
  const petals=makePetals(scene);
  const assembly=makeResident(scene,0x969d94,0x444b44);
  const onlooker=makeResident(scene,0x666d66,0xe8e6dc);
  let started=null, state='closed';
  button.disabled=false;
  status.textContent='Ready to unfold.';
  button.addEventListener('click',()=>{
    started=performance.now();
    state='opening';
    button.disabled=true;
    status.textContent='The resident approaches. The paper panels follow.';
  });

  function frame(now) {
    const t=now/1000;
    const age=started===null ? 0 : Math.max(0,(now-started)/1000);
    const strength=reduced.matches ? .4 : 1;
    const travel=ease(age,.06,1.3);
    const unfolding=ease(age,1.55,3);
    assembly.root.position.set(-.43+.92*travel,.035,2.10-.68*travel);
    assembly.root.rotation.y=2.21-.12*travel;
    const stride=Math.sin(age*17)*Math.sin(Math.PI*travel)*strength;
    const effort=(ease(age,1.15,1.53)-ease(age,1.65,2.12))*strength;
    assembly.legs.forEach((leg,i)=>leg.rotation.x=(i?-1:1)*stride*.71);
    assembly.arms.forEach((arm,i)=>arm.rotation.x=(i?1:-1)*stride*.55-effort*1.35);
    assembly.rig.position.y=Math.abs(stride)*.052-.07*effort+.01*Math.sin(t*2.2);
    assembly.rig.rotation.x=effort*.23;
    assembly.head.rotation.x=-.13*effort;
    assembly.head.rotation.z=.08*Math.sin(t*1.3);
    onlooker.root.position.set(3.18,.035,1.86);
    const attention=ease(age,1.35,1.9)-ease(age,2.66,3.15);
    onlooker.root.rotation.y=.55-2.55*attention;
    onlooker.head.rotation.z=.07*Math.sin(t*.9+1.4);
    for(const [i,r] of [assembly,onlooker].entries()){
      for(const eye of r.eyes) eye.scale.y=(t+i*1.9)%4.2<.105 ? .1 : 1.17;
    }
    petals.forEach((pivot,i)=>{
      const a=i*Math.PI/3;
      pivot.position.set(plaza.x+1.37*Math.sin(a),.027,plaza.z+1.37*Math.cos(a));
      const opening=state==='open' ? 1 : ease(age,1.55+i*.13,2.42+i*.13);
      pivot.rotation.order='YXZ';
      pivot.rotation.set(-Math.PI/2*(1-opening)+.19*opening,a,0);
      pivot.visible=opening>.012;
    });
    for(const {item,amount,phase} of paperLeaves){
      item.rotation.z=Math.sin(t*1.26+phase)*amount*strength;
      item.rotation.x=Math.sin(t*.76+phase)*amount*.58*strength;
    }
    wheel.rotation.z=t*.42*strength;
    if(state==='opening' && age>=3.18){
      state='open';
      button.disabled=false;
      button.textContent='Replay unfolding';
      status.textContent='Open. The panels remain raised on their hinges.';
    }
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

try { init(); }
catch (error) {
  status.textContent='The demo needs a browser with WebGL 2.';
  throw error;
}
