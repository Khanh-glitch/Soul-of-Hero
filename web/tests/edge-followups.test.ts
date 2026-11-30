/** Play test 29/11/2026, round 2, the remaining rules: a roof goes up from outside the walls, a survivor is stopped by a
 *  thin piece, a blueprint keeps its place when the Veyra window moves, and each Elder stone has its own icon. */
import {afterAll,describe,it,expect} from 'vitest';
import {TILE,T,WW,WH,type GameState} from '../src/game/core';
import {ITEMS} from '../src/game/catalog';
import {newGame,dispatch,addItem,markDirty,buildReason,roofRoom,isSheltered} from '../src/game/engine';
import {outlineEdges,edgeBlocksStep} from '../src/game/edges';
import {humanNavigation,type HumanWaypoint} from '../src/game/human-navigation';
import type {HumanRecord} from '../src/game/humanworld';
import {shiftPlan} from '../src/ui/build-hammer';
import {drawBespokeIcon} from '../src/game/core-art';
import {getWorld,setActiveLayout} from '../src/game/world';

const T0=Date.UTC(2026,10,29,9);let serial=0;
const act=(g:GameState,type:string,p:object={})=>dispatch(g,{id:'fol-'+ ++serial,type,...p},Math.max(T0,g.run?.clock.lastSimAt??T0));
/** A new run with the player on cleared grass where the map allows building. */
function setup(layout:string,seed:number){
  setActiveLayout(layout as never);
  const g=newGame();expect(act(g,'startRun',{character:'male',region:0,seed}).ok).toBe(true);
  const r=g.run!,w=getWorld(),avoid=w.accessCorridors?.mask;r.creatures=[];
  let xx=0,yy=0;
  outer:for(let y=12;y<185;y++)for(let x=12;x<185;x++){
    let ok=true;
    for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const i=(y+dy)*WW+x+dx;if(w.economyMap.protected[i]||avoid?.[i]||(w.enforceMasks&&!w.economyMap.buildable[i])||[T.ROAD,T.BRIDGE].includes(w.tiles[i] as never))ok=false;}
    if(ok){xx=x;yy=y;break outer;}
  }
  expect(xx).toBeGreaterThan(0);
  for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const i=(yy+dy)*WW+xx+dx;r.terrain[i]={t:T.GRASS};if(w.sourceV3[i])r.sources[i]={stock:0,hp:0};}
  for(const e of Object.values(r.entities))if(Math.abs(e.x-(xx*TILE+8))<8*TILE&&Math.abs(e.y-(yy*TILE+8))<8*TILE)delete r.entities[e.id];
  r.player.x=xx*TILE+8;r.player.y=yy*TILE+8;markDirty();
  for(const [k,n] of [['wood',400],['fiber',200],['rope',20]] as const)addItem(r,'inv',k,n);
  const build=(type:string,dx:number,dy:number,side?:string)=>act(g,'build',{struct:type,tx:xx+dx,ty:yy+dy,side});
  return {g,r,x:xx,y:yy,build};
}
afterAll(()=>setActiveLayout('shipping'));

describe('a roof is laid from either side of the walls',()=>{
  it('a closed room is roofed by a player standing outside it; a floor inside it is still out of reach',()=>{
    const s=setup('shipping',98);const cells:number[]=[];
    // the room is the 2 x 2 block two tiles east of the start; it is walled from inside, then the player is put outside
    for(let dy=0;dy<2;dy++)for(let dx=2;dx<4;dx++){expect(s.build('floor_wood',dx,dy).ok).toBe(true);cells.push((s.y+dy)*WW+s.x+dx);}
    s.r.player.x=(s.x+3)*TILE;s.r.player.y=(s.y+1)*TILE;
    for(const e of outlineEdges(cells))expect(act(s.g,'build',{struct:'wall_edge_wood',tx:e.tx,ty:e.ty,side:e.side}).ok,`${e.tx},${e.ty}${e.side}`).toBe(true);
    s.r.player.x=s.x*TILE+8;s.r.player.y=s.y*TILE+8;markDirty();
    // the walls still stop the hand: a second floor layer or a device inside cannot be placed from here
    expect(buildReason(s.g,'campfire',s.x+3,s.y)).toBe('A wall blocks access to that tile.');
    expect(isSheltered(s.r,(s.x+3)*TILE+8,s.y*TILE+8)).toBe(false);
    for(let dy=0;dy<2;dy++)for(let dx=2;dx<4;dx++)expect(s.build('roof_thatch',dx,dy).ok,`roof ${dx},${dy}`).toBe(true);
    const room=roofRoom(s.r,(s.x+3)*TILE+8,s.y*TILE+8,true);
    expect(room.enclosed).toBe(true);expect(room.cells.size).toBe(4);
    // still within arm's length only: the reach limit is unchanged
    expect(s.build('floor_wood',6,0).ok).toBe(false);
  });
});

describe('a survivor is stopped by a thin piece',()=>{
  it('the step across a border is legal until a fence stands on it, and legal again through an open gate',()=>{
    const s=setup('veyra05-world',98);const r=s.r,hw=r.humanWorld!;
    const o=r.sourceMap!.veyra!.originAu,ox=Math.round(o[0]/.5),oy=Math.round(o[1]/.5);
    const base=Object.values(hw.people).find(h=>h.floor===0)!;
    const h={...base,actorId:'fol-walker',gx:s.x+2+ox,gy:s.y+oy,floor:0,following:false,routeSearch:undefined} as HumanRecord;hw.people[h.actorId]=h;
    const east:HumanWaypoint={tx:h.gx+1,ty:h.gy,floor:0},south:HumanWaypoint={tx:h.gx,ty:h.gy+1,floor:0};
    expect(humanNavigation(r).legalEdge(h,east)).toBe(true);expect(humanNavigation(r).legalEdge(h,south)).toBe(true);
    // a fence on the east border of his tile
    expect(s.build('fence_edge_wood',2,0,'e').ok).toBe(true);
    expect(edgeBlocksStep(r,s.x+2,s.y,1,0)).toBe(true);
    let nav=humanNavigation(r);
    expect(nav.legalEdge(h,east)).toBe(false);expect(nav.legalEdge(h,south)).toBe(true);   // only that border is shut
    // he still gets to the tile behind the fence, by walking round its end
    // a route ends beside its target; with the fence between, "beside" on his own side no longer counts, so he walks
    // round the end of the fence instead of stopping where he stands
    const path=nav.route(h,east);
    expect(path).not.toBeNull();expect(path!.length).toBeGreaterThanOrEqual(2);
    const end=path![path!.length-1];
    expect(Math.abs(end.tx-east.tx)+Math.abs(end.ty-east.ty)).toBeLessThanOrEqual(1);
    expect([end.tx,end.ty]).not.toEqual([h.gx,h.gy]);
    expect(edgeBlocksStep(r,end.tx-ox,end.ty-oy,east.tx-end.tx,east.ty-end.ty)).toBe(false);
    // the fence becomes a gate: shut it stops him, open it lets him through
    expect(s.build('door_fence_wood',2,0,'e').ok).toBe(true);
    expect(humanNavigation(r).legalEdge(h,east)).toBe(false);
    const gate=Object.values(r.entities).find(e=>e.type==='door_fence_wood')!;gate.open=true;markDirty();
    nav=humanNavigation(r);expect(nav.legalEdge(h,east)).toBe(true);
  });
});

describe('a blueprint keeps its place in the world when the window moves',()=>{
  const plan=[{type:'floor_wood',tx:50,ty:60},{type:'wall_edge_wood',tx:50,ty:60,side:'n' as const},{type:'floor_wood',tx:3,ty:60}];
  it('the tile numbers move against the window; nothing else about a piece changes',()=>{
    expect(shiftPlan(plan,0,0,WW,WH)).toBe(plan);
    expect(shiftPlan(plan,-8,4,WW,WH)).toEqual([{type:'floor_wood',tx:58,ty:56},{type:'wall_edge_wood',tx:58,ty:56,side:'n'},{type:'floor_wood',tx:11,ty:56}]);
    expect(shiftPlan(shiftPlan(plan,-8,4,WW,WH),8,-4,WW,WH)).toEqual(plan);                // there and back again
  });
  it('a piece that leaves the window is dropped',()=>{
    expect(shiftPlan(plan,8,0,WW,WH)).toEqual([{type:'floor_wood',tx:42,ty:60},{type:'wall_edge_wood',tx:42,ty:60,side:'n'}]);
    expect(shiftPlan(plan,0,60,WW,WH)).toEqual([]);
    // the last tile a piece can stand on is WW - 2: one step further and the two pieces at tx 50 are gone
    expect(shiftPlan(plan,-(WW-52),0,WW,WH).map(p=>p.tx)).toEqual([WW-2,WW-2,WW-49]);
    expect(shiftPlan(plan,-(WW-51),0,WW,WH).map(p=>p.tx)).toEqual([WW-48]);
  });
});

describe('the six Elder stones',()=>{
  const KEYS=['stone_frost','stone_magma','stone_bog','stone_grove','stone_tide','stone_rust'];
  /** Paint an icon into a 16 x 16 grid of colours with a stand-in for the canvas. */
  function paint(key:string){
    const px:string[]=new Array(256).fill('');
    const g={fillStyle:'',fillRect(x:number,y:number,w:number,h:number){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(xx>=0&&yy>=0&&xx<16&&yy<16)px[yy*16+xx]=this.fillStyle;}};
    return {drawn:drawBespokeIcon(g as never,key),px};
  }
  it('are items, and each is drawn by its own art, not the shared relic diamond',()=>{
    for(const k of KEYS){expect(ITEMS[k],k).toBeTruthy();expect(paint(k).drawn,k).toBe(true);}
  });
  it('share one standing-stone outline',()=>{
    const shape=(k:string)=>paint(k).px.map(c=>c?'#':'.').join('');
    const cap=(s:string)=>s.slice(0,64),body=(s:string)=>s.slice(64);                       // rows 0-3 may carry snow or moss
    for(const k of KEYS)expect(body(shape(k)),k).toBe(body(shape(KEYS[0])));
    expect(shape(KEYS[0]).split('#').length-1).toBeGreaterThan(90);                        // a solid stone, not a few dots
    void cap;
  });
  it('differ in colour and in rune: no two stones can be mistaken for each other',()=>{
    const all=KEYS.map(k=>paint(k).px);
    for(let a=0;a<all.length;a++)for(let b=a+1;b<all.length;b++){
      let diff=0;for(let i=0;i<256;i++)if(all[a][i]!==all[b][i])diff++;
      expect(diff,`${KEYS[a]} vs ${KEYS[b]}`).toBeGreaterThan(80);                          // most of the icon differs
      // the bright pixels alone (the rune) are laid out differently too
      const bright=(px:string[])=>{const n=new Map<string,number>();for(const c of px)if(c)n.set(c,(n.get(c)??0)+1);const rare=[...n].sort((x,y)=>x[1]-y[1]).slice(0,2).map(x=>x[0]);return px.map(c=>rare.includes(c)?'1':'0').join('');};
      expect(bright(all[a])).not.toBe(bright(all[b]));
    }
  });
});
