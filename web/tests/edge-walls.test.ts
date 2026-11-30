/** Thin walls on tile borders (Creator ruling 29/11/2026): the engine rules. */
import {afterAll,describe,it,expect} from 'vitest';
import {TILE,T,WW,type GameState} from '../src/game/core';
import {STRUCTS} from '../src/game/catalog';
import {newGame,dispatch,addItem,countItem,buildReason,markDirty,blockedAt,clearWallLine,clearPhysicalLine,isSheltered,roofRoom,destroyStructure} from '../src/game/engine';
import {edgeAt,edgeBlocksStep,edgeSolidPoint,edgeBoxHit,outlineEdges,nearestEdge} from '../src/game/edges';
import {solidFor} from '../src/game/core-sites';
import {getWorld,setActiveLayout} from '../src/game/world';
import {serializeSnapshot,validate} from '../src/game/persist';

const T0=Date.UTC(2026,10,29,9);let serial=0;
const act=(g:GameState,type:string,p:object={})=>dispatch(g,{id:'edge-'+ ++serial,type,...p},Math.max(T0,g.run?.clock.lastSimAt??T0));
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
  expect(xx).toBeGreaterThan(0);
  for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const i=(yy+dy)*WW+xx+dx;r.terrain[i]={t:T.GRASS};if(w.sourceV3[i])r.sources[i]={stock:0,hp:0};}
  r.player.x=xx*TILE+8;r.player.y=yy*TILE+8;markDirty();
  for(const [k,n] of [['wood',400],['stone',200],['fiber',200],['rope',20],['iron_ingot',40]] as const)addItem(r,'inv',k,n);
  const build=(type:string,dx:number,dy:number,side?:string)=>act(g,'build',{struct:type,tx:xx+dx,ty:yy+dy,side});
  return {g,r,x:xx,y:yy,build};
}
/** A w x h floor at (x, y), walled all round. */
function room(s:ReturnType<typeof setup>,w=2,h=2){
  const cells:number[]=[];
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){expect(s.build('floor_wood',dx,dy).ok).toBe(true);cells.push((s.y+dy)*WW+s.x+dx);}
  for(const e of outlineEdges(cells))expect(act(s.g,'build',{struct:'wall_edge_wood',tx:e.tx,ty:e.ty,side:e.side}).ok,`${e.tx},${e.ty}${e.side}`).toBe(true);
  return cells;
}
afterAll(()=>setActiveLayout('shipping'));

describe('edge pieces: placement',()=>{
  it('a wall needs a floor on one side; a fence does not',()=>{
    const s=setup();
    expect(buildReason(s.g,'wall_edge_wood',s.x,s.y,'n')).toMatch(/Lay a floor first/);
    expect(buildReason(s.g,'wall_edge_wood',s.x,s.y)).toMatch(/edge of a tile/);
    expect(s.build('fence_edge_wood',2,0,'n').ok).toBe(true);
    expect(s.build('floor_wood',0,0).ok).toBe(true);
    expect(s.build('wall_edge_wood',0,0,'n').ok).toBe(true);
    // the same border named from the tile above is the same piece
    expect(buildReason(s.g,'wall_edge_wood',s.x,s.y-1,'s')).toBe('Already built here.');
    expect(edgeAt(s.r,s.x,s.y-1,'s')).toBe(edgeAt(s.r,s.x,s.y,'n'));
    expect(s.build('wall_edge_wood',0,0,'e').ok).toBe(true);
    const e=edgeAt(s.r,s.x,s.y,'e')!;
    expect([e.tx,e.ty,e.edge,e.x,e.y]).toEqual([s.x+1,s.y,'w',(s.x+1)*TILE,s.y*TILE+8]);
  });
  it('a thin wall leaves both tiles free and stops a body only at the border',()=>{
    const s=setup();s.build('floor_wood',0,0);s.build('wall_edge_wood',0,0,'n');
    expect(blockedAt(s.r,s.x,s.y)).toBe(false);expect(blockedAt(s.r,s.x,s.y-1)).toBe(false);
    expect(edgeBlocksStep(s.r,s.x,s.y,0,-1)).toBe(true);expect(edgeBlocksStep(s.r,s.x,s.y-1,0,1)).toBe(true);
    expect(edgeBlocksStep(s.r,s.x,s.y,1,0)).toBe(false);
    const X=s.x*TILE+8,Y=s.y*TILE;
    expect(edgeSolidPoint(s.r,X,Y+1)).toBe(true);expect(edgeSolidPoint(s.r,X,Y-1)).toBe(true);
    expect(edgeSolidPoint(s.r,X,Y+2)).toBe(false);expect(edgeSolidPoint(s.r,X+16,Y)).toBe(false);
    expect(solidFor(s.r,X,Y+1,'player')).toBe(true);expect(solidFor(s.r,X,Y+8,'player')).toBe(false);
    // the 3 px end of the wall, between two corner probes
    expect(edgeBoxHit(s.r,s.x*TILE-9,Y-3,s.x*TILE-1,Y+3)).toBe(false);
    expect(edgeBoxHit(s.r,s.x*TILE-7,Y-3,s.x*TILE+1,Y+3)).toBe(true);
  });
  it('refuses to build a wall through the player',()=>{
    const s=setup();s.build('floor_wood',0,0);
    s.r.player.y=s.y*TILE+2;
    expect(buildReason(s.g,'wall_edge_wood',s.x,s.y,'n')).toBe('You are standing there.');
  });
  it('nearestEdge picks the border under the pointer',()=>{
    expect(nearestEdge(5*TILE+8,7*TILE+1)).toMatchObject({tx:5,ty:7,side:'n'});
    expect(nearestEdge(5*TILE+8,7*TILE+15)).toMatchObject({tx:5,ty:8,side:'n'});
    expect(nearestEdge(5*TILE+1,7*TILE+8)).toMatchObject({tx:5,ty:7,side:'w'});
    expect(nearestEdge(5*TILE+15,7*TILE+8)).toMatchObject({tx:6,ty:7,side:'w'});
  });
});

describe('edge pieces: rooms, doors, sight',()=>{
  it('floor + walls all round + roof is shelter, using the whole floor',()=>{
    const s=setup();const cells=room(s);
    const cx=s.x*TILE+8,cy=s.y*TILE+8;
    expect(isSheltered(s.r,cx,cy)).toBe(false);                    // no roof yet
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)expect(s.build('roof_thatch',dx,dy).ok).toBe(true);
    expect(roofRoom(s.r,cx,cy,true).enclosed).toBe(true);
    expect(roofRoom(s.r,cx,cy,true).cells.size).toBe(cells.length);   // all four floor tiles are room
    for(const i of cells)expect(blockedAt(s.r,i%WW,(i/WW)|0)).toBe(false);
  });
  it('a wall becomes a door for the difference in materials; an open door opens the room',()=>{
    const s=setup();room(s);for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)s.build('roof_thatch',dx,dy);
    const wood=countItem(s.r,'inv','wood'),rope=countItem(s.r,'inv','rope');
    const wall=edgeAt(s.r,s.x,s.y+1,'s')!,id=wall.id;wall.hp=80;
    const res=s.build('door_edge_wood',0,1,'s');expect(res.ok).toBe(true);
    const door=edgeAt(s.r,s.x,s.y+1,'s')!;
    expect(door.id).toBe(id);expect(door.type).toBe('door_edge_wood');expect(door.open).toBe(false);
    expect(door.hp).toBe(Math.floor(STRUCTS.door_edge_wood.hp*0.5));            // the same share of damage
    expect(wood-countItem(s.r,'inv','wood')).toBe(1);expect(rope-countItem(s.r,'inv','rope')).toBe(1);
    const cx=s.x*TILE+8,cy=s.y*TILE+8;
    expect(roofRoom(s.r,cx,cy,true).enclosed).toBe(true);
    expect(act(s.g,'door',{eid:door.id}).ok).toBe(true);
    expect(door.open).toBe(true);expect(edgeBlocksStep(s.r,s.x,s.y+1,0,1)).toBe(false);
    expect(roofRoom(s.r,cx,cy,true).enclosed).toBe(false);
    // and back to a wall: the extra wood and the rope come back
    s.r.player.x=s.x*TILE+8;s.r.player.y=s.y*TILE+8;
    expect(act(s.g,'door',{eid:door.id}).ok).toBe(true);
    expect(s.build('wall_edge_wood',0,1,'s').ok).toBe(true);
    expect(countItem(s.r,'inv','wood')).toBe(wood);expect(countItem(s.r,'inv','rope')).toBe(rope);
  });
  it('walls stop reach and sight; a window stops reach but not sight; the piece itself can be reached',()=>{
    const s=setup();room(s);
    const inside={x:s.x*TILE+8,y:s.y*TILE+8},outside={x:s.x*TILE+8,y:(s.y-2)*TILE+8};
    s.r.player.x=inside.x;s.r.player.y=inside.y;
    expect(clearPhysicalLine(s.r,inside,outside,true)).toBe(false);
    expect(clearWallLine(s.r,inside,outside)).toBe(false);
    expect(s.build('window_edge_wood',0,0,'n').ok).toBe(true);
    expect(clearPhysicalLine(s.r,inside,outside,true)).toBe(false);
    expect(clearWallLine(s.r,inside,outside)).toBe(true);
    const win=edgeAt(s.r,s.x,s.y,'n')!;
    expect(clearWallLine(s.r,outside,win)).toBe(true);expect(clearWallLine(s.r,inside,win)).toBe(true);
  });
  it('a fence never seals a room',()=>{
    const s=setup();
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){s.build('floor_wood',dx,dy);s.build('roof_thatch',dx,dy);}
    for(const e of outlineEdges([s.y*WW+s.x,s.y*WW+s.x+1,(s.y+1)*WW+s.x,(s.y+1)*WW+s.x+1]))act(s.g,'build',{struct:'fence_edge_wood',tx:e.tx,ty:e.ty,side:e.side});
    expect(edgeBlocksStep(s.r,s.x,s.y,0,-1)).toBe(true);
    expect(roofRoom(s.r,s.x*TILE+8,s.y*TILE+8,true).enclosed).toBe(false);
  });
});

describe('edge pieces: support, upgrade, save',()=>{
  it('a floor cannot be taken from under its walls; a destroyed floor takes them with it',()=>{
    const s=setup();s.build('floor_wood',0,0);s.build('wall_edge_wood',0,0,'n');
    const floor=Object.values(s.r.entities).find(e=>e.type==='floor_wood')!;
    const refused=act(s.g,'reclaim',{eid:floor.id});expect(refused.ok?'':refused.reason).toMatch(/Remove the walls/);
    s.r.player.x=(s.x-1)*TILE+8;s.r.player.y=(s.y-1)*TILE+8;
    expect(s.build('floor_wood',0,-1).ok).toBe(true);              // a second floor on the other side of the wall
    expect(act(s.g,'reclaim',{eid:floor.id}).ok).toBe(true);
    expect(edgeAt(s.r,s.x,s.y,'n')).toBeTruthy();
    // the last floor is smashed: the wall has nothing to stand on
    const last=Object.values(s.r.entities).find(e=>e.type==='floor_wood')!;
    destroyStructure(s.r,last,T0);
    expect(edgeAt(s.r,s.x,s.y,'n')).toBeUndefined();
  });
  it('wood -> stone -> iron needs the cabinet, keeps the share of damage',()=>{
    const s=setup();s.build('floor_wood',0,0);s.build('wall_edge_wood',0,0,'n');
    const wall=edgeAt(s.r,s.x,s.y,'n')!;
    expect(act(s.g,'upgradeStructure',{eid:wall.id}).ok).toBe(false);
    s.build('floor_wood',1,0);addItem(s.r,'inv','deploy_claim',1);
    expect(s.build('claim',1,0).ok).toBe(true);
    wall.hp=80;
    expect(act(s.g,'upgradeStructure',{eid:wall.id}).ok).toBe(true);
    expect(wall.type).toBe('wall_edge_stone');expect(wall.hp).toBe(190);
    expect(act(s.g,'upgradeStructure',{eid:wall.id}).ok).toBe(true);
    expect(wall.type).toBe('wall_edge_iron');expect(wall.edge).toBe('n');
    expect(act(s.g,'upgradeStructure',{eid:wall.id}).ok).toBe(false);
  });
  it('edge pieces survive a save and a load',()=>{
    const s=setup();room(s);s.build('door_edge_wood',0,1,'s');
    const back=validate(JSON.parse(JSON.stringify(s.g)));
    expect(back).toBeTruthy();
    const pieces=Object.values(back!.run!.entities).filter(e=>e.edge);
    expect(pieces).toHaveLength(8);
    expect(pieces.filter(e=>e.type==='door_edge_wood')).toHaveLength(1);
  });
});
