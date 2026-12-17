import test from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../../src/game/player.js';
import { Hazard } from '../../src/game/hazards.js';
import { Quality } from '../../src/engine/quality.js';
import { L } from '../../src/world/layout.js';
import { contact, endCard, enterChapter, loadRun, WINDOW } from '../../src/game/runbook.js';

const storage=(t,raw)=>{
  let saved=raw;
  globalThis.localStorage={ getItem:()=>saved,setItem:(key,json)=>{saved=json;} };
  t.after(()=>{delete globalThis.localStorage;});
};
function run(){
  return { book:loadRun(), clip:{name:'climb'}, ranked:true, storyRules:true, clean:false,
    playTime:112, seed:35, close:5, cheese:133, fails:1, hits:2, mask:3 };
}
test('continue resumes the chapter with the same route and prize bits',t=>{
  storage(t,'not JSON');
  const g=run();
  assert.equal(g.book.save,null);
  enterChapter(g);
  const save=loadRun().save;
  assert.deepEqual(save,{clip:'climb',time:112,seed:35,close:5,cheese:133,fails:1,hits:2,mask:3});
  g.ranked=false; g.clip.name='lap';g.playTime=30;
  enterChapter(g);endCard(g);
  assert.deepEqual(loadRun().save,save);
  assert.equal(loadRun().best,0);
  g.ranked=true;g.playTime=140;
  const card=endCard(g);
  assert.ok(card.first && card.tryClean);
  assert.equal(card.count,2); assert.equal(card.missing,2);
  assert.equal(loadRun().save,null);
  g.clean=true;g.playTime=120; endCard(g);
  assert.equal(loadRun().best,140);
  assert.equal(loadRun().record,120);
  g.playTime=129;assert.equal(endCard(g).best,false);
});
test('unavailable storage leaves the current session playable',t=>{
  storage(t);
  globalThis.localStorage.getItem=globalThis.localStorage.setItem=()=>{throw new Error('disabled');};
  const g=run();enterChapter(g);
  assert.equal(g.book.save.mask,3);
  assert.equal(endCard(g).best,true);
});
test('a stumble clears its space only once, rewinds restore the hazard',()=>{
  const g={...run(), player:new Player(), mouse:{root:{position:{}},bump(){}}, fx:{dust(){}}, director:{shake(){}},ramp(){}};
  const h=new Hazard({kind:'lane',type:'handbag',sHit:359,lanes:[0,1]});
  h.reset(300,g);assert.equal(contact(g,h),true);assert.equal(g.player.lane,-1);
  assert.equal(h.passed,true);assert.equal(g.pressure,WINDOW);
  assert.equal(contact(g,h),false);
  h.reset(300,g);assert.equal(h.stumbled,false);assert.equal(h.passed,false);
  g.pressure=0; g.clean=true; assert.equal(contact(g,h),false);
  g.clean=false;g.clip.name='leap';assert.equal(contact(g,h),false);
});
test('a single rooftop leap has one takeoff and one landing at 30, 60 and 120 Hz',()=>{
  for (const hz of [30,60,120]) {
    const p=new Player(),events=[];
    p.on(type=>events.push(type)); p.input('up'); p.update(1/hz); p.setJumpArc(2);
    for(let i=1;i<2*hz-1;i++) p.update(1/hz);
    assert.ok(p.air);p.update(1/hz);p.update(1/hz);
    assert.deepEqual(events,['jump','land']);
  }
});
test('the two sides of the same obstacle require opposite moves',async()=>{
  const {chairOffset, SERVICE}=await import('../../src/game/service.js');
  const p=new Player(),top=new Hazard({kind:'low',lanes:[-1,0],h:1.74});
  const rail=new Hazard({kind:'high',lanes:[1]});
  for (const lane of [-1,0,1]){
    p.reset(lane);
    assert.ok(top.hits(p,true)||rail.hits(p,true));
    p.input(lane===1?'down':'up');p.update(.26);
    assert.ok(!top.hits(p,true)&&!rail.hits(p,true));
  }
  for(const lane of [L.lane,3]){
    const width=L.lane;
    try {
      L.lane=lane;
      assert.ok(Math.abs(lane+chairOffset(SERVICE.fork,lane)-4.76)<.01);
    } finally { L.lane=width; }
  }
  assert.equal(chairOffset(286,L.lane),0); assert.equal(chairOffset(346,L.lane),0);
});
test('sustained headroom restores quality without overshooting initial settings',t=>{
  globalThis.window={devicePixelRatio:2,innerWidth:390,innerHeight:850};
  globalThis.matchMedia=()=>({matches:false});
  t.after(()=>{delete globalThis.window;delete globalThis.matchMedia;});
  const q=new Quality({configure(){},setSize(){}});
  const before={...q.s};
  for(let i=0;i<520;i++)q.tick(1/25);
  assert.ok(q.pr<1 && !q.s.bloom);
  for(let i=0;i<13000;i++)q.tick(1/60);
  assert.equal(q.level,0);assert.deepEqual(q.s,before); assert.equal(q.pr,2);
  q.locked=true;
  for(let i=0;i<200;i++)q.tick(1/25);
  assert.equal(q.level,0);
});
