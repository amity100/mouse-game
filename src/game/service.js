// One accident, two escape lines. All prop motion runs on distance along
// the aisle, so landing, impact, audio and retries share the same clock.
import * as THREE from 'three';
import { armIK, handAim } from '../world/acts18.js';
import { feastProp } from '../look/feast.js';
import { L } from '../world/layout.js';
import { Hazard } from './hazards.js';
import { clamp, lerp, smooth } from '../engine/util.js';
import { blob } from '../engine/textures.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const UP = V(0,1,0), palm = V(0,-1,0), inside = V(1,-0.14,0.25);
const PI = Math.PI;
export const SERVICE = { fork: 321.4, speed: 15, cut: 4.8, release: 300.8, tip: 295.5 };
const { fork, speed, tip, release } = SERVICE;
const phase = (s, a, b) => smooth((s-a)/(b-a));
// buildStory changes lane width before constructing the room.
const chairLane=4.76;
export const chairOffset = (s, x) => Math.max(0,x)*(chairLane/L.lane-1) * phase(s, 292, 314) * (1 - phase(s, 328, 344));

export function serviceAccident({ game, G, A, W, path, table, pivot, dishes, tray, bag, smash, sfx }) {
  const chair = feastProp('chair'), plate = feastProp('porcelain');
  const f = path.at(fork), end = W(fork,-L.lane*.5), edge = W(fork,chairLane);
  chair.position.copy(edge); chair.rotation.y = f.heading - PI/2;
  chair.scale.set(.94,1,.86);
  const shadow = () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({
      map:blob(0,1.4), color:0x3c1111, transparent:true, depthWrite:false,
    }));
    m.rotation.x = -PI / 2; G.add(m);
    return m;
  };
  const shade = shadow(), legs = shadow(), hand = shadow();
  legs.position.copy(edge); legs.position.y = .055; legs.scale.set(9,8,1); legs.material.opacity = .55;
  G.add(chair, plate, bag);
  const dropped=359, bagFrom=V(), bagEnd=W(dropped,L.lane*.5), bagShadow=shadow();
  const bagYaw=path.at(dropped).heading;
  bagShadow.scale.set(6,3,1);
  const hazards = [
    new Hazard({ type:'handbag', id:'handbag', kind:'lane', sHit:dropped, lanes:[0,1],
      marker:false, tele:1.02, zone:[1.35,1.3], fail:'trip' }),
    new Hazard({ type:'saucer', id:'saucer', kind:'low', sHit:fork, lanes:[-1,0], h:1.74,
      marker:false, tele:1.07, coilAt:.29, noTrail:true, zone:[1.42,1.56], fail:'trip' }),
    new Hazard({ type:'rail', id:'rail', kind:'high', sHit:fork, lanes:[1], marker:false, noTrail:true,
      tele:1.1, zone:[2.45,2.45], fail:'trip' }),
  ];
  // The platter slips from the waiter's free hand. The last part rolls
  // across the old table line and breaks before reaching the chair.
  const start = V(table.x-1.3,11.45,table.z+4.6);
  const origin = V(), target = V(), wrist = V(), fingers = V(), normal = V();
  const pivotZ = table.z+2.48, impact = Math.atan(10.9/(table.r-2.48));
  const swing = dt => {
    const t = clamp(dt/.69);
    return impact * (t*t*(.78+.22*t) - .048*Math.sin(PI*clamp((dt-.69)/.27)));
  };
  // World transforms are computed from the rest positions, never integrated.
  const rim = (out, x, y, z, angle) => out.set(x,y,z-pivotZ).applyAxisAngle(X, angle).add(Z);
  const X = V(1,0,0), Z = V(0,0,pivotZ);
  const angle0 = swing((release-tip)/speed);
  rim(origin,start.x,start.y,start.z+1.45,angle0);
  const duration = (fork-release)/speed, air = .62;
  const flight = Math.min(1,air/duration);
  const loose = dishes.map((m,i) => {
    const home = m.userData.home, when = .22+.052*i, theta=swing(when);
    const from=rim(V(),home.x,home.y,home.z+1.5,theta);
    const vel=V((i%2?1:-1)*(1.8+.5*i),-1-1.3*i,5.3+i*.59);
    const life=(vel.y+Math.sqrt(vel.y*vel.y+104*Math.max(0,from.y-.25)))/52;
    return { m,home,when,from,vel,life };
  });
  const platePoint = (s) => {
    const t=(s-release)/speed, u=t/duration;
    if(t<0) {
      rim(plate.position,start.x,start.y,start.z+1.45*phase(s,tip+1,release),swing((s-tip)/speed));
      plate.rotation.set(swing((s-tip)/speed),.26,0);
      return;
    }
    plate.position.lerpVectors(origin,end,u);
    // A shallow skipped landing with a fixed physical diameter.
    const tilt = .57+.075*Math.cos(Math.max(0,t-air)*19);
    const y = .22+1.93*Math.sin(tilt);
    if(u<flight) {
      const f=t/air;
      plate.position.y=lerp(origin.y,y,f)+10.2*f*(1-f);
    } else {
      const bounce=t-air;
      plate.position.y=y+.95*Math.abs(Math.sin(bounce*12))*Math.exp(-4.2*bounce);
    }
    plate.rotation.set(lerp(angle0,tilt,phase(t,0,air)), t*9.5, -.16*Math.sin(t*8), 'ZXY');
  };
  function reset() {
    pivot.position.set(table.x,0,pivotZ); pivot.quaternion.identity();
    for (const {m,home} of loose) {
      G.add(m); m.position.set(home.x,home.y,home.z); m.rotation.set(0,home.h,0);
      m.userData.broke=false; m.visible=true;
    }
    for (const m of [plate,shade,hand,tray,bag,bagShadow]) m.visible=false;
    chair.visible=legs.visible=true;
  }
  function frame(s,dt,clock,seen,rat) {
    const t=(s-tip)/speed, waiter=A.wDrop;
    const at = (key,when,fn) => {
      if (t<when || seen[key]) return;
      seen[key]=true; fn(t-when<.15 && dt>0);
    };
    // A chair scrapes back, the waiter takes a recovery step and catches
    // the edge with his left palm. An onlooker reacts only to the noise.
    at('stand',-1.03,()=>{
      A.sit1.act.pushBack(3.1,.37,{len:.76,back:1.25});
    });
    at('trip',-.61,live=>{
      waiter.act.goTo(table.x-7.7,table.z+5.8,14);
      if(live) sfx('clatter',.4);
    });
    at('flinch',.08,()=>A.sit2.act.startle());
    at('hit',.69,live=>{
      if(live) { sfx('tableCrash',1.16); game.director.shake(.26); game.fx.dust(table.x,.1,pivotZ+11,10,5); }
      A.stA.act.startle();
    });
    at('duck',1.06,()=>A.stC.act.startle());
    at('turn',1.4,()=>A.stB.act.startle());
    at('recover',1.88,()=>{ if(A.sit2.act.seated) A.sit2.act.standUp({len:1.02}); });
    const angle=swing(t);
    pivot.rotation.x=angle;
    const lean=phase(t,-.56,-.01)*(1-phase(t,.27,.92));
    waiter.act.update(dt,{target:rat,look:rat});
    const h=waiter.h, p=h.pose;
    p.bend+=lean*.59; p.twist-=lean*.17;
    p.y-=lean*.84; p.lLk+=lean*.44; p.lRk+=lean*.21;
    p.headP+=lean*.39; p.mouth=Math.max(lean,p.mouth);
    h.apply(dt);
    const hold=phase(t,-.56,-.04)*(1-phase(t,.21,.46));
    if(hold>0){
      rim(wrist,table.x-5.65,11.76,table.z+3.83,angle);
      fingers.copy(inside).normalize().applyAxisAngle(X,angle);
      normal.copy(palm).applyAxisAngle(X,angle);
      wrist.addScaledVector(fingers,-1.36);
      armIK(h,1,wrist,V(-.5,.4,-1),hold);
      handAim(h,1,fingers,normal,hold);
    }
    h.handPos(-1,tray.position); tray.position.y+=.37;
    tray.rotation.set(-.1-.38*lean,h.root.rotation.y,.16*lean);
    tray.visible=h.root.visible;
    h.handPos(1,target); hand.visible=hold>0;
    hand.position.set(target.x,11.18,target.z);
    hand.scale.set(4,3,1); hand.material.opacity=hold*.4*(1-phase(t,0,.22));
    loose.forEach(({m,home,when,from,vel,life},i)=>{
      const u=t-when;
      m.visible=u<life;
      if(u<0){
        rim(m.position,home.x,home.y,home.z+1.5*phase(t,when-.23,when),angle);
        m.rotation.set(angle,home.h,0);
      } else if (u<life) {
        m.position.copy(from).addScaledVector(vel,u); m.position.y-=26*u*u;
        m.rotation.set(swing(when)+u*(1.9+i),home.h+u*2,u*(i%2?1:-1)*2);
      } else if(!m.userData.broke) {
        m.userData.broke=true;
        if(u-life<.09 && dt>0) {
          target.copy(from).addScaledVector(vel,life);
          if(i===0 || i===2) smash(i===0?'plate':'glass',target);
          else game.fx.chunks(target.x,.2,target.z,3,[.93,.85,.72],3,.22);
        }
      }
    });
    plate.visible=shade.visible=s<fork+4;
    if(plate.visible){
      platePoint(s);
      shade.visible=s>release; shade.position.copy(plate.position); shade.position.y=.06;
      const k=1-phase(plate.position.y,1,9);
      shade.scale.set(4.8,4,1); shade.material.opacity=.14+.6*k;
    }
    at('china',(fork+4-tip)/speed,live=>{
      if(live){platePoint(fork+4);smash('plate',plate.position);}
    });
    if(s>=fork && !seen.escape) seen.escape=game.player.lane===1?'under':'over';
    for(const a of [A.stA,A.stB,A.stC,A.runL]){
      a.act.update(dt,{target:rat,look:rat});
    }
    // She flinches at the china breaking, catches her balance and drops
    // the bag across two lanes. Its landing never tracks the player.
    const lady=A.runL;
    at('flinchBag',2.09,()=>lady.act.startle());
    const fall=(s-dropped+19.5)/speed, u=clamp(fall/.64);
    if(fall<0 || !seen.releaseBag){
      lady.h.handPos(1,bagFrom);
      bagFrom.y=Math.max(3.3,bagFrom.y-3.57);
      if(fall>=0)seen.releaseBag=true;
    }
    bag.visible=s<dropped+9 && (fall>=0 || lady.h.root.visible);
    bag.position.lerpVectors(bagFrom,bagEnd,1-(1-u)**1.6);
    bag.position.y=bagFrom.y*(1-u*u)+Math.max(0,.35*Math.sin(21*(fall-.64)))*Math.exp(-7*Math.max(0,fall-.64))*Number(u===1);
    bag.rotation.set(-.15*Math.sin(PI*u),bagYaw+.5*(1-u),.17*Math.sin(2*PI*u));
    bagShadow.visible=bag.visible;
    bagShadow.position.copy(bag.position);bagShadow.position.y=.065;
    bagShadow.rotation.z=bagYaw; bagShadow.material.opacity=.55/(1+bag.position.y*.46);
    at('flee',(dropped-18-tip)/speed,()=>{
      const pos=W(370,seen.escape==='under'?10:14);
      lady.act.face='travel'; lady.act.mode='panic'; lady.act.goTo(pos.x,pos.z,16);
    });
    at('leather',(dropped-19.5-tip)/speed+.64,live=>{
      if(live){ sfx('thud',.72); game.fx.dust(bagEnd.x,.1,bagEnd.z,6,3); }
    });
    chair.visible=legs.visible=s<fork+5.3;
  }
  return { reset, frame, hazards, chair, plate };
}
