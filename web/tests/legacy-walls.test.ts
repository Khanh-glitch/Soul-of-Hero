/** Old saves: block walls become thin walls on load (Creator ruling 29/11/2026, second round). */
import {afterAll,describe,it,expect} from 'vitest';
import {TILE,T,WW,type GameState} from '../src/game/core';
import {newGame,dispatch,addItem,markDirty,roofRoom,blockedAt} from '../src/game/engine';
import {edgeAt,edgeBlocksStep} from '../src/game/edges';
import {convertLegacyKit,BUILD_KIT_VERSION} from '../src/game/legacy-walls';
import {getWorld,setActiveLayout} from '../src/game/world';
import {validate} from '../src/game/persist';

const T0=Date.UTC(2026,10,29,9);let serial=0;
const act=(g:GameState,type:string,p:object={})=>dispatch(g,{id:'lw-'+ ++serial,type,...p},Math.max(T0,g.run?.clock.lastSimAt??T0));
function setup(){
  setActiveLayout('shipping');
  const g=newGame();expect(act(g,'startRun',{character:'male',region:0,seed:98}).ok).toBe(true);
  const r=g.run!,w=getWorld(),avoid=w.accessCorridors?.mask;r.creatures=[];
  let xx=0,yy=0;
  outer:for(let y=10;y<185;y++)for(let x=10;x<185;x++){
    let ok=true;
    for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){const i=(y+dy)*WW+x+dx;if(w.economyMap.protected[i]||avoid?.[i]||(w.enforceMasks&&!w.economyMap.buildable[i]))ok=false;}
    if(ok){xx=x;yy=y;break outer;}
  }
  for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const i=(yy+dy)*WW+xx+dx;r.terrain[i]={t:T.GRASS};if(w.sourceV3[i])r.sources[i]={stock:0,hp:0};}
  markDirty();
  /** Put an old block piece straight into the run, as an old save holds it. */
  const put=(type:string,dx:number,dy:number,extra:object={})=>{const id='old'+ ++serial;r.entities[id]={id,kind:'struct',type,tx:xx+dx,ty:yy+dy,x:(xx+dx)*TILE+8,y:(yy+dy)*TILE+8,hp:80,maxHp:160,born:T0,...extra} as any;return r.entities[id];};
  return {g,r,x:xx,y:yy,put};
}
afterAll(()=>setActiveLayout('shipping'));
const tableOf=(rows:[string,number,number,object?][])=>{const t:Record<string,any>={};rows.forEach(([type,tx,ty,extra],i)=>{t['o'+i]={id:'o'+i,kind:'struct',type,tx,ty,x:tx*TILE+8,y:ty*TILE+8,hp:160,maxHp:160,...extra};});return t;};
const edgesOf=(t:Record<string,any>)=>Object.values(t).filter(e=>e.edge).map(e=>`${e.type}@${e.tx},${e.ty}${e.edge}`).sort();

describe('convertLegacyKit: geometry',()=>{
  it('a ring of block walls round a 2x2 room becomes walls on the room borders; corners go',()=>{
    const rows:[string,number,number][]=[];
    for(let x=10;x<=13;x++){rows.push(['wall_wood',x,10]);rows.push(['wall_wood',x,13]);}
    for(let y=11;y<=12;y++){rows.push(['wall_wood',10,y]);rows.push(['wall_wood',13,y]);}
    rows[1]=['door_wood',10,13];rows[3]=['door_wood',11,13];                 // (10,13) is a corner; (11,13) is a door on the south side
    const t=tableOf(rows);t.o3.open=true;let n=0;
    const changed=convertLegacyKit(t,()=>'n'+ ++n);
    expect(changed).toBe(12);
    expect(edgesOf(t)).toEqual([
      'door_edge_wood@11,13n','wall_edge_wood@11,11n','wall_edge_wood@11,11w','wall_edge_wood@11,12w',
      'wall_edge_wood@12,11n','wall_edge_wood@12,13n','wall_edge_wood@13,11w','wall_edge_wood@13,12w',
    ].sort());
    expect(Object.values(t).every(e=>e.edge)).toBe(true);                    // the four corner blocks are gone
    const door=Object.values(t).find(e=>e.type==='door_edge_wood')!;
    expect(door.open).toBe(true);expect([door.x,door.y]).toEqual([11*TILE+8,13*TILE]);
  });
  it('a lone east-west line stays a line; a north-south line too; a lone block becomes one piece',()=>{
    const t=tableOf([['wall_wood',5,5],['wall_wood',6,5],['wall_wood',7,5],['wall_stone',20,5],['wall_stone',20,6],['fence_wood',30,30]]);
    convertLegacyKit(t,()=>'x');
    expect(edgesOf(t)).toEqual(['fence_edge_wood@30,30n','wall_edge_stone@20,5w','wall_edge_stone@20,6w','wall_edge_wood@5,5n','wall_edge_wood@6,5n','wall_edge_wood@7,5n'].sort());
  });
  it('keeps the share of health, leaves other owners and non-wall pieces alone, drops open frames, renames silhouettes',()=>{
    const t=tableOf([['wall_wood',5,5,{hp:40}],['wall_wood',9,9,{owner:'camp-1'}],['wall_doorframe_wood',12,12],['roof_slope_thatch',14,14,{hp:80,maxHp:80}],['chest_small',16,16]]);
    convertLegacyKit(t,()=>'x');
    expect(t.o0).toMatchObject({type:'wall_edge_wood',hp:40,maxHp:160,edge:'n'});
    expect(t.o1).toMatchObject({type:'wall_wood',tx:9,ty:9});expect(t.o1.edge).toBeUndefined();
    expect(t.o2).toBeUndefined();
    expect(t.o3.type).toBe('roof_thatch');expect(t.o4.type).toBe('chest_small');
  });
  it('a fenced pen with a door keeps its inside; the door becomes a gate',()=>{
    const rows:[string,number,number][]=[];
    for(let x=10;x<=12;x++){rows.push(['fence_wood',x,10]);rows.push(['fence_wood',x,12]);}
    rows.push(['fence_wood',10,11]);rows.push(['door_wood',12,11]);
    const t=tableOf(rows);convertLegacyKit(t,()=>'x');
    expect(edgesOf(t)).toEqual(['door_fence_wood@12,11w','fence_edge_wood@11,11n','fence_edge_wood@11,11w','fence_edge_wood@11,12n'].sort());
  });
});

describe('old save -> thin walls, in the engine',()=>{
  it('a sheltered block house is still a sheltered house of the same size after load',()=>{
    const s=setup();
    for(let dx=-1;dx<=2;dx++)for(let dy=-1;dy<=2;dy++){
      const ring=dx===-1||dx===2||dy===-1||dy===2;
      if(ring)s.put(dx===0&&dy===2?'door_wood':'wall_wood',dx,dy,dx===0&&dy===2?{open:false,hp:140,maxHp:140}:{});
      else {s.put('floor_wood',dx,dy,{hp:120,maxHp:120});s.put('roof_thatch',dx,dy,{hp:80,maxHp:80});}
    }
    markDirty();
    const cx=s.x*TILE+8,cy=s.y*TILE+8;
    expect(roofRoom(s.r,cx,cy,true).enclosed).toBe(true);expect(roofRoom(s.r,cx,cy,true).cells.size).toBe(4);
    expect(blockedAt(s.r,s.x-1,s.y)).toBe(true);
    delete (s.r as any).buildKit;                                            // as written before the cutover
    const back=validate(JSON.parse(JSON.stringify(s.g)))!;expect(back).toBeTruthy();
    expect(back.run!.buildKit).toBe(BUILD_KIT_VERSION);expect(back.run!.migrated?.thinWalls).toBe(12);
    s.g.run=back.run;markDirty();const r=back.run!;
    expect(Object.values(r.entities).some(e=>['wall_wood','door_wood'].includes(e.type!))).toBe(false);
    expect(blockedAt(r,s.x-1,s.y)).toBe(false);                              // the block is gone from the tile
    expect(edgeBlocksStep(r,s.x,s.y,-1,0)).toBe(true);                       // and stands on the room's border
    expect(roofRoom(r,cx,cy,true).enclosed).toBe(true);expect(roofRoom(r,cx,cy,true).cells.size).toBe(4);
    const door=edgeAt(r,s.x,s.y+1,'s')!;expect(door.type).toBe('door_edge_wood');expect(door.hp).toBe(140);
    // loading it again changes nothing
    const again=validate(JSON.parse(JSON.stringify(s.g)))!;
    expect(Object.keys(again.run!.entities).sort()).toEqual(Object.keys(r.entities).sort());
    expect(again.run!.migrated?.thinWalls).toBe(12);
  });
  it('a run started today is stamped and keeps whatever it holds',()=>{
    const s=setup();expect(s.r.buildKit).toBe(BUILD_KIT_VERSION);
    s.put('wall_wood',0,0);
    const back=validate(JSON.parse(JSON.stringify(s.g)))!;
    expect(Object.values(back.run!.entities).some(e=>e.type==='wall_wood')).toBe(true);
  });
});
