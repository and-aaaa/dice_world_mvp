// Walkable-ground and obstacle helpers copied verbatim from the Codex DICE World space.js (read-only reference).
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const unit=(a,b)=>{
  const d=distance(a,b);
  return d>1e-6 ? {x:(b.x-a.x)/d,z:(b.z-a.z)/d} : {x:1,z:0};
};
export const offset=(from,direction,d)=>({x:from.x+direction.x*d,z:from.z+direction.z*d});
export const fixtures=[
  {id:'west-tree',kind:'tree',name:'서쪽 나무',x:-4.13,z:1.31,r:.28,tree:2},
  {id:'east-tree',kind:'tree',name:'동쪽 나무',x:4.43,z:-1.8,r:.32,tree:0},
  {id:'front-tree',kind:'tree',name:'앞쪽 나무',x:4.55,z:1.98,r:.26,tree:1},
  {id:'wheel',kind:'wheel',name:'바람개비',x:3.75,z:-.13,r:.23},
  {id:'bench',kind:'bench',name:'벤치',x:-2.78,z:2.77,r:.46},
  {id:'house',kind:'wall',name:'작은 집',x:2.67,z:-2.72,r:.92},
];
export const dieRadius=.79;

function signedMargin(p, outline) {
  // The outlines wind counterclockwise in x/z coordinates.
  return Math.min(...outline.map(([x,z],i)=>{
    const [nx,nz]=outline[(i+1)%outline.length];
    return ((nx-x)*(p.z-z)-(nz-z)*(p.x-x))/Math.hypot(nx-x,nz-z);
  }));
}

export function makeSpace(base,terrace) {
  function onGround(p,r=0) {
    return signedMargin(p,base)>=r && signedMargin(p,terrace)<-r;
  }
  function obstacle(p,r,objects,ignore) {
    return objects.find(o=>o.id!==ignore && distance(o,p)<r+o.r);
  }
  function allowed(p,r,objects,ignore) {
    return onGround(p,r) && !obstacle(p,r,objects,ignore);
  }
  function nearest(point,r,objects) {
    if(allowed(point,r,objects)) return point;
    for(let range=.18;range<=2.8;range+=.18) {
      for(let i=0;i<24;i++) {
        const a=i*Math.PI/12;
        const next={x:point.x+range*Math.cos(a),z:point.z+range*Math.sin(a)};
        if(allowed(next,r,objects)) return next;
      }
    }
    return null;
  }
  function lineClear(from,to,r,objects) {
    const steps=Math.max(1,Math.ceil(distance(from,to)/.11));
    for(let i=1;i<=steps;i++) {
      const p={x:from.x+(to.x-from.x)*i/steps,z:from.z+(to.z-from.z)*i/steps};
      if(!allowed(p,r,objects)) return false;
    }
    return true;
  }
  function waypoint(from,to,r,objects) {
    if(lineClear(from,to,r,objects)) return to;
    // Search one local turn to pass around an obstruction before reevaluating.
    const direction=unit(from,to);
    let best=null,bestScore=Infinity;
    for(const length of [.45,.9,1.35]) for(const angle of [0,.45,-.45,.9,-.9,1.4,-1.4,1.9,-1.9,2.4,-2.4,Math.PI]) {
      const a=Math.atan2(direction.z,direction.x)+angle;
      const point=offset(from,{x:Math.cos(a),z:Math.sin(a)},length);
      if(!lineClear(from,point,r,objects)) continue;
      const direct=lineClear(point,to,r,objects);
      const score=distance(point,to)+length*.15+(direct?0:1.5)-Math.abs(angle)*.07;
      if(score<bestScore) {best=point;bestScore=score;}
    }
    return best;
  }

  function destinationStep(from,to,r,objects) {
    if(lineClear(from,to,r,objects)) return to;
    const step=.33;
    const key=(x,z)=>`${x}:${z}`;
    const origin={x:0,z:0,p:from,cost:0,first:null,rank:distance(from,to)};
    const queue=[origin], best=new Map([[key(0,0),0]]);
    for(let expanded=0;queue.length && expanded<450;expanded++) {
      queue.sort((a,b)=>a.rank-b.rank);
      const node=queue.shift();
      if(node.first && lineClear(node.p,to,r,objects)) return node.first;
      for(const dx of [-1,0,1]) for(const dz of [-1,0,1]) {
        if(!dx && !dz) continue;
        const x=node.x+dx, z=node.z+dz;
        const cost=node.cost+Math.hypot(dx,dz)*step;
        const index=key(x,z);
        if(best.has(index) && best.get(index)<=cost) continue;
        const p={x:from.x+x*step,z:from.z+z*step};
        if(!allowed(p,r,objects) || !(lineClear(node.p,p,r,objects) ||
          node===origin && !allowed(from,r,objects))) continue;
        best.set(index,cost);
        queue.push({x,z,p,cost,first:node.first??p,rank:cost+distance(p,to)});
      }
    }
    return waypoint(from,to,r,objects);
  }
  return {onGround,obstacle,allowed,nearest,waypoint,destinationStep};
}
