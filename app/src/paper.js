// Paper models ported from the paper-world-design skill (assets/demo/paper-models.js, extracted from the Codex DICE World paper.js).
// Changes: import path -> "three"; extra exports; makeDie with hinged top pips added at the end.
import * as T from "three";

const materials = new Map();
export function material(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness:.94}));
  return materials.get(color);
}
export const white = 0xf7f5ed;
export const ivory = 0xe9e8de;
export const cut = 0xc7c7bc;
export const ink = 0x353b38;
export const dark = 0x515652;
export const pale = 0xd8d9cf;
export const plaza = {x:1.7,z:.72};
export const paperLeaves = [];

export function group(parent, x=0,y=0,z=0) {
  const item = new T.Group();
  item.position.set(x,y,z);
  parent.add(item);
  return item;
}
export function mesh(parent, geometry, color, x,y,z) {
  const item = new T.Mesh(geometry, material(color));
  item.position.set(x,y,z);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}
export function box(parent, w,h,d, color, x=0,y=0,z=0) {
  return mesh(parent,new T.BoxGeometry(w,h,d),color,x,y,z);
}
export function disk(parent, radius,height,color,x,y,z, sides=32) {
  return mesh(parent,new T.CylinderGeometry(radius,radius,height,sides),color,x,y,z);
}
export function sheet(parent, vertices, thickness, color, x,y,z, bevel=0) {
  const shape = new T.Shape();
  vertices.forEach(([a,b],i)=> i ? shape.lineTo(a,b) : shape.moveTo(a,b));
  shape.closePath();
  return mesh(parent,new T.ExtrudeGeometry(shape,{depth:thickness, bevelEnabled:bevel>0,
    bevelThickness:bevel, bevelSize:bevel, bevelSegments:1, steps:1}),color,x,y,z);
}
export function rod(parent, from, to, width, color) {
  const a=new T.Vector3(...from), b=new T.Vector3(...to), d=b.clone().sub(a);
  const item=box(parent,width,d.length(),width,color,...a.addScaledVector(d,.5));
  item.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  return item;
}
export function platform(parent, outline, top, height, color) {
  const item=sheet(parent,outline.map(([x,z])=>[x,-z]),height,color,0,top-height,0,.016);
  item.rotation.x=-Math.PI/2;
  return item;
}

export function house(parent,x,y,z,w,h,d,trim) {
  const home=group(parent,x,y,z);
  const eave=h, rise=w*.43, half=w/2;
  box(home,w+.13,.10,d+.13,cut,0,.05);
  sheet(home,[[-half,0],[half,0],[half,eave],[0,eave+rise],[-half,eave]],d,white,0,.1,-d/2);
  const slope=Math.atan2(rise,half);
  const roofWidth=Math.hypot(half,rise)+.18;
  for (const sign of [-1,1]) {
    const panel=group(home,sign*half*.52,eave+.1+rise*.48,0);
    panel.rotation.z=-sign*slope;
    box(panel,roofWidth,.085,d+.24,trim);
    box(panel,roofWidth,.019,d+.27,white,0,.051);
    for(let i=1;i<9;i++) {
      box(panel,roofWidth,.018,.019,cut,0,.066,(i/9-.5)*(d+.19));
    }
  }
  box(home,.11,.045,d+.28,white,0,eave+.1+rise+.06,0);
  const front=d/2+.015;
  box(home,w*.24,h*.59,.037,cut,-w*.2,h*.30+.09,front);
  box(home,w*.19,h*.53,.041,dark,-w*.2,h*.27+.086,front+.012);
  box(home,.037,.04,.033,ivory,-w*.15,h*.26+.04,front+.04);
  box(home,w*.26,.06,.22,ivory,-w*.2,.065,front+.053);
  const windowAt=(x,y,z,rotation=0)=>{
    const frame=group(home,x,y,z);
    frame.rotation.y=rotation;
    box(frame,.36,.40,.045,cut);
    box(frame,.29,.32,.055,dark,0,0,.012);
    box(frame,.025,.33,.03,white,0,0,.043);
    box(frame,.31,.027,.03,white,0,0,.043);
    box(frame,.40,.04,.095,white,0,-.2,.033);
  };
  windowAt(w*.23,h*.56,front);
  windowAt(0,h+.1+rise*.32,front);
  windowAt(half+.012,h*.63,-d*.21,Math.PI/2);
  windowAt(half+.012,h*.63,d*.22,Math.PI/2);
  const chimney=group(home,-w*.26,h+.11+rise*.58,-d*.23);
  box(chimney,.23,.49,.23,ivory,0,.20);
  box(chimney,.29,.07,.29,cut,0,.44);
}

export function tree(parent,x,y,z,size,phase) {
  const trunk=group(parent,x,y,z);
  trunk.scale.setScalar(size);
  disk(trunk,.24,.045,pale,0,.025,0,9);
  rod(trunk,[0,0,0],[0,1.29,0],.075,dark);
  const crown=group(trunk,0,.62,0);
  const leafMotion={item:crown,phase,amount:.057,impulse:0,lean:0};
  paperLeaves.push(leafMotion);
  const leaf=[[-.05,0],[-.45,.39],[-.72,.89],[-.61,1.26],[-.29,1.55],[0,1.72],[.34,1.55],[.61,1.27],[.71,.90],[.44,.40],[.05,0]];
  for(let i=0;i<3;i++) {
    const panel=group(crown,0,0,0);
    panel.rotation.y=i*Math.PI/3;
    const left=group(panel), right=group(panel);
    left.rotation.y=.17; right.rotation.y=-.17;
    sheet(left,leaf.slice(0,6).concat([[0,0]]),.028,i%2 ? pale : white,0,0,0,.006);
    sheet(right,[[0,0],...leaf.slice(5)],.028,i%2 ? white : ivory,0,0,0,.006);
    rod(panel,[0,.15,.045],[0,1.6,.045],.027,cut);
    for(const side of [-1,1]) {
      rod(panel,[0,.55,.042],[side*.51,1.1,-.025],.016,cut);
      rod(panel,[0,.94,.042],[side*.36,1.38,-.025],.014,cut);
    }
  }
  return leafMotion;
}

export function reed(parent,x,z,size,phase) {
  const sprout=group(parent,x,.04,z);
  sprout.scale.setScalar(size);
  paperLeaves.push({item:sprout,phase,amount:.15});
  for(let i=0;i<3;i++) {
    const leaf=sheet(sprout,[[0,0],[-.071,.19],[-.047,.38],[.058,.56],[.082,.35],[.062,.16]],.018,i%2?pale:white,0,0,0,.006);
    leaf.rotation.set(-.16+i*.18,i*1.52,-.42+i*.42);
  }
}
export function bench(parent,x,z,rotation) {
  const seat=group(parent,x,.03,z);
  seat.rotation.y=rotation;
  for(const end of [-1,1]) {
    box(seat,.086,.28,.32,dark,end*.39,.14);
    box(seat,.058,.45,.055,dark,end*.39,.28,-.18);
  }
  for(let i=0;i<3;i++) box(seat,1.03,.045,.095,ivory,0,.30,(i-1)*.104);
  box(seat,1.03,.114,.05,white,0,.47,-.17);
}

export function buildVillage(scene) {
  const town=group(scene);
  const base=[[-5.45,-2.68],[-4.68,-3.86],[-2.04,-4.51],[1.80,-4.53],[4.53,-3.65],[5.69,-2.01],
    [5.73,1.28],[4.83,3.42],[2.78,4.28],[-1.08,4.54],[-4.20,3.82],[-5.60,2.34],[-5.94,.45]];
  const layers=[0xd3d3ca,0xaaa9a0,0xe2e1d8,0xbab9ae,0xedece2,0xcac9bf];
  layers.forEach((color,i)=> {
    const factor=.969+i*.006;
    platform(town,base.map(([x,z])=>[x*factor,z*factor]),-.57+i*.088,.092,color);
  });
  platform(town,base,.015,.14,ivory);
  const terrace=[[-4.69,-2.38],[-4.06,-3.66],[-1.78,-4.08],[.72,-3.98],[1.20,-3.31],[.84,-1.68],[-.26,-.83],[-2.37,-.42],[-4.25,-.85]];
  platform(town,terrace,.26,.26,cut);
  platform(town,terrace,.34,.083,white);
  for(let i=0;i<4;i++) box(town,1.22,.081*(i+1),.24,ivory,-1.14,.0405*(i+1),-.24-i*.21);
  house(town,-2.8,.34,-2.42,1.68,1.68,1.38,pale);
  house(town,-.78,.34,-2.75,1.29,1.11,1.08,cut);
  house(town,2.67,.015,-2.72,1.24,1.32,1.1,pale);
  tree(town,-4.32,.34,-2.2,1.15,1);
  tree(town,.53,.34,-3.56,1.22,2.8);
  const trees=[
    tree(town,4.43,.015,-1.80,1.19,.6),
    tree(town,4.55,.015,1.98,.71,3.7),
    tree(town,-4.13,.015,1.31,.84,2.1),
  ];
  bench(town,-2.78,2.77,.16);
  const square=disk(town,1.20,.04,0xd2d4cc,plaza.x,.035,plaza.z,12);
  square.rotation.y=Math.PI/12;
  disk(town,1.105,.012,0xe7e7de,plaza.x,.059,plaza.z,12).rotation.y=Math.PI/12;
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    box(town,.038,.012,.105,0xa6aaa0,plaza.x+Math.sin(a)*.92,.069,plaza.z+Math.cos(a)*.92).rotation.y=a;
  }
  for(const [x,z,angle,amount] of [[-1.27,.76,.13,5],[-.32,2.56,1.3,5],[3,-1.32,-.3,4]]) {
    for(let i=0;i<amount;i++) {
      const p=box(town,.48+(i%2)*.07,.026,.32,i%2?white:pale,x+i*Math.sin(angle)*.43,.023,z+i*Math.cos(angle)*.43);
      p.rotation.y=angle+.08*(i%3);
    }
  }
  for(const [x,z,scale] of [[-4.35,2.22,1],[-3.6,3.2,.7],[-1.64,3.59,.8],[.3,3.84,.72],[3.1,3.22,.95],
    [4.15,2.72,.9],[4.91,-.69,.77],[-4.9,-.31,.72],[-3.82,.47,.65],[.62,-1.33,.62],[-.3,-3.86,.56]]) reed(town,x,z,scale,x+z);
  for(const [x,z] of [[-5.1,1.45],[-4.65,2.71],[-2.37,3.7],[1.62,3.78],[3.7,3],[4.69,.95],[4.63,-2.56],[-4.89,-1.79]]) {
    const stone=mesh(town,new T.DodecahedronGeometry(.13,0),white,x,.105,z);
    stone.scale.set(1.24,.68,.84);
    stone.rotation.y=x+z;
  }
  const pinwheel=group(town,3.75,0,-.13);
  rod(pinwheel,[0,.02,0],[0,.91,0],.05,dark);
  const wheel=group(pinwheel,0,.9,.03);
  wheel.rotation.y=.3;
  for(let i=0;i<4;i++) {
    const vane=group(wheel);
    vane.rotation.z=i*Math.PI/2;
    sheet(vane,[[0,0],[.25,.10],[.25,.28],[.08,.20]],.021,i%2?white:cut,0,0,0,.005).rotation.y=.3;
  }
  mesh(wheel,new T.SphereGeometry(.046,10,8),dark,0,0,.035);
  return {wheel,trees,base,terrace};
}

export function makeResident(scene, color, accent) {
  const root=group(scene);
  const rig=group(root);
  const body=mesh(rig,new T.DodecahedronGeometry(.236,0),color,0,.37,0);
  body.scale.set(.87,1.02,.68);
  const bib=box(rig,.139,.046,.031,accent,0,.50,.151);
  bib.rotation.x=-.14;
  const head=group(rig,0,.765,0);
  // A bevelled tube gives the head a front face, bevel planes and a visible reverse.
  const profile=[[-.20,-.233],[.20,-.233],[.255,-.144],[.255,.136],[.16,.233],[-.16,.233],[-.255,.136],[-.255,-.144]];
  sheet(head,profile,.29,white,0,0,-.155,.057);
  const eyes=[];
  for(const x of [-.098,.098]) {
    const eye=mesh(head,new T.SphereGeometry(.042,12,8),ink,x,.008,.192);
    eye.scale.set(.91,1.17,.25);
    eye.castShadow=false;
    eyes.push(eye);
  }
  const mouth=mesh(head,new T.SphereGeometry(.034,10,8),ink,0,-.099,.193);
  mouth.scale.set(1,.26,.24);
  mouth.castShadow=false;
  const legs=[], arms=[];
  for(const side of [-1,1]) {
    const hip=group(rig,side*.093,.228,0);
    box(hip,.091,.154,.102,color,0,-.070,0);
    box(hip,.122,.064,.15,ivory,0,-.18,.026);
    legs.push(hip);
    const shoulder=group(rig,side*.198,.452,0);
    const arm=box(shoulder,.085,.19,.103,color,0,-.08,.014);
    arm.rotation.z=side*.15;
    arms.push(shoulder);
  }
  return {root,rig,head,eyes,mouth,legs,arms};
}

export function makePetals(scene) {
  const petals=[];
  for(let i=0;i<6;i++) {
    const pivot=group(scene);
    const left=group(pivot),right=group(pivot);
    left.rotation.y=-.23;
    right.rotation.y=.23;
    sheet(left,[[0,0],[-.23,.25],[-.21,.65],[0,.94]],.029,white,0,0,0,.008);
    sheet(right,[[0,0],[0,.94],[.21,.65],[.23,.25]],.029,cut,0,0,0,.008);
    rod(pivot,[0,.08,.037],[0,.82,.037],.019,ivory);
    pivot.visible=false;
    petals.push(pivot);
  }
  return petals;
}

// ---- die (Claude addition): rounded paper cube like Codex makeDie, but built with `value` on top
// and the top pips as hinged flaps over dark holes (used by the "점이 문이 되다" event).
const PIPS = {
  1:[[.5,.5]], 2:[[.27,.27],[.73,.73]], 3:[[.27,.27],[.5,.5],[.73,.73]],
  4:[[.27,.27],[.73,.27],[.27,.73],[.73,.73]],
  5:[[.27,.27],[.73,.27],[.27,.73],[.73,.73],[.5,.5]],
  6:[[.27,.27],[.73,.27],[.27,.5],[.73,.5],[.27,.73],[.73,.73]],
};
const flapMat = new T.MeshStandardMaterial({color:ink, roughness:.94, side:T.DoubleSide});
const holeMat = new T.MeshStandardMaterial({color:0x1b1e1d, roughness:1});
export const DIE_SIZE = 1.47;
export function makeDie(parent, value) {
  const die = group(parent);
  const size = DIE_SIZE, half = size/2, a = half-.075, pr = .105;
  const cube = sheet(die,[[-a,-a],[a,-a],[a,a],[-a,a]],a*2,white,0,0,-a,.075);
  cube.castShadow = true;
  const sides = [[1,6],[2,5],[3,4]].filter(p=>!p.includes(value));
  const faces = [[[0,1,0],value],[[0,-1,0],7-value],[[1,0,0],sides[0][0]],[[-1,0,0],sides[0][1]],[[0,0,1],sides[1][0]],[[0,0,-1],sides[1][1]]];
  const hatch = [];
  for (const [axis,v] of faces) {
    const normal = new T.Vector3(...axis);
    const panel = group(die,...normal.clone().multiplyScalar(half+.003));
    panel.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
    for (const [u,w] of PIPS[v]) {
      const x=(u-.5)*size, y=(w-.5)*size;
      if (axis[1]===1) {
        const hole = new T.Mesh(new T.CircleGeometry(pr,32),holeMat); hole.position.set(x,y,.001); panel.add(hole);
        const pivot = group(panel,x,y-pr,.004);
        const flap = new T.Mesh(new T.CircleGeometry(pr*1.03,32),flapMat); flap.position.y = pr; pivot.add(flap);
        hatch.push({pivot,open:0,goal:0,panel,local:new T.Vector3(x,y,0)});
      } else {
        const pip = mesh(panel,new T.CircleGeometry(pr,32),ink,x,y,0); pip.castShadow = false;
      }
    }
  }
  return {die,half,hatch};
}
