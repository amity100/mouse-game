import * as THREE from 'three';
import { feastProp } from '../look/feast.js';
import { prizes } from './runbook.js';
import { L } from '../world/layout.js';

// One copy in the scene. Place it along the same banked/offset path as the feet.
export function reserve(g,map) {
  const mesh=feastProp('riserva');
  mesh.visible=false;
  const sparkle=new THREE.Sprite(new THREE.SpriteMaterial({map,color:0xffee90,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false}));
  mesh.add(sparkle);
  sparkle.position.set(0,.75,0);
  g.scene.add(mesh);
  const f={};
  return c=>{
    mesh.visible=false;
    if(g.state!=='play'||!g.storyRules) return;
    const i=prizes.findIndex(p=>p.name===c.name);
    if(i<0 || (g.mask & (1<<i))) return;
    const p=prizes[i], d=p.s-c.s;
    if(d>46||d < -3) return;
    c.path.at(p.s,f);
    const x=p.lane*L.lane;
    const offset=x+(c.offset?.(p.s,x)??0);
    mesh.position.set(f.x+f.rx*offset,f.y+(f.bank||0)*x+p.y+.105*Math.sin(g.playTime*6),f.z+f.rz*offset);
    mesh.rotation.set(.14,g.playTime*2.8,-.12);
    sparkle.scale.setScalar(1.75+.65*Math.sin(g.playTime*10));
    mesh.visible=true;
    const pl=g.player;
    if(Math.abs(d)>1.12 || Math.abs(pl.x-x)>.83 || pl.y>1.6 || (p.duck&&!pl.sliding)) return;
    if(p.duck && c.hazards.some(h=>h.stumbled&&Math.abs(h.sHit-p.s)<1))return;
    g.mask |= 1<<i; mesh.visible=false;
    const v=mesh.position;
    g.fx.stars(v.x,v.y,v.z,12); g.fx.ring(v.x,f.y,v.z,3);
    g.audio?.sfx('cheese',12); g.ui.prize(g.mask,true);
    g.reward();
  };
}
