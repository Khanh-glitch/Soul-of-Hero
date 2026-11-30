/** Placement rules 5 (play test 29/11/2026): about three times as much salvage along the roads, for new runs only. */
import {afterAll,describe,it,expect} from 'vitest';
import {newGame,dispatch} from '../src/game/engine';
import {getWindowWorld} from '../src/veyra05/window';
import {isIndustrialSalvage} from '../src/game/catalog';
import {setActiveLayout} from '../src/game/world';
import {validate} from '../src/game/persist';
import {sourceRulesOf} from '../src/game/core';

const TREES=new Set(['oak','pine','snowpine','palm','willow','deadtree']);
const census=(layout:string,rules:4|5)=>{const w=getWindowWorld(layout,rules).world;let road=0,salvage=0;for(let i=0;i<w.sourceV3.length;i++){if(w.economyMap.road[i])road++;if(isIndustrialSalvage(w.sourceV3[i]))salvage++;}return {w,road,salvage};};
afterAll(()=>setActiveLayout('shipping'));

describe('roadside salvage, placement rules 5',()=>{
  it('a new Veyra run is created under rules 5 and survives a save and a load',()=>{
    setActiveLayout('veyra05-world');const g=newGame();
    expect(dispatch(g,{id:'rs-1',type:'startRun',character:'male',region:0,seed:98} as any,Date.UTC(2026,10,29,9)).ok).toBe(true);
    expect(g.run!.sourceMap?.rules).toBe(5);expect(sourceRulesOf(g.run!.sourceMap)).toBe(5);
    const back=validate(JSON.parse(JSON.stringify(g)));expect(back).not.toBeNull();expect(back!.run!.sourceMap?.rules).toBe(5);
  });
  it('a run saved under rules 4 keeps rules 4',()=>{
    setActiveLayout('veyra05-world');const g=newGame();
    dispatch(g,{id:'rs-2',type:'startRun',character:'male',region:0,seed:98} as any,Date.UTC(2026,10,29,9));
    expect(sourceRulesOf({rules:4})).toBe(4);expect(sourceRulesOf({rules:3})).toBe(3);expect(sourceRulesOf(undefined)).toBe(3);
  });
  for(const layout of ['veyra05-hook','veyra05-world','veyra05-greywater'])it(`${layout}: about one pile for 12 road tiles, and nothing but timber gives way`,()=>{
    const old=census(layout,4),now=census(layout,5);
    expect(now.road).toBe(old.road);
    expect(old.road/old.salvage).toBeGreaterThan(30);                 // what the play test met
    const per=now.road/now.salvage;expect(per).toBeGreaterThan(9);expect(per).toBeLessThan(13.5);
    // every node of rules 4 that is neither a tree nor a pile still stands on its tile; a few trees give way, and a pile
    // of rules 4 may be withdrawn where a new pile two tiles away would close a passage with it
    let lostOther=0,lostTrees=0,trees=0,lostPiles=0;
    for(let i=0;i<old.w.sourceV3.length;i++){const a=old.w.sourceV3[i],b=now.w.sourceV3[i];if(!a||a===b)continue;if(TREES.has(a))lostTrees++;else if(isIndustrialSalvage(a))lostPiles++;else lostOther++;}
    for(const k of old.w.sourceV3)if(k&&TREES.has(k))trees++;
    expect(lostOther).toBe(0);expect(lostPiles).toBeLessThanOrEqual(2);
    expect(lostTrees/trees).toBeLessThan(0.03);
    // a pile never stands on a road, and no more piles touch each other than did under rules 4
    const W=200,touching=(w:typeof now.w)=>{let n=0;for(let i=0;i<w.sourceV3.length;i++){if(!isIndustrialSalvage(w.sourceV3[i]))continue;expect(w.economyMap.road[i]).toBeFalsy();
      const x=i%W,y=(i/W)|0;for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<W&&ny<W&&isIndustrialSalvage(w.sourceV3[ny*W+nx]))n++;}}return n;};
    expect(touching(now.w)).toBeLessThanOrEqual(touching(old.w));
  });
});
