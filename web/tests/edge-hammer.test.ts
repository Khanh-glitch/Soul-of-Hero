/** Thin pieces outside the engine core: the build hammer (ui/build-hammer.ts), pens, doors, vehicles. */
import {afterAll,describe,it,expect} from 'vitest';
import {TILE,T,WW,type GameState} from '../src/game/core';
import {STRUCTS} from '../src/game/catalog';
import {newGame,dispatch,addItem,markDirty,roofRoom,buildReason} from '../src/game/engine';
import {edgeAt,outlineEdges,edgePos} from '../src/game/edges';
import {inspectPenAt} from '../src/game/husbandry';
import {doorwayOccupied} from '../src/game/poi-access';
import {vehicleClear} from '../src/game/motorbike';
import {checkPlan} from '../src/game/build-plan';
import {templatePlan} from '../src/game/build-templates';
import {hammerPlan,raisePlan,pickPlaced,summarize,ghostsOf,isTemplateTool} from '../src/ui/build-hammer';
import {getWorld,setActiveLayout} from '../src/game/world';

const T0=Date.UTC(2026,10,29,9);let serial=0;
const act=(g:GameState,type:string,p:object={})=>dispatch(g,{id:'ham-'+ ++serial,type,...p},Math.max(T0,g.run?.clock.lastSimAt??T0));
function setup(){
  setActiveLayout('shipping');
  const g=newGame();expect(act(g,'startRun',{character:'male',region:0,seed:98}).ok).toBe(true);
  const r=g.run!,w=getWorld(),avoid=w.accessCorridors?.mask;r.creatures=[];
  let xx=0,yy=0;
  outer:for(let y=12;y<185;y++)for(let x=12;x<185;x++){
    let ok=true;
    for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const i=(y+dy)*WW+x+dx;if(w.economyMap.protected[i]||avoid?.[i]||(w.enforceMasks&&!w.economyMap.buildable[i]))ok=false;}
    if(ok){xx=x;yy=y;break outer;}
  }
  expect(xx).toBeGreaterThan(0);
  for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++){const i=(yy+dy)*WW+xx+dx;r.terrain[i]={t:T.GRASS};if(w.sourceV3[i])r.sources[i]={stock:0,hp:0};}
  r.player.x=xx*TILE+8;r.player.y=yy*TILE+8;markDirty();
  for(const [k,n] of [['wood',400],['stone',200],['fiber',200],['rope',20],['iron_ingot',40]] as const)addItem(r,'inv',k,n);
  const build=(type:string,dx:number,dy:number,side?:string)=>act(g,'build',{struct:type,tx:xx+dx,ty:yy+dy,side});
  const px=(dx:number,dy:number,ox=8,oy=8)=>({wx:(xx+dx)*TILE+ox,wy:(yy+dy)*TILE+oy});
  return {g,r,x:xx,y:yy,build,px};
}
afterAll(()=>setActiveLayout('shipping'));

describe('build hammer: pointer to plan',()=>{
  it('a floor click is one tile; a drag is the rectangle between the two corners',()=>{
    const s=setup();
    expect(hammerPlan(s.r,'floor_wood',false,0,s.px(0,0),null)).toEqual([{type:'floor_wood',tx:s.x,ty:s.y}]);
    const plan=hammerPlan(s.r,'floor_wood',false,0,s.px(2,1),s.px(0,0));
    expect(plan.length).toBe(6);expect(new Set(plan.map(p=>p.tx+','+p.ty)).size).toBe(6);
    expect(isTemplateTool('tpl:cabin')).toBe(true);expect(isTemplateTool('floor_wood')).toBe(false);
  });
  it('a wall click takes the border nearest the pointer; a drag runs a straight line of borders from it',()=>{
    const s=setup();
    expect(hammerPlan(s.r,'wall_edge_wood',false,0,s.px(0,0,8,1),null)).toEqual([{type:'wall_edge_wood',tx:s.x,ty:s.y,side:'n'}]);
    expect(hammerPlan(s.r,'wall_edge_wood',false,0,s.px(0,0,15,8),null)[0]).toEqual({type:'wall_edge_wood',tx:s.x+1,ty:s.y,side:'w'});   // the east border, named from its own tile
    const line=hammerPlan(s.r,'wall_edge_wood',false,0,s.px(3,0,8,1),s.px(0,0,8,1));
    expect(line.length).toBe(4);expect(line.every(p=>p.side==='n'&&p.ty===s.y)).toBe(true);
    expect(line.map(p=>p.tx).sort((a,b)=>a-b)).toEqual([s.x,s.x+1,s.x+2,s.x+3]);
  });
  it('"Wall it in" rings the floor under the pointer and skips borders that already carry a piece',()=>{
    const s=setup();for(let dx=0;dx<3;dx++)for(let dy=0;dy<2;dy++)expect(s.build('floor_wood',dx,dy).ok).toBe(true);
    expect(s.build('door_edge_wood',1,1,'s').ok).toBe(true);
    const ring=hammerPlan(s.r,'wall_edge_wood',true,0,s.px(1,0),null);
    expect(ring.length).toBe(9);                                              // outline of 3 x 2 is 10 borders, the door holds one
    expect(ring.some(p=>edgeAt(s.r,p.tx,p.ty,p.side!))).toBe(false);
    // dragged over bare ground it rings the rectangle (a fence pen)
    const pen=hammerPlan(s.r,'fence_edge_wood',true,0,s.px(6,5),s.px(4,4));
    expect(pen.length).toBe(10);
    // roof fill covers the whole floor
    expect(hammerPlan(s.r,'roof_thatch',true,0,s.px(0,0),null).length).toBe(6);
  });
  it('raisePlan puts up a whole template in passes: floors, then walls, then the roof',()=>{
    const s=setup(),plan=templatePlan('cabin',s.x-2,s.y-1,0);
    expect(plan.length).toBeGreaterThan(30);
    const before=summarize(checkPlan(s.g,plan));
    expect(before.ok).toBeGreaterThan(0);expect(before.wait).toBeGreaterThan(0);expect(before.blocked).toBe(0);
    expect(ghostsOf(checkPlan(s.g,plan)).some(g=>g.tone==='wait')).toBe(true);
    const res=raisePlan(s.g,plan,p=>act(s.g,'build',{struct:p.type,tx:p.tx,ty:p.ty,side:p.side}).ok);
    // only the borders the player stands against can wait; step out of the way and the rest goes up
    for(let guard=0;guard<4&&res.left.length;guard++){
      s.r.player.x=(s.x-4)*TILE+8;s.r.player.y=(s.y+guard-1)*TILE+8;markDirty();
      const again=raisePlan(s.g,res.left.map(c=>({type:c.type,tx:c.tx,ty:c.ty,side:c.side})),p=>act(s.g,'build',{struct:p.type,tx:p.tx,ty:p.ty,side:p.side}).ok);
      res.built+=again.built;res.left=again.left;res.refused.push(...again.refused);
    }
    expect(res.refused).toEqual([]);expect(res.left).toEqual([]);expect(res.built).toBe(plan.length);
    expect(checkPlan(s.g,plan).every(c=>c.state==='done')).toBe(true);
    const inside=plan.find(p=>p.type==='floor_wood')!;
    expect(roofRoom(s.r,inside.tx*TILE+8,inside.ty*TILE+8,true).enclosed).toBe(true);
  });
  it('the edit tools pick the thin piece under the pointer, otherwise the top piece of the tile',()=>{
    const s=setup();s.build('floor_wood',0,0);s.build('wall_edge_wood',0,0,'n');s.build('fence_edge_wood',3,0,'w');
    const wall=edgeAt(s.r,s.x,s.y,'n')!,floor=Object.values(s.r.entities).find(e=>e.type==='floor_wood')!;
    const top=s.px(0,0,8,2),mid=s.px(0,0,8,6);
    expect(pickPlaced(s.r,top.wx,top.wy,'auto',false)).toBe(wall);
    expect(pickPlaced(s.r,mid.wx,mid.wy,'auto',false)).toBe(floor);
    expect(pickPlaced(s.r,mid.wx,mid.wy,'edge',false)?.type).toMatch(/_edge_/);    // the edge layer always takes the nearest border
    expect(pickPlaced(s.r,top.wx,top.wy,'floor',false)).toBe(floor);
    // upgrade mode skips a piece with no higher tier (a fence) and falls through to what lies under it
    const f=s.px(3,0,1,8);
    expect(pickPlaced(s.r,f.wx,f.wy,'auto',false)?.type).toBe('fence_edge_wood');
    expect(pickPlaced(s.r,f.wx,f.wy,'auto',true)).toBeUndefined();
  });
});

describe('thin pieces and the rest of the game',()=>{
  it('fences with a closed gate make a pen; the open gate breaks it',()=>{
    const s=setup(),cells:number[]=[];
    for(let dy=2;dy<4;dy++)for(let dx=2;dx<5;dx++)cells.push((s.y+dy)*WW+s.x+dx);
    const ring=outlineEdges(cells);
    s.r.player.x=(s.x+3)*TILE+8;s.r.player.y=(s.y+3)*TILE;markDirty();
    ring.forEach((e,i)=>expect(act(s.g,'build',{struct:i===0?'door_fence_wood':'fence_edge_wood',tx:e.tx,ty:e.ty,side:e.side}).ok,`${e.tx},${e.ty}${e.side}`).toBe(true));
    const pen=inspectPenAt(s.r,s.x+3,s.y+2);
    expect(pen.enclosed).toBe(true);expect(pen.tiles.size).toBe(6);
    expect(inspectPenAt(s.r,s.x+7,s.y+2).enclosed).toBe(false);
    const gate=Object.values(s.r.entities).find(e=>e.type==='door_fence_wood')!;
    expect(act(s.g,'door',{eid:gate.id}).ok).toBe(true);expect(gate.open).toBe(true);
    expect(inspectPenAt(s.r,s.x+3,s.y+2).enclosed).toBe(false);
  });
  it('a thin door stays open only while a body stands in its strip, not beside it',()=>{
    const s=setup();s.build('floor_wood',0,0);s.build('door_edge_wood',0,0,'e');
    const door=edgeAt(s.r,s.x,s.y,'e')!,{x:dx,y:dy}=edgePos(door.tx!,door.ty!,door.edge!);
    expect([door.x,door.y]).toEqual([dx,dy]);
    s.r.player.x=dx;s.r.player.y=dy;expect(doorwayOccupied(s.r,door)).toBe(true);
    s.r.player.x=dx-8;expect(doorwayOccupied(s.r,door)).toBe(false);              // centre of the floor tile beside it
    s.r.player.x=dx+8;expect(doorwayOccupied(s.r,door)).toBe(false);
  });
  it('a motorbike is stopped by a closed thin piece and passes an open gate',()=>{
    const s=setup();
    // a west border anywhere on the map that a bike can cross and where a gate may stand
    let at:[number,number]|null=null;
    for(let ty=4;ty<194&&!at;ty++)for(let tx=4;tx<194&&!at;tx++){
      if(!vehicleClear(s.r,tx*TILE,ty*TILE+8)||!vehicleClear(s.r,tx*TILE-14,ty*TILE+8)||!vehicleClear(s.r,tx*TILE+14,ty*TILE+8))continue;
      s.r.player.x=tx*TILE+8;s.r.player.y=(ty+1)*TILE+8;markDirty();
      if(buildReason(s.g,'door_fence_wood',tx,ty,'w')===null)at=[tx-s.x,ty-s.y];
    }
    expect(at).not.toBeNull();const [dx,dy]=at!;
    expect(s.build('door_fence_wood',dx,dy,'w').ok).toBe(true);
    const gate=edgeAt(s.r,s.x+dx,s.y+dy,'w')!;
    expect(vehicleClear(s.r,gate.x,gate.y)).toBe(false);
    expect(vehicleClear(s.r,gate.x-14,gate.y)).toBe(true);                        // beside it the ground is still free
    expect(act(s.g,'door',{eid:gate.id}).ok).toBe(true);
    expect(vehicleClear(s.r,gate.x,gate.y)).toBe(true);
  });
  it('every piece of the kit has a cost, health and a description',()=>{
    for(const [k,d] of Object.entries(STRUCTS))if(d.layer==='edge'){expect(d.cost.length,k).toBeGreaterThan(0);expect(d.hp,k).toBeGreaterThan(0);expect(d.desc.length,k).toBeGreaterThan(20);expect(d.edge,k).toBeTruthy();}
  });
});
