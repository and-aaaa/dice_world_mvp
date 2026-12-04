import * as T from './node_modules/three/build/three.module.js';

const stage=document.querySelector('#stage');
const status=document.querySelector('#status');
const button=document.querySelector('button');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(n)=>Math.max(0,Math.min(1,n));
const ease=(t,a,b)=>{
  const p=clamp((t-a)/(b-a));
  return p*p*(3-2*p);
};

function init() {
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.VSMShadowMap;
  stage.append(renderer.domElement);

  const scene=new T.Scene();
  scene.background=new T.Color(0xc8cdce);
  const camera=new T.PerspectiveCamera(34,1,.2,80);
  const target=new T.Vector3(0,.50,0);
  const view=new T.Vector3(6.4,4.65,8.7).normalize();
  const resize=()=>{
    const {clientWidth:w,clientHeight:h}=stage;
    if(!w||!h) return;
    camera.aspect=w/h;
    camera.position.copy(target).addScaledVector(view,Math.max(10.9,10.1/camera.aspect));
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const material=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const ground=material(0xc8cdce,.96);
  const stone=material(0x35444b,.83);
  const trim=material(0x728992,.57);
  const enamel=material(0xc66a42,.36,.12);
  const porcelain=material(0xf1ece0,.37);
  const jointMat=material(0x1f282b,.45,.30);
  const brass=material(0xad8a55,.40,.46);
  const vectors=(x,y,z)=>new T.Vector3(x,y,z);
  function mesh(parent,geometry,surface,x=0,y=0,z=0){
    const part=new T.Mesh(geometry,surface);
    part.position.set(x,y,z);
    part.castShadow=part.receiveShadow=true;
    parent.add(part);
    return part;
  }
  function box(parent,w,h,d,surface,x,y,z){
    return mesh(parent,new T.BoxGeometry(w,h,d),surface,x,y,z);
  }
  function disc(parent,r,h,surface,x,y,z){
    return mesh(parent,new T.CylinderGeometry(r,r,h,56),surface,x,y,z);
  }
  function groupAt(parent,x,y,z){
    const group=new T.Group();
    parent.add(group);
    group.position.set(x,y,z);
    return group;
  }
  const floor=mesh(scene,new T.PlaneGeometry(100,100),ground,0,-.47,0);
  floor.rotation.x=-Math.PI/2;
  floor.castShadow=false;
  const platform=mesh(scene,new T.CylinderGeometry(2.31,2.46,.37,10),stone,0,-.235,0);
  platform.rotation.y=Math.PI/10;
  disc(scene,2.02,.087,trim,0,-.029,0);
  disc(scene,1.97,.064,porcelain,0,.021,0);
  const backdrop=groupAt(scene,-1.48,.05,-1.15);
  box(backdrop,.45,1.36,.53,trim,0,.68,0);
  box(backdrop,.46,.04,.54,porcelain,0,1.37,0);
  for(let i=0;i<5;i++) box(backdrop,.028,1.1,.04,stone,-.155+i*.078,.67,.27);
  for(const [x,z,r] of [[-1.12,1.03,.14],[-.83,1.13,.09],[.03,1.55,.13]]) {
    disc(scene,r,.058,trim,x,.078,z);
  }

  const x=.84, z=.34;
  disc(scene,.60,.10,stone,x,.105,z);
  const hinge=groupAt(scene,x,.23,z);
  disc(hinge,.47,.115,brass,0,.01,0);
  disc(hinge,.43,.071,enamel,0,.086,0);
  const indicator=box(hinge,.071,.01,.18,porcelain,0,.128,.19);
  indicator.castShadow=false;

  disc(scene,.48,.17,stone,-.79,.141,.01);
  disc(scene,.36,.23,trim,-.79,.333,.01);
  const shoulder=vectors(-.79,1.12,.02);
  box(scene,.30,.69,.34,porcelain,-.79,.77,.02);
  const joint=new T.SphereGeometry(.16,20,14);
  mesh(scene,joint,jointMat,...shoulder);
  const elbow=mesh(scene,joint,jointMat);
  const knob=mesh(scene,new T.SphereGeometry(.16,24,16),enamel);
  const upper=box(scene,.22,1,.27,porcelain,0,0,0);
  const fore=box(scene,.19,1,.22,porcelain,0,0,0);
  const up=vectors(0,1,0), axis=vectors(0,0,0);
  function link(mesh,a,b) {
    axis.subVectors(b,a);
    mesh.position.copy(a).lerp(b,.5);
    mesh.scale.y=axis.length();
    mesh.quaternion.setFromUnitVectors(up,axis.normalize());
  }

  scene.add(new T.HemisphereLight(0xf3f8ff,0x647777,1.7));
  const key=new T.DirectionalLight(0xffead3,2.4);
  key.position.set(-3.5,7.6,5.8);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:18});
  Object.assign(key.shadow,{bias:-.00025,normalBias:.015,radius:3.2,blurSamples:8});
  scene.add(key);

  // Shared contact point: knob center minus its radius equals the disc top.
  const rest=vectors(.22,1.48,.38);
  const raised=vectors(.28,1.81,.35);
  const contact=vectors(x,.512,z);
  const hand=vectors(0,0,0), elbowPoint=vectors(0,0,0);
  let started=null;
  button.disabled=false;
  function replay(){
    started=performance.now();
    button.disabled=true;
    status.textContent='Lift, contact, then settle.';
  }
  button.addEventListener('click',replay);
  replay();

  function frame(now) {
    const t=started===null ? 2.6 : Math.max(0,(now-started)/1000);
    const lift=ease(t,0,.58), press=ease(t,.58,1.14), release=ease(t,1.26,2.28);
    hand.copy(rest).lerp(raised,lift).lerp(contact,press).lerp(rest,release);
    elbowPoint.set(-.17,1.41+.24*(lift-press)+.07*release,.02);
    const impact=t-1.14;
    const amp=reduced.matches ? .32 : 1;
    hinge.rotation.z=impact>0 ? -.20*Math.sin(impact*22)*Math.exp(-impact*5.1)*amp : 0;
    elbow.position.copy(elbowPoint);
    knob.position.copy(hand);
    link(upper,shoulder,elbowPoint);
    link(fore,elbowPoint,hand);
    if(t>2.35 && started!==null){
      started=null;
      button.disabled=false;
      status.textContent='At rest. Replay to inspect the point of contact.';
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
