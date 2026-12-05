import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { GameState } from './game/core';
import type { OfflineReturnV1 } from './game/return-report';
import type { ReturnMessage, ReturnRequest } from './game/offline-return-worker';
import { load, restoreSnapshot, save, selectSnapshots, serializeSnapshot } from './game/persist';
import { backupProblemLine, writeSide, type ReadBackup } from './game/backup';
import { abandonSavedRun } from './game/title-actions';
import { U05_WORLD_LAYOUT_ID, isVeyra05Layout } from './veyra05/scenes';
import { setVolume, initAudio } from './game/audio';
import { mkIntent } from './ui/common';
import { QA_BUILD } from './game/build-flags';
import type { QaPresetId } from './game/qa-sandbox';
import Title, { TitleShell } from './ui/Title';
import { awayLabel, clockLabel } from './ui/pregame';
import { afterPaint, behindVeil, hideVeil, settleVeil, showVeil, veilLine } from './ui/veil';
import { getLang, setLang } from './game/i18n';
import { CREATURES, ITEMS, RECIPES, STRUCTS } from './game/catalog';
import { startDomI18n, setI18nAudit, untranslated } from './ui/i18n-dom';

const Game = lazy(() => import('./ui/Game'));
const Inspector = lazy(() => import('./veyra05/inspector/Inspector'));

if (import.meta.env.VITE_SOH_QA === '1') setI18nAudit(true);
startDomI18n();
// Internal QA build only: lets the browser harness list on-screen text the Vietnamese phrase book does not cover.
if (import.meta.env.VITE_SOH_QA === '1') {
  const names = new Set<string>();
  for (const table of [ITEMS, STRUCTS, CREATURES, RECIPES]) for (const v of Object.values(table)) { const n = v?.name; if (typeof n === 'string') names.add(n); }
  (window as any).__sohI18n = { setLang, getLang, audit: setI18nAudit, missing: () => [...untranslated.entries()].filter(([k]) => !names.has(k)), names: () => [...names] };
}

/** One line carried across the reload that follows a restore, shown once on the title. */
const RESTORED_NOTE = 'soh.restored-note';

/** Time away from which the wait screen stops promising "a few minutes". Measured on the test machine: 24 h away takes about 4 minutes; 15 days took 47 minutes with the test suite running beside it. */
const LONG_ABSENCE_MS=36*3600_000;
export default function App() {
  const gsRef = useRef<GameState | null>(null);
  const qaGsRef = useRef<GameState | null>(null);
  const qaReturnLayoutRef = useRef<string | null>(null);
  const [qaMode, setQaMode] = useState(false);
  const [qaPreset, setQaPreset] = useState<QaPresetId>('full_gear');
  const [qaHero, setQaHero] = useState<'male' | 'female'>('female');
  const [screen, setScreen] = useState<'loading' | 'title' | 'game' | 'inspector'>('loading');
  const [inspectionGs, setInspectionGs] = useState<GameState | null>(null);
  const [note, setNote] = useState<string | undefined>();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [report, setReport] = useState<{ lines: string[]; report: OfflineReturnV1 | null } | null>(null);
  const [initialBanner, setInitialBanner] = useState<{ text: string; sub: string } | null>(null);
  const [summary, setSummary] = useState<GameState['profile']['history'][number] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { gs, note } = await load();
      if (cancelled) return;
      if (!gs) { setLoadError(note || 'Save recovery is required.'); return; }
      gsRef.current = gs;
      let restored: string | null = null;
      try { restored = sessionStorage.getItem(RESTORED_NOTE); sessionStorage.removeItem(RESTORED_NOTE); } catch { /* no session storage */ }
      setNote([restored, note].filter(Boolean).join(' ') || undefined);
      setVolume(gs.profile.settings.volume, gs.profile.settings.muted);
      setScreen('title');
    })();
    return () => { cancelled = true; };
  }, []);

  const catchUp=useRef<Worker|null>(null);
  /** The wait after Continue: share of the absence worked out, world regions made ready, when it began, how long the player was away. */
  const [progress,setProgress]=useState<{fraction:number;regions:number;startedAt:number;awayMs:number}|null>(null);
  const [,setBeat]=useState(0);
  const waiting=progress!==null;
  // The running clock on the waiting panel shows the work is alive while the bar stands still.
  useEffect(()=>{if(!waiting)return;const timer=setInterval(()=>setBeat(b=>b+1),1000);return()=>clearInterval(timer);},[waiting]);
  const stopCatchUp=()=>{const active=catchUp.current;active?.terminate();catchUp.current=null;if(active)void import('./veyra05/region-prebuild').then(m=>m.holdRegionPrebuild(false));setProgress(null);};
  useEffect(()=>()=>{const active=catchUp.current;active?.terminate();catchUp.current=null;if(active)void import('./veyra05/region-prebuild').then(m=>m.holdRegionPrebuild(false));},[]);
  const savedGs = gsRef.current;
  // While the title is up, start compiling the regions residents stand on (those of the run behind Continue, or of a
  // new game), so the first minute of play does not pay for them (region-prebuild.ts; changes no game state).
  useEffect(() => {
    if (screen !== 'title') return;
    let cancelled = false;
    let timer: number | undefined;
    let idle: number | undefined;
    const start = () => {
      void import('./veyra05/region-prebuild').then(prebuild => {
        if (cancelled) return;
        const warm = () => { const r = gsRef.current?.run; if (r && !r.ended) prebuild.prebuildRegions(r, Date.now()); else prebuild.warmNewGameRegions(); };
        warm(); timer = window.setInterval(warm, 1000);
      }).catch(error => console.warn('[soh] region warm-up unavailable; regions will compile on demand', error));
    };
    const requestIdle = (window as Window & { requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    const cancelIdle = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
    if (requestIdle) idle = requestIdle(start, { timeout: 1200 });
    else idle = window.setTimeout(start, 0);
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearInterval(timer);
      if (idle !== undefined) {
        if (cancelIdle) cancelIdle(idle);
        else window.clearTimeout(idle);
      }
    };
  }, [screen]);
  const gs = qaMode ? qaGsRef.current : (inspectionGs ?? savedGs);
  // Same look as the splash index.html shows while the code loads, so the three steps read as one screen.
  if (loadError) return <div className="boot" role="alert">
    <div className="boot__name" data-notr>SOUL OF HERO</div>
    <div className="panel" style={{ maxWidth: 520, padding: 16, textAlign: 'left', fontSize: 18, lineHeight: 1.25 }}>
      <div className="panel-h" style={{ fontSize: 18, marginBottom: 6 }}>Save recovery required</div>
      <div style={{ color: 'var(--warn)', overflowWrap: 'anywhere' }}>{loadError}</div>
      <div style={{ marginTop: 6 }}>No new game was started and the original save copies were not overwritten.</div>
      <button className="btn gold" style={{ fontSize: 18, padding: '8px 18px 9px', marginTop: 12 }} onClick={() => window.location.reload()}>Retry</button>
    </div>
  </div>;
  if (screen === 'loading' || !gs || !savedGs) return <div className="boot" role="status">
    <div className="boot__name" data-notr>SOUL OF HERO</div>
    <div className="boot__bar"><i /></div>
    <div className="boot__line">Raising the island…</div>
  </div>;

  const enter = async (targetGs: GameState, dirty = true) => {
    const [engine, render, floors, windowWorld, world] = await Promise.all([
      import('./game/engine'), import('./game/render'), import('./veyra05/floors'), import('./veyra05/window'), import('./game/world'),
    ]);
    if (targetGs.run?.layoutId) {
      world.setActiveLayout(targetGs.run.layoutId);
      if (isVeyra05Layout(targetGs.run.layoutId)) {
        const ww = windowWorld.getWindowWorld(targetGs.run.layoutId);
        floors.syncFloor(targetGs, ww, ww.floors, engine.markDirty);
      }
    }
    if (dirty) engine.markDirty();
    render.resetRenderCaches();
    render.cam.init = false;
    setScreen('game');
  };

  const leaveQa = async () => {
    if (QA_BUILD) (await import('./game/qa-sandbox')).resetQaSandboxFlags();
    setQaMode(false);
    qaGsRef.current = null;
    setReport(null);
    setInitialBanner(null);
    const layout = qaReturnLayoutRef.current || gsRef.current?.run?.layoutId || U05_WORLD_LAYOUT_ID;
    const world = await import('./game/world');
    world.setActiveLayout(layout);
    qaReturnLayoutRef.current = null;
    setScreen('title');
  };

  const launchQa = async (preset: QaPresetId, c: 'male' | 'female') => {
    initAudio();
    const { buildQaSandbox } = await import('./game/qa-sandbox');
    const world = await import('./game/world');
    if (!qaMode) qaReturnLayoutRef.current = world.getActiveLayout();
    setInspectionGs(null);
    const built = buildQaSandbox(preset, c, Date.now());
    qaGsRef.current = built.gs;
    setQaMode(true);
    setQaPreset(preset);
    setQaHero(c);
    setReport(built.report);
    setInitialBanner(built.banner || null);
    await enter(built.gs, false);
  };

  const openInspector = async () => {
    if (QA_BUILD) (await import('./game/qa-sandbox')).resetQaSandboxFlags();
    setQaMode(false);
    setScreen('inspector');
  };

  const closeInspector = async () => {
    setInspectionGs(null);
    if (savedGs.run && !savedGs.run.ended) {
      await enter(savedGs);
    } else setScreen('title');
  };

  const launchInspection = async (layoutId: string, tx: number, ty: number, label: string) => {
    if (!isVeyra05Layout(layoutId)) { setNote('Invalid creator location.'); return; }
    if (QA_BUILD) (await import('./game/qa-sandbox')).resetQaSandboxFlags();
    const [engine, render, world] = await Promise.all([import('./game/engine'), import('./game/render'), import('./game/world')]);
    setQaMode(false);
    const qa = structuredClone(savedGs);
    qa.run = null;
    (qa as any).__ephemeralInspect = true;
    world.setActiveLayout(layoutId);
    const outcome = engine.startRun(qa, 'female', Date.now(), null, 20261109, { tx, ty });
    if (!outcome.ok) {
      setNote('Inspection blocked at ' + label + ': ' + outcome.reason);
      world.setActiveLayout(savedGs.run?.layoutId || U05_WORLD_LAYOUT_ID);
      return;
    }
    qa.run!.qaUsed = true;
    setInspectionGs(qa);
    engine.markDirty(); render.resetRenderCaches(); render.cam.init = false;
    setScreen('game');
  };

  /** Abandon from the title: at once. The run ends as it was saved; the time away is NOT worked out first (that is
   *  Continue's work, and it can take minutes). The menu comes straight back with "New run" open. */
  const abandon = () => {
    if (veilLine() !== null || catchUp.current) return;
    initAudio();
    const done = abandonSavedRun(savedGs, Date.now());
    save(savedGs);   // on a refusal too: a resting player may have been woken, and the save must say what the screen shows
    setSummary(null);
    setNote(!done.ok ? `The run was not abandoned. It is saved as it stands now. ${done.reason}`
      : done.ending === 'expired' ? 'The run is closed: its 14 days were over. You can start a new run.'
      : 'Run abandoned. You can start a new run.');
    setBeat(b => b + 1);   // the same line twice in a row must still draw the menu again
  };

  /** Continue. First the time the player was away is worked out (behind the wait screen), then the game opens. */
  const resume = () => {
    void resumeAsync().catch(error => {
      hideVeil();
      setNote(`Continue did not finish. Your previous save is unchanged. ${String(error)}`);
    });
  };
  const resumeAsync = async () => {
    if (veilLine() !== null) return;   // a second press while the first is still opening the game
    initAudio();
    if (QA_BUILD) (await import('./game/qa-sandbox')).resetQaSandboxFlags();
    setQaMode(false);
    setInitialBanner(null);
    const now=Date.now();
    const finish=async(next:GameState,rep:{lines:string[];report:OfflineReturnV1|null})=>{
      gsRef.current=next;save(next);
      if(!next.run){hideVeil();setSummary(next.profile.history[0]);return;}
      setReport(rep.lines.length||(rep.report&&!rep.report.away.quiet)?rep:null);await enter(next);
    };
    if(!savedGs.run || now-savedGs.run.clock.lastSimAt<120000 || typeof Worker==='undefined'){
      behindVeil('Opening the island…',async()=>{
        const { settleWithReturn } = await import('./game/return-report');
        await finish(savedGs, settleWithReturn(savedGs,now));
      });return;
    }
    if(catchUp.current)return;
    const fail=(reason:string)=>{stopCatchUp();setNote(`Continue did not finish. Your previous save is unchanged. ${reason}`);};
    try {
      setProgress({fraction:0,regions:0,startedAt:Date.now(),awayMs:now-savedGs.run.clock.lastSimAt});
      const prebuild = await import('./veyra05/region-prebuild');
      const w=new Worker(new URL('./game/offline-return-worker.ts',import.meta.url),{type:'module'});catchUp.current=w;
      w.onerror=e=>{if(catchUp.current===w)fail(e.message);};
      w.onmessage=({data}:{data:ReturnMessage})=>{
        if(catchUp.current!==w)return;
        if(data.kind==='progress'){setProgress(p=>p&&{...p,fraction:data.fraction,regions:data.regions});return;}
        if(data.kind==='failed'){fail(data.reason);return;}
        // The result is in. Opening it holds the page for a few seconds (the world is put together and its
        // first frame drawn), so the cover goes up and is painted before that starts.
        showVeil('Opening the island…');
        afterPaint(async()=>{
          if(catchUp.current!==w){hideVeil();return;}   // the player went back to the title meanwhile
          try{const next=selectSnapshots([data.snapshot]).gs;if(!next)throw Error('Invalid return snapshot.');
            stopCatchUp();await finish(next,data.result);settleVeil();
          }catch(e){hideVeil();fail(String(e));}
        });
      };
      // Regions the title screen has compiled ahead of need go along. They are copied: the pool keeps its own
      // for the game that starts afterwards. On a two-core machine the prebuild worker stands down meanwhile.
      const packs=prebuild.waitingRegionPacks();
      const request:ReturnRequest={snapshot:serializeSnapshot(savedGs),now,packs,kept:prebuild.keptRegionsWanted(savedGs.run,packs)};
      prebuild.holdRegionPrebuild(true);
      w.postMessage(request);
    }catch(e){fail(String(e));}
  };

  /** Put a checked backup in place of the save (Title → Saved game), then load the page again so it goes through
   *  the whole of load(). Resolves to null when the page is about to reload, or to the line to show when nothing was
   *  written. */
  const restore = async (backup: Extract<ReadBackup, { ok: true }>): Promise<string | null> => {
    if (veilLine() !== null || catchUp.current) return 'Wait for the current step to finish.';
    const outcome = await restoreSnapshot(backup.saveText, savedGs.revision);
    if (!outcome.ok) return outcome.category === 'invalid-state' ? backupProblemLine('not-a-save') : 'The backup could not be written to this browser. Your save is unchanged.';
    let lost = 0;
    try { lost = writeSide(backup.side, localStorage); } catch { lost = Object.keys(backup.side).length; }
    try { sessionStorage.setItem(RESTORED_NOTE, lost ? 'Backup restored. Some notes in it could not be stored: the storage of this browser is full.' : 'Backup restored.'); } catch { /* the note is a courtesy */ }
    window.location.reload();
    return null;
  };

  if(progress!==null){
    const awayText=awayLabel(progress.awayMs),ranText=clockLabel(Date.now()-progress.startedAt);
    // Each line is one string, so the Vietnamese phrase book sees whole sentences.
    // The backdrop stands still here: the processor belongs to the work the player is waiting for.
    return <TitleShell still layout={savedGs.run?.layoutId||''}>
      <main className="panel absolute fadein" aria-label="Returning to the island" style={{left:120,top:progress.awayMs>=LONG_ABSENCE_MS?40:54,width:400,padding:14}}>
        <h1 className="panel-h" style={{fontSize:15,margin:0}}>While you were away</h1>
        <p style={{fontSize:13,lineHeight:1.2,margin:'6px 0 10px'}}>{`You were away for ${awayText}. The island kept living: its food, work and travel for that time are being worked out now.`}</p>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          <div className="wait-pct" data-notr aria-hidden="true">{`${Math.floor(progress.fraction*100)}%`}</div>
          <progress className="wait-bar" aria-label="Island time resolved" value={progress.fraction} max={1} />
        </div>
        {/* No "time left" line: the speed is not steady (land is still being built at the start), and a straight-line
            estimate said "about 5 minutes" when 25 seconds were left (measured, report round 12). */}
        <p data-testid="return-status" style={{fontSize:12,lineHeight:1.2,margin:'8px 0 0'}}>{`${Math.floor(progress.fraction*100)}% of the time away worked out · ${progress.regions} regions of land made ready · running for ${ranText}`}</p>
        <div className="rule" style={{margin:'10px 0 8px'}} />
        {/* Past a day and a half "a few minutes" is no longer true (figures at LONG_ABSENCE_MS, report round 14), and the player must know that leaving this screen starts the work over. */}
        <p data-testid="return-advice" style={{fontSize:11,lineHeight:1.2,margin:'0 0 9px',color:'var(--muted)'}}>{progress.awayMs>=LONG_ABSENCE_MS
          ? 'After days away this takes much longer than a few minutes: up to most of an hour after the full 14 days. Keep this page open: going back to the title starts it over. Your saved game stays as it was until this finishes.'
          : 'A long absence can take a few minutes. Your saved game stays as it was until this finishes.'}</p>
        <button className="btn" style={{fontSize:12,padding:'5px 12px 6px'}} onClick={stopCatchUp}>Back to title</button>
      </main>
    </TitleShell>;
  }
  if (QA_BUILD && screen === 'inspector') {
    return <Suspense fallback={<div className="boot" role="status"><div className="boot__name">SOUL OF HERO</div><div className="boot__line">Opening the creator…</div></div>}>
      <Inspector gs={savedGs} initialMode="creator" onClose={closeInspector} onLaunchCreatorInspect={launchInspection} />
    </Suspense>;
  }

  return screen === 'title'
    ? <Title
        gs={savedGs}
        note={note}
        summary={summary}
        clearSummary={() => setSummary(null)}
        onInspect={QA_BUILD ? openInspector : undefined}
        onContinue={resume}
        onAbandon={abandon}
        onRestore={restore}
        onStart={(c, region, layoutId) => { if (veilLine() !== null) return; initAudio(); behindVeil('Raising the island…', async () => {
          if (QA_BUILD) (await import('./game/qa-sandbox')).resetQaSandboxFlags();
          const { dispatch, mkStack } = await import('./game/engine');
          setQaMode(false);
          setInitialBanner(null);
          const world = await import('./game/world');
          world.setActiveLayout(layoutId || U05_WORLD_LAYOUT_ID);
          const res = dispatch(savedGs, mkIntent('startRun', { character: c, region }), Date.now());
          if (res.ok) {
            if (import.meta.env.VITE_FX_TEST === '1' && savedGs.run) {
              const { ITEMS } = await import('./game/catalog');
              const r = savedGs.run, inv = r.custody.inv;
              const keys = ['core_blast', 'core_meteor', 'core_dragon', 'core_elsa', 'core_earthmother', 'core_mjolnir', 'core_demon', 'core_fire', 'core_earth', 'core_storm', 'core_frost'];
              const initial = inv.slots.filter(Boolean);
              inv.slots = Array(128).fill(null);
              let i = 0;
              for (const k of keys) for (let n = 0; n < 10; n++) { const s = mkStack(r, k, 1); if (ITEMS[k]?.creatorCore) s.lvl = 3; inv.slots[i++] = s; }
              for (const item of initial) inv.slots[i++] = item;
              r.qaUsed = true;
            }
            save(savedGs);
            setReport(null);
            setNote(undefined);   // "Run abandoned…" and the like belong to the run before this one
            await enter(savedGs);
          } else { hideVeil(); setNote(res.reason); }
        }); }}
        onStartQa={QA_BUILD ? launchQa : undefined}
      />
    : <Suspense fallback={<div className="boot" role="status"><div className="boot__name" data-notr>SOUL OF HERO</div><div className="boot__bar"><i /></div><div className="boot__line">Opening the island…</div></div>}><Game
        gs={gs}
        report={inspectionGs ? null : report}
        initialBanner={initialBanner}
        qaMode={qaMode || !!inspectionGs}
        qaPreset={qaPreset}
        onSwitchQaPreset={qaMode ? (p) => launchQa(p, qaHero) : undefined}
        onInspect={QA_BUILD ? openInspector : undefined}
        onExit={async () => {
          if (qaMode) { await leaveQa(); return; }
          if (inspectionGs) {
            setInspectionGs(null);
            (await import('./game/world')).setActiveLayout(savedGs.run?.layoutId || U05_WORLD_LAYOUT_ID);
            setScreen('inspector');
          } else setScreen('title');
        }}
        onRunEnd={async () => {
          if (qaMode) { setSummary(gs.profile.history[0] || null); await leaveQa(); return; }
          if (inspectionGs) {
            setInspectionGs(null);
            (await import('./game/world')).setActiveLayout(savedGs.run?.layoutId || U05_WORLD_LAYOUT_ID);
            setScreen('inspector');
          } else {
            setSummary(savedGs.profile.history[0] || null);
            setScreen('title');
          }
        }}
      /></Suspense>;
}
