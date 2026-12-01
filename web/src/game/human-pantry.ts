import {ITEMS} from './catalog';
import {isAccessCard} from './final-item-set';
import type {Container,Stack} from './core';
import type {Community,HumanWorld} from './humanworld';
import { valuesOf } from './values';

/** Free one existing slot by moving a whole indistinguishable pantry lot.
 * Caller owns the physical unload transaction. Never retire a delivered UID:
 * it may be a receipt destination even if it is not a cargoLedger key. */
export function consolidatePantry(bin:Container,comm:Community,hw:HumanWorld){
  if(bin.slots.includes(null))return;
  const plain=(s:Stack|null):s is Stack=>!!s && !!ITEMS[s.key]?.food && ITEMS[s.key].max>1 &&
    Object.entries(s).every(([k,v])=>v===undefined||k==='uid'||k==='key'||k==='qty');
  const lots=bin.slots.filter(plain);
  const pairs=lots.flatMap(src=>lots.filter(dst=>src!==dst && src.key===dst.key && src.qty+dst.qty<=ITEMS[src.key].max).map(dst=>({src,dst})));
  if(!pairs.length)return;
  const locked=new Set(Object.keys(hw.robberyByUid??{}));
  for(const h of valuesOf(hw.people)){
    if(h.intent?.work?.itemUid)locked.add(h.intent.work.itemUid);
    for(const id of h.intent?.reserved??[])locked.add(id);
    for(const id of h.intent?.work?.patchLots??[])locked.add(id);
    for(const v of h.intent?.delivery?.cargo??[])locked.add(v.uid);
  }
  const retiredCandidates=new Set(pairs.filter(({src,dst})=>!locked.has(src.uid)&&!locked.has(dst.uid)).map(({src})=>src.uid));
  for(const [id,lines] of Object.entries(comm.cargoLedger??{})){
    retiredCandidates.delete(id);
    for(const line of lines){retiredCandidates.delete(line.intoUid);retiredCandidates.delete(line.fromUid);}
    if(!retiredCandidates.size)return;
  }
  const pair=pairs.find(({src,dst})=>retiredCandidates.has(src.uid)&&!locked.has(dst.uid));if(!pair)return;
  const {src,dst}=pair;dst.qty+=src.qty;bin.slots[bin.slots.indexOf(src)]=null;
  return {containerId:bin.id,fromUid:src.uid,intoUid:dst.uid,key:src.key,qty:src.qty};
}

/** Pour a delivered lot onto the stacks of the same item that already stand in the store.
 * Only for goods with no state of their own (nothing but item and count), and only when the
 * whole lot fits on those stacks: a lot is never split between a stack and a new slot.
 * Returns false and changes nothing otherwise; the caller then uses an empty slot as before. */
export function joinStoredStacks(bin:Container,lot:Stack,qty:number):boolean{
  const max=ITEMS[lot.key]?.max??1;if(max<=1||ITEMS[lot.key].dur||ITEMS[lot.key].charge||isAccessCard(lot.key))return false;
  const plain=(s:Stack|null):s is Stack=>!!s&&Object.entries(s).every(([k,v])=>v===undefined||k==='uid'||k==='key'||k==='qty');
  if(!plain(lot))return false;
  const hosts=bin.slots.filter((s):s is Stack=>plain(s)&&s.key===lot.key&&s.qty<max);
  if(hosts.reduce((n,s)=>n+max-s.qty,0)<qty)return false;
  let left=qty;for(const s of hosts){const m=Math.min(left,max-s.qty);s.qty+=m;left-=m;if(!left)break;}
  return true;
}
