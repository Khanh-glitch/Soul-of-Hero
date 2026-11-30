/** Fast building: plans, the "wall it in" and "roof it" shortcuts, and the house templates. */
import {afterAll,describe,it,expect} from 'vitest';
import {TILE,T,WW,type GameState} from '../src/game/core';
import {newGame,dispatch,addItem,countItem,markDirty,roofRoom} from '../src/game/engine';
import {checkPlan,normalizePlan,rectPlan,linePlan,enclosePlan,roofPatchPlan,planCost,type PlanPiece} from '../src/game/build-plan';
import {HOUSE_TEMPLATES,parseTemplate,rotateShape,templatePlan,templateShape} from '../src/game/build-templates';
import {edgeAt} from '../src/game/edges';
import {getWorld,setActiveLayout} from '../src/game/world';

const T0=Date.UTC(2026,10,29,9);let serial=0;
const act=(g:GameState,type:string,p:object={})=>dispatch(g,{id:'bp-'+ ++serial,type,...p},Math.max(T0,g.run?.clock.lastSimAt??T0));
function setup(stock=true){
  setActiveLayout('shipping');
  const g=newGame();expect(act(g,'startRun',{character:'male',region:0,seed:98}).ok).toBe(true);
  const r=g.run!,w=getWorld(),avoid=w.accessCorridors?.mask;r.creatures=[];
  let xx=0,yy=0;
  outer:for(let y=14;y<180;y++)for(let x=14;x<180;x++){
    let ok=true;
    for(let dy=-9;dy<=9;dy++)for(let dx=-9;dx<=9;dx++){const i=(y+dy)*WW+x+dx;if(w.economyMap.protected[i]||avoid?.[i]||(w.enforceMasks&&!w.economyMap.buildable[i]))ok=false;}
    if(ok){xx=x;yy=y;break outer;}
  }
  expect(xx).toBeGreaterThan(0);
  for(let dy=-10;dy<=10;dy++)for(let dx=-10;dx<=10;dx++){const i=(yy+dy)*WW+xx+dx;r.terrain[i]={t:T.GRASS};if(w.sourceV3[i])r.sources[i]={stock:0,hp:0};}
  r.player.x=xx*TILE+8;r.player.y=yy*TILE+8;markDirty();
  if(stock){for(const s of r.custody.inv.slots.keys())r.custody.inv.slots[s]=null;for(const [k,n] of [['wood',60],['wood',60],['wood',60],['wood',60],['wood',60],['wood',60],['wood',60],['wood',60],['fiber',60],['fiber',60],['fiber',60],['fiber',60],['rope',20]] as const)addItem(r,'inv',k,n);}
  return {g,r,x:xx,y:yy};
}
/** What the build hammer does with a plan: send every piece that can be built now, until nothing more goes up.
 *  The player walks to wherever a piece is out of reach, as the blueprint asks. */
function raise(s:ReturnType<typeof setup>,plan:PlanPiece[]){
  let built=0;
  for(let pass=0;pass<400;pass++){
    const checks=checkPlan(s.g,plan);const next=checks.find(c=>c.state==='ok');
    if(next){expect(act(s.g,'build',{struct:next.type,tx:next.tx,ty:next.ty,side:next.side}).ok,JSON.stringify(next)).toBe(true);built++;continue;}
    const far=checks.find(c=>c.state==='far');if(!far)break;
    s.r.player.x=far.tx*TILE+8;s.r.player.y=far.ty*TILE+8;markDirty();
    const again=checkPlan(s.g,plan).find(c=>c.tx===far.tx&&c.ty===far.ty&&c.type===far.type&&c.side===far.side)!;
    if(again.state==='far'||again.state==='blocked'){ // standing on the border itself: step to the tile beside it
      s.r.player.x=far.tx*TILE+8+(far.side==='w'||far.side==='e'?-TILE:0);s.r.player.y=far.ty*TILE+8+(far.side==='n'||far.side==='s'?-TILE:0);markDirty();
    }
  }
  return built;
}
afterAll(()=>setActiveLayout('shipping'));

describe('plans',()=>{
  it('a dragged floor, then "wall it in", then "roof it" makes a shelter',()=>{
    const s=setup();
    expect(raise(s,rectPlan('floor_wood',s.x-1,s.y-1,s.x+1,s.y))).toBe(6);
    const walls=enclosePlan(s.r,'wall_edge_wood',s.x,s.y);expect(walls).toHaveLength(10);
    expect(raise(s,walls)).toBe(10);
    expect(enclosePlan(s.r,'wall_edge_wood',s.x,s.y)).toHaveLength(0);       // nothing left to wall
    const roofs=roofPatchPlan(s.r,'roof_thatch',s.x,s.y);expect(roofs).toHaveLength(6);
    expect(raise(s,roofs)).toBe(6);
    expect(roofRoom(s.r,s.x*TILE+8,s.y*TILE+8,true).enclosed).toBe(true);
  });
  it('a line of wall follows the border the drag began on',()=>{
    expect(linePlan('wall_edge_wood',{tx:5,ty:5,side:'n'},8,9).map(p=>`${p.tx},${p.ty}${p.side}`)).toEqual(['5,5n','6,5n','7,5n','8,5n']);
    expect(linePlan('wall_edge_wood',{tx:5,ty:5,side:'w'},8,3).map(p=>`${p.tx},${p.ty}${p.side}`)).toEqual(['5,3w','5,4w','5,5w']);
  });
  it('counts materials across the whole plan and says which pieces wait for a floor',()=>{
    const s=setup(false);for(const i of s.r.custody.inv.slots.keys())s.r.custody.inv.slots[i]=null;addItem(s.r,'inv','wood',13);
    const plan=normalizePlan([{type:'wall_edge_wood',tx:s.x,ty:s.y,side:'n'},...rectPlan('floor_wood',s.x,s.y,s.x+1,s.y),{type:'wall_edge_wood',tx:s.x+1,ty:s.y,side:'n'}]);
    expect(plan.map(p=>p.type)).toEqual(['floor_wood','floor_wood','wall_edge_wood','wall_edge_wood']);   // floors first
    const checks=checkPlan(s.g,plan);
    expect(checks.map(c=>c.state)).toEqual(['ok','ok','wait','short']);        // 4 + 4 + 5 = 13 wood; the second wall has none left
    expect(planCost(s.g,checks)).toEqual([['wood',18]]);
    expect(countItem(s.r,'inv','wood')).toBe(13);                              // checking spends nothing
  });
});

describe('house templates',()=>{
  it('every drawing is well formed',()=>{
    expect(HOUSE_TEMPLATES.length).toBeGreaterThanOrEqual(6);
    for(const t of HOUSE_TEMPLATES){
      const width=t.art[0].length;expect(width%2,t.id).toBe(1);expect(t.art.length%2,t.id).toBe(1);
      for(const row of t.art)expect(row.length,`${t.id}: ${row}`).toBe(width);
      const shape=parseTemplate(t);
      expect(shape.w*shape.h,t.id).toBeGreaterThanOrEqual(12);               // bigger than a 3x3 room
      expect(shape.edges.some(e=>e[3]==='door_edge_wood'||e[3]==='door_fence_wood'),t.id).toBe(true);
      // four quarter turns give the drawing back
      let turned=shape;for(let k=0;k<4;k++)turned=rotateShape(turned);
      const norm=(v:typeof shape)=>JSON.stringify([v.w,v.h,[...v.floors].sort(),[...v.roofs].sort(),[...v.edges].sort()]);
      expect(norm(turned),t.id).toBe(norm(shape));
      expect(templateShape(t.id,1)!.w).toBe(shape.h);
    }
  });
  for(const t of HOUSE_TEMPLATES)for(const turns of [0,1])it(`${t.id} (turn ${turns}) goes up whole; its roofed rooms are shelter`,()=>{
    const s=setup();for(let k=0;k<8;k++)addItem(s.r,'inv','wood',60);for(let k=0;k<4;k++)addItem(s.r,'inv','fiber',60);
    const plan=templatePlan(t.id,s.x,s.y,turns);
    raise(s,plan);
    const after=checkPlan(s.g,plan);
    expect(after.filter(c=>c.state!=='done').map(c=>`${c.type}@${c.tx-s.x},${c.ty-s.y}${c.side??''}:${c.state}:${c.reason}`)).toEqual([]);
    const shape=templateShape(t.id,turns)!,ox=s.x-(shape.w>>1),oy=s.y-(shape.h>>1);
    // every door in the drawing stands on its border
    for(const [x,y,side,type] of shape.edges)expect(edgeAt(s.r,ox+x,oy+y,side)?.type,`${x},${y}${side}`).toBe(type);
    if(['cabin','two_room','homestead','keep'].includes(t.id)){
      for(const [x,y] of shape.roofs)expect(roofRoom(s.r,(ox+x)*TILE+8,(oy+y)*TILE+8,true).enclosed,`${t.id} roof ${x},${y}`).toBe(true);
    }
  });
});
