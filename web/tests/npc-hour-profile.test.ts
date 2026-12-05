import {profileWorldWork} from '../src/game/world-work';
import {describe,it,expect} from 'vitest';
import {newGame,startRun} from '../src/game/engine';
import {settle} from '../src/game/sim';
import {setActiveLayout} from '../src/game/world';
import {HOUR} from '../src/game/core';
import {T0} from './helpers/g1b-kit';
// Real generated population + ordinary opening stock; no injected intent, item,
// Trust, removal or metabolic immunity. CPU timing is diagnostic, not matched FPS.
describe('bounded actual-world throughput',()=>{
 it.skipIf(!process.env.SOH_PROFILE_HOUR)('profiles cold and warm real hours with every generated actor retained and no replay on repeated timestamp',()=>{
  setActiveLayout('veyra05-greywater');const gs=newGame();expect(startRun(gs,'female',T0,null,7606,{tx:100,ty:100}).ok).toBe(true);
  const r=gs.run!,ids=Object.keys(r.humanWorld!.people),at=performance.now();
  const cold=profileWorldWork(()=>settle(gs,T0+HOUR,true));console.log(JSON.stringify({case:'wp2-hour-cold-profile',...cold}));
  const warm=profileWorldWork(()=>settle(gs,T0+2*HOUR,true));console.log(JSON.stringify({case:'wp2-hour-warm-profile',...warm}));
  console.log(JSON.stringify({case:'natural-population-h2',elapsedMs:performance.now()-at,actors:ids.length,needsAt:r.humanWorld!.lastNeedsAt,states:Object.values(r.humanWorld!.people).reduce((a,h)=>(a[h.state]=(a[h.state]??0)+1,a),{} as Record<string,number>)}));
  expect(Object.keys(r.humanWorld!.people)).toEqual(ids);
  expect(r.humanWorld!.lastNeedsAt).toBe(T0+2*HOUR);
  const snapshot=JSON.stringify(r.humanWorld);settle(gs,T0+2*HOUR,true);expect(JSON.stringify(r.humanWorld)).toBe(snapshot);
 },180000);
});
