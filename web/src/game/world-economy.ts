// Map -> Gameplay contract, placement rules v3. Arrays are row-major and immutable
// for a map revision. The map supplies semantics; this module never paints terrain,
// invents POIs or creates special/unique loot. All rates below are TUNABLE.
import { hash2 } from './core';
import { SOURCES, isIndustrialSalvage, isSalvageSource } from './catalog';

export type Biome = 'water'|'sand'|'grass'|'meadow'|'forest'|'marsh'|'hill'|'snow'|'ash'|'toxic'|'road'|'floor'|'wall'|'lava';
export interface EconomyMap {
  id: string; revision: number; seed: number; width: number; height: number; tileSize: number;
  origin?: { x: number; y: number };
  biome: readonly Biome[]; elevation: ArrayLike<number>; slope: ArrayLike<number>; moisture: ArrayLike<number>;
  temperature: ArrayLike<number>; freshwater: ArrayLike<number>; coast: ArrayLike<number>;
  walkable: ArrayLike<number>; buildable: ArrayLike<number>; cargoPassable: ArrayLike<number>;
  road: ArrayLike<number>; protected: ArrayLike<number>; industrial: ArrayLike<number>;
  starts: { id: string; x: number; y: number }[];
}
export interface EconomyPlacement { sources: (string|null)[]; errors: string[] }
const stableHash = (s:string) => { let h=2166136261; for (let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619); return h>>>0; };
// Accidental-change guard, not anti-tamper authentication.
export const sourceDigest = (sources: (string|null)[]) => stableHash(sources.map(x=>x||'-').join('|')).toString(16).padStart(8,'0');
const OFFSETS = [[1,0],[-1,0],[0,1],[0,-1]] as const;

export function validateEconomyMap(m: EconomyMap): string[] {
  const e:string[]=[]; if (!/^[a-z][a-z0-9_-]*$/.test(m.id||'')) e.push('stable map id required');
  if (!Number.isSafeInteger(m.revision)||m.revision<1 || !Number.isSafeInteger(m.seed)||m.seed<0) e.push('positive revision and nonnegative integer world seed required');
  if (!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<3||m.height<3||!Number.isFinite(m.tileSize)||m.tileSize<=0) return [...e,'invalid bounds/tile scale'];
  const n=m.width*m.height; if (!Number.isSafeInteger(n) || n>1_000_000) return [...e,'map exceeds supported cell count'];
  for(const k of ['biome','elevation','slope','moisture','temperature','freshwater','coast','walkable','buildable','cargoPassable','road','protected','industrial'] as const) if(!m[k]||m[k].length!==n) e.push(`${k} must have ${n} cells`);
  if (!e.length) {
    const biomes=new Set(['water','sand','grass','meadow','forest','marsh','hill','snow','ash','toxic','road','floor','wall','lava']);
    const flags=['freshwater','coast','walkable','buildable','cargoPassable','road','protected','industrial'] as const;
    for (let i=0;i<n;i++) {
      if(!biomes.has(m.biome[i])) {e.push(`unknown biome at cell ${i}`);break;}
      if(!Number.isFinite(m.elevation[i])||!Number.isFinite(m.slope[i])||m.slope[i]<0||(!Number.isFinite(m.moisture[i])||m.moisture[i]<0||m.moisture[i]>1||!Number.isFinite(m.temperature[i])||m.temperature[i]<0||m.temperature[i]>1)) {e.push(`invalid terrain or climate at cell ${i}`);break;}
      if((m.freshwater[i]!==0&&m.freshwater[i]!==1)||(m.coast[i]!==0&&m.coast[i]!==1)||(m.walkable[i]!==0&&m.walkable[i]!==1)||(m.buildable[i]!==0&&m.buildable[i]!==1)||(m.cargoPassable[i]!==0&&m.cargoPassable[i]!==1)||(m.road[i]!==0&&m.road[i]!==1)||(m.protected[i]!==0&&m.protected[i]!==1)||(m.industrial[i]!==0&&m.industrial[i]!==1)) {e.push(`invalid geographic mask at cell ${i}`);break;}
    }
  }
  if(!Array.isArray(m.starts)||!m.starts.length) e.push('at least one authored start required');
  else {const ids=new Set<string>(); for(const s of m.starts) {if(!s||!s.id||ids.has(s.id)||!Number.isInteger(s.x)||!Number.isInteger(s.y)||s.x<1||s.y<1||s.x>=m.width-1||s.y>=m.height-1) e.push(`invalid or duplicate start ${s?.id}`);if(s?.id)ids.add(s.id);}}
  return e;
}

/** Graph reachability is based on the map's physical walkable mask, not distance in a picture. */
export function reachable(m: EconomyMap, x:number,y:number, maxSteps=Infinity): Int32Array {
  const n=m.width*m.height, dist=new Int32Array(n).fill(-1); if(x<0||y<0||x>=m.width||y>=m.height) return dist;
  const start=y*m.width+x; if(!m.walkable[start]) return dist; const q=new Int32Array(n);let h=0,t=0;q[t++]=start;dist[start]=0;
  while(h<t){const i=q[h++],px=i%m.width,py=Math.floor(i/m.width); if(dist[i]>=maxSteps)continue;for(const [dx,dy] of OFFSETS){const nx=px+dx,ny=py+dy;if(nx<0||ny<0||nx>=m.width||ny>=m.height)continue;const j=ny*m.width+nx;if(dist[j]<0&&m.walkable[j]){dist[j]=dist[i]+1;q[t++]=j;}}}return dist;
}

/** Exact union of unlimited walkability floods from all authored starts. This
 * query does not need distances: enqueue each reachable cell ONCE, rather than
 * traversing the same component once per start. Blocked starts contribute none. */
export function reachableUnion(m:EconomyMap):Uint8Array {
  const n=m.width*m.height,seen=new Uint8Array(n),q=new Int32Array(n);let head=0,tail=0;
  for(const s of m.starts){if(s.x<0||s.y<0||s.x>=m.width||s.y>=m.height)continue;const i=s.y*m.width+s.x;if(m.walkable[i]&&!seen[i]){seen[i]=1;q[tail++]=i;}}
  while(head<tail){const i=q[head++],x=i%m.width,y=Math.floor(i/m.width);
    for(const [dx,dy]of OFFSETS){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=m.width||ny>=m.height)continue;const j=ny*m.width+nx;if(!seen[j]&&m.walkable[j]){seen[j]=1;q[tail++]=j;}}
  }
  return seen;
}

/** Source-placement proximity ONLY, never a walking route. The original7x7
 * stencil only used distances0..3; distances4..6 all rejected roadside salvage.
 * Propagate Manhattan distance through cells without inventing road access. */
export function placementRoadDistance(m:EconomyMap,reached:Uint8Array):Uint8Array {
  const n=m.width*m.height,dist=new Uint8Array(n).fill(99),q=new Int32Array(n);let head=0,tail=0;
  for(let i=0;i<n;i++)if(m.road[i]&&reached[i]&&m.cargoPassable[i]){dist[i]=0;q[tail++]=i;}
  while(head<tail){const i=q[head++];if(dist[i]>=3)continue;const x=i%m.width,y=Math.floor(i/m.width);
    for(const [dx,dy]of OFFSETS){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=m.width||ny>=m.height)continue;const j=ny*m.width+nx;if(dist[j]===99){dist[j]=dist[i]+1;q[tail++]=j;}}
  }
  return dist;
}

/** Stable independently keyed random streams, with explicit weighted competition per cell.
 * A source's presence does not depend on insertion order in the source catalog. */
/** G1A: roadside split of the legacy salvage share. Same cells win, only the archetype changes. */
export const G1A_ROADSIDE_WEIGHTS: readonly [string, number][] = [['road_salvage_bale', 60], ['road_relay_wreck', 25], ['road_fuel_rack', 15]];
export function pickWeighted(weights: readonly [string, number][], u: number): string {
  let total = 0; for (const [, w] of weights) total += w; let acc = 0;
  for (const [k, w] of weights) { acc += w / total; if (u < acc) return k; }
  return weights[weights.length - 1][0];
}
/** `rules` 3 = frozen legacy placement (byte-identical, pinned by every existing save's digest).
 *  `rules` 4 = G1A: the SAME keyed competition, but every cell won by `scrap`/`wreck` becomes one of
 *  the three industrial salvage archetypes (60/25/15, keyed by global coordinates). No density is added. */
/** Timber (the most abundant solid, tens of thousands of trees): the only natural solids a G1A salvage node may displace in the blocker competition. */
export const G1A_YIELDING_TREES: ReadonlySet<string> = new Set(['oak','pine','snowpine','palm','willow','deadtree']);
const rateTables=new Map<number,readonly (readonly [string,number,number])[]>();
const BIOME_RATE_INDEX:Record<Biome,number>={water:0,sand:1,grass:2,meadow:3,forest:4,marsh:5,hill:6,snow:7,ash:8,toxic:9,road:10,floor:11,wall:12,lava:13};
/** The exact legacy insertion order/rate arithmetic, compiled once per physical
 * biome/climate/road class. Hash key salts are immutable, not new RNG draws. */
function placementRates(biome:Biome,cold:boolean,warm:boolean,moist:number,nearRoad:boolean,industrial:boolean,coast:boolean){
 const signature=(BIOME_RATE_INDEX[biome]<<6)|(+cold)|(+warm<<1)|(+ (moist>.5)<<2)|(+nearRoad<<3)|(+industrial<<4)|(+coast<<5);
 const hit=rateTables.get(signature);if(hit)return hit;
  const rates:Record<string,number>={};
    if(biome==='forest'){rates[cold?'pine':'oak']=.28; rates.bush=.035;rates.grass=.045;rates.herb=.015;rates.rock=.012;}
    if(biome==='grass'){rates.oak=.045;rates.bush=.04;rates.grass=.075;rates.herb=.01;rates.rock=.02;}
    if(biome==='meadow'){rates.oak=.018;rates.bush=.055;rates.grass=.115;rates.rock=.02;}
    if(biome==='snow'){rates.snowpine=.12;rates.rock=.035;rates.crystal=.018;}
    if(biome==='hill'){rates.rock=.10;rates.iron=.065;rates.coalv=.027;if(cold)rates.crystal=.014;}
    if(biome==='sand'){if(warm && coast)rates.palm=.06;rates.rock=.012;if(coast)rates.salt_shale=.16;}
    if(biome==='marsh'){rates.willow=.06;rates.reed=moist>.5?.14:.07;rates.mushroom=.035;rates.herb=.014;}
    if(biome==='ash'){rates.sulfur=.035;rates.rock=.04;rates.deadtree=.02;rates.coalv=.018;}
    if(biome==='toxic'){rates.deadtree=.02;rates.iron=.008;}
    if(nearRoad){rates.scrap=.075;rates.wreck=.015;}
    if(industrial){rates.scrap=(rates.scrap||0)+.035;rates.wreck=(rates.wreck||0)+.012;}
 const out=Object.entries(rates).map(([key,p])=>[key,p,stableHash(key)] as const);rateTables.set(signature,out);return out;
}
/** Rules 5: the share of free roadside tiles that get an extra salvage pile. Tuned on the start region to about one pile
 *  for every 12 road tiles after the contest and the access check (see tests/roadside-salvage.test.ts). */
const ROADSIDE_EXTRA_RATE=.42;
export function compileEconomy(m: EconomyMap, rules: 3 | 4 | 5 = 3): EconomyPlacement {
  const errors=validateEconomyMap(m); const n=m.width*m.height; if(errors.length) return {sources:[],errors};
  for(const s of m.starts)if(!m.walkable[s.y*m.width+s.x])errors.push(`start ${s.id} is not walkable`);
  const reached=reachableUnion(m);
  const out:(string|null)[]=Array(n).fill(null), salt=stableHash(`${m.id}/${m.revision}/v3`) ^ m.seed;
  const roadDistances=placementRoadDistance(m,reached);
  const fromWreck=new Uint8Array(n); // G1A-R1: cells the legacy rules gave a (solid) Wreck, as opposed to (walk-over) Roadside Scrap
  for(let y=1;y<m.height-1;y++)for(let x=1;x<m.width-1;x++){
    const i=y*m.width+x, biome=m.biome[i]; if(!m.walkable[i]||!reached[i]||m.protected[i]||m.road[i]||['water','road','floor','wall','lava'].includes(biome)||m.slope[i]>.6)continue;
    const roadDist=roadDistances[i], cold=m.temperature[i]<.3, warm=m.temperature[i]>.55, moist=m.moisture[i];
    // All weights are per eligible tile; expected total is proportional to suitable area.
    const rates=placementRates(biome,cold,warm,moist,roadDist>=2&&roadDist<=3,!!m.industrial[i],!!m.coast[i]);
    let choice:string|null=null,best=Infinity;
    const gx=x+(m.origin?.x??0),gy=y+(m.origin?.y??0);
    for(const [key,p,keyHash] of rates){ const u=Math.max(hash2(gx,gy,salt ^ keyHash),1e-9);const score=-Math.log(u)/p;if(score<best){best=score;choice=key;} }
    if(best<1) out[i]=choice;
    if(rules>=4 && out[i]==='wreck') fromWreck[i]=1;
    if(rules>=4 && (out[i]==='scrap'||out[i]==='wreck')){
      // The new archetypes are solid: only stand them where all eight neighbours are open ground, so one can never plug a one-tile gap.
      let open=true; for(let dy=-1;dy<=1&&open;dy++)for(let dx=-1;dx<=1;dx++){ if(!m.walkable[(y+dy)*m.width+x+dx]||m.road[(y+dy)*m.width+x+dx]&&false){open=false;break;} }
      out[i]=open?pickWeighted(G1A_ROADSIDE_WEIGHTS,hash2(gx,gy,salt ^ 0x61a4)):null;
    }
  }
  // G1A-R1: a salvage node must never cost the map a mineral node (rock, ore, crystal ...). Legacy Roadside Scrap was not
  // solid and never competed; the solid trio does, and with its priority it evicted whatever stood beside it. So:
  //   * salvage standing where legacy had Scrap is withdrawn when it touches a mineral (the mineral was never contested);
  //   * salvage standing where legacy had a Wreck contests a touching mineral with the plain legacy priority, i.e. the same
  //     draw the Wreck had, so the outcome for the mineral is what it was before G1A.
  // Only timber, the most abundant node by far, always yields to salvage.
  const contested=new Uint8Array(n);
  // Rules 5 (play test 29/11/2026: one salvage pile for about 38 road tiles read as an empty road). More salvage along
  // the roads, added so that no mineral, plant or other node of rules 4 is lost: only on a free tile one to three tiles
  // from a road, only where all eight neighbours are open ground, never beside a solid node other than a tree, and
  // never beside another new pile. Like the salvage of rules 4 it keeps its tile against a tree beside it (timber is
  // the most abundant node; about one tree in a hundred gives way).
  if(rules===5){const add:number[]=[];
    for(let y=1;y<m.height-1;y++)for(let x=1;x<m.width-1;x++){
      const i=y*m.width+x,biome=m.biome[i];if(out[i]||!m.walkable[i]||!reached[i]||m.protected[i]||m.road[i]||['water','road','floor','wall','lava'].includes(biome)||m.slope[i]>.6)continue;
      const roadDist=roadDistances[i];if(!(roadDist>=1&&roadDist<=3))continue;
      const gx=x+(m.origin?.x??0),gy=y+(m.origin?.y??0);if(hash2(gx,gy,salt ^ 0x5c2a)>=ROADSIDE_EXTRA_RATE)continue;
      let open=true;for(let dy=-1;dy<=1&&open;dy++)for(let dx=-1;dx<=1;dx++){const j=(y+dy)*m.width+x+dx,k=out[j];if(!m.walkable[j]||(k&&SOURCES[k]?.block&&!G1A_YIELDING_TREES.has(k))){open=false;break;}}
      if(open)add.push(i);}
    // Two candidates that touch, corners included: the one with the lower draw stays. Which one is read first never matters.
    const draw=(i:number)=>hash2((i%m.width)+(m.origin?.x??0),Math.floor(i/m.width)+(m.origin?.y??0),salt ^ 0x5c2a),cand=new Uint8Array(n);for(const i of add)cand[i]=1;
    const keep=add.filter(i=>{for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const j=i+dy*m.width+dx;if(j!==i&&cand[j]&&(draw(j)<draw(i)||(draw(j)===draw(i)&&j<i)))return false;}return true;});
    for(const i of keep){out[i]=pickWeighted(G1A_ROADSIDE_WEIGHTS,hash2((i%m.width)+(m.origin?.x??0),Math.floor(i/m.width)+(m.origin?.y??0),salt ^ 0x61a4));}}
  if(rules>=4){const mineral=(k:string|null|undefined)=>!!k&&!isIndustrialSalvage(k)&&!!SOURCES[k]?.block&&!G1A_YIELDING_TREES.has(k);
    const drop:number[]=[];for(let i=0;i<n;i++){if(!isIndustrialSalvage(out[i]))continue;const x=i%m.width,y=Math.floor(i/m.width);
      if(!OFFSETS.some(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>=0&&ny>=0&&nx<m.width&&ny<m.height&&mineral(out[ny*m.width+nx]);}))continue;
      if(fromWreck[i])contested[i]=1;else drop.push(i);}
    for(const i of drop)out[i]=null;}
  // Blockers compete using a separate spatial priority, not scan order. This
  // prevents touching solid nodes from forming artificial one-tile walls.
  const blockers:number[]=[];for(let i=0;i<n;i++)if(out[i]&&SOURCES[out[i]!]?.block)blockers.push(i);
  const ox=m.origin?.x??0,oy=m.origin?.y??0;
  const priorities=new Float64Array(n);for(const a of blockers)priorities[a]=hash2(ox+(a%m.width),oy+Math.floor(a/m.width),salt ^ 0x275e)-(rules>=4&&isIndustrialSalvage(out[a])&&!contested[a]?1:0); // G1A: salvage keeps its cell, so the Parts share is not thinned away by neighbouring trees
  blockers.sort((a,b)=>priorities[a]-priorities[b]||a-b);
  const accepted=new Uint8Array(n);for(const i of blockers){const x=i%m.width,y=Math.floor(i/m.width);if(OFFSETS.some(([dx,dy])=>accepted[(y+dy)*m.width+x+dx]))out[i]=null;else accepted[i]=1;}
  // Remove candidates which became physically isolated by the combined source
  // layout. Never synthesize a fallback source or alter map geometry.
  const pass = new Uint8Array(n); for (let i=0;i<n;i++) pass[i] = +(!!m.walkable[i] && !(out[i] && SOURCES[out[i]!]?.block));
  const accessible=reachableUnion({...m,walkable:pass});
  for(let i=0;i<n;i++) if(out[i] && !accessible[i]) { const x=i%m.width,y=Math.floor(i/m.width); if(!OFFSETS.some(([dx,dy])=>x+dx>=0&&y+dy>=0&&x+dx<m.width&&y+dy<m.height&&accessible[(y+dy)*m.width+x+dx])) out[i]=null; }
  return {sources:out,errors};
}

/** Diagnostics are not a guarantee of balance or a permission to fill missing stock. */
export function diagnoseStarts(m: EconomyMap, sources:(string|null)[], steps=30): string[] {
  const errors=validateEconomyMap(m); if(errors.length||sources.length!==m.width*m.height) return [...errors,'source grid missing'];
  const pass=new Uint8Array(sources.length);for(let i=0;i<pass.length;i++)pass[i]=+(!!m.walkable[i]&&!(sources[i]&&SOURCES[sources[i]!]?.block));
  for(const start of m.starts){const d=reachable({...m,walkable:pass},start.x,start.y,steps), types=new Set<string>();let water=false,buildable=0;
    for(let i=0;i<d.length;i++) if(d[i]>=0){if(m.freshwater[i]) water=true;if(m.buildable[i]&&!m.protected[i]&&!sources[i])buildable++;
      const x=i%m.width,y=Math.floor(i/m.width); for(const [dx,dy] of [[0,0],...OFFSETS]){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<m.width&&ny<m.height){const j=ny*m.width+nx;if(sources[j])types.add(sources[j]!);if(m.freshwater[j])water=true;}}
    }
    if(![...types].some(k=>['oak','pine','snowpine','palm','willow'].includes(k)))errors.push(`${start.id}: no accessible wood within ${steps} steps`);
    if(!types.has('rock'))errors.push(`${start.id}: no accessible stone within ${steps} steps`);
    if(!types.has('bush')&&!types.has('mushroom'))errors.push(`${start.id}: no accessible plant food within ${steps} steps`);
    if(![...types].some(isSalvageSource))errors.push(`${start.id}: no accessible salvage within ${steps} steps`);
    if(!water)errors.push(`${start.id}: no accessible fresh water within ${steps} steps`);
    if(buildable<9)errors.push(`${start.id}: fewer than 9 accessible buildable cells within ${steps} steps`);
  }return errors;
}
