import './journey.css';
import { airdropView } from '../game/airdrop';
import SpiritVfxEditor from './SpiritVfxEditor';
import * as pfx from '../game/pixelfx';
import { pfxFromSimEvent } from '../game/pixelfxMap';
import * as vfxDirector from '../game/vfx/director';
import { VFX_TEST_KIT } from '../game/vfx/testkit';
import { vfxTestSummonBoss } from '../veyra05/ecosystem';
import { useEffect, useRef, useState, useCallback } from 'react';
import { BAL, TILE, WW, WH, VIEW_W, VIEW_H, HOUR, type GameState, type Entity } from '../game/core';
import { setViewSize, viewInsetX, viewInsetY, viewW, viewH } from '../game/viewport';
import { ITEMS, STRUCTS, ELDERS, CREATURES, STRUCTURE_UPGRADES, structureForPackItem } from '../game/catalog';
import { TAMING_SPECIES, deterministicAnimalSex } from '../game/husbandry';
import { dispatch, markDirty, blockGrid as vfxBlockGrid, propArtGrid, phaseOf, runHours, dayTime, weatherAt, weatherSlot, countItem, C, entsAt, cartWeight, cartLimit, effTile, isRagnarok, buildReason, clearWallLine, claimAt, territoryForecast } from '../game/engine';
import { tick, syncWorld, findInteract, activeStack, SPEED_KEY, rayLen, spiritDestination, vfxTestWarp, type Input, type Interact } from '../game/sim';
import { draw, consumeFX, cam, resetRenderCaches } from '../game/render';
import { measureLandmarkArt } from '../veyra05/decor-client';
import { getWindowWorld } from '../veyra05/window';
import { activeFloor, onActiveFloor, stairAt, applyFloor, storeyLabel, syncFloor } from '../veyra05/floors';
import { windowOrigin, playerGlobalAu } from '../veyra05/continuity';
import { qaFillPack, qaPrepareFullPack, qaSetSecuredCash } from '../game/qa-fixtures';
import { valuesOf } from '../game/values';
const SAVE_TOAST: Record<string, string> = {
  'invalid-state': 'Save refused: the game state failed an integrity check. Your last good save is kept.',
  'serialize-error': 'Save failed: the snapshot could not be prepared. Your last good save is kept.',
  'local-write': 'This browser refused the save write (storage full or blocked). Your last good save is kept.',
  'readback-conflict': 'Save could not be confirmed on readback. Do not close the tab yet.',
  'idb-init': 'Save database unavailable; the local copy was written.',
  'idb-transaction': 'Save database write failed; the local copy was written.',
};
import { getWorld, ZONES } from '../game/world';
import { sfx, initAudio, setVolume, play, playAll, setSfxContext, sfxContext, stopWorldAudio, directSoundAge } from '../game/audio';
import { routeContext, receiptSounds, watchSecond, watchFast, newWatch } from '../game/sfx/director';
import { receiptHasRoute, receiptRoute, intentRoute, refusalRoute, panelSound, QUIET_INTENTS } from '../game/sfx/route';
import { save, saveSync, saveDetailed, lastSaveOutcome, selectSnapshots, serializeSnapshot } from '../game/persist';
import { prebuildRegions, regionPrebuildStats, waitingRegionPacks, keptRegionsWanted, holdRegionPrebuild } from '../veyra05/region-prebuild';
import type { ReturnMessage } from '../game/offline-return-worker';
import { createFrameMeter, frameMeterLine } from './frame-meter';
import { autosaveDecision, AUTOSAVE_MIN_MS, AUTOSAVE_STILL_MS } from '../game/autosave-policy';
import { Slot, Bar, Icon, Mark, PanelGuard, mkIntent, type Api, type PanelState } from './common';
import { gameDrew } from './veil';
import { Vitals, UrgentAlerts, WorldClock, Hotbar, RigStatus, ThreatBar, PresentationPanel, useVisualPrefs, Glyph } from './hud';
import { setListener, tickMusic } from '../game/audio';
import { getPrefs, setPrefs, applyCssTheme, computeStageView, isTouchDevice, resolveHudScale } from '../visual/direction';
import { TouchControls, TouchScreens, type TouchApi } from './TouchControls';
import { HomeStatusCard } from './HomeStatus';
import { thermalStatusView } from '../game/thermal';
import { nearestHomeStructure, homeStatus, coreCastBlock } from '../game/engine';
import { ThermalStatusCard, thermalEnvNow } from './ThermalStatus';
import { classifyOfflineReturn, readReturnHistory, recordReturnHistory, settleWithReturn, type OfflineReturnV1, type StoredReturnEntry } from '../game/return-report';
import { evaluateFieldNotes, readFieldNoteStore, writeFieldNoteStore, type FieldNoteStore } from '../game/field-notes';
import { FieldNoteCard, FieldNotesPanel } from './FieldNotes';
import { ReturnDigest } from './ReturnChronicle';
import { RestPanel } from './RestPanel';
import { HumanPanel } from './HumanPanel';
import { VoyageView } from './VoyageView';
import { humanContact, playerAtSea, playerVoyage } from '../game/humanworld';
import { InventoryPanel, ContainerPanel, CraftPanel, BuildPanel, MapPanel, SkillsPanel, MenuPanel, VendorPanel, EscrowPanel, EvacPanel, ReportPanel } from './panels';
import { deriveCues } from '../game/presentation-cues';
import { experienceForPhase, experienceFromCue, stagedExperience, type ExperienceEvent } from '../game/experience';
import { QA_BUILD } from '../game/build-flags';
import { triggerQaEvent, qaCycleBikeState, type QaPresetId } from '../game/qa-sandbox';
import { ElderBossHUD, RagnarokStrip, CoreReserveStrip, AirdropCard, DeathRecoveryOverlay, QaSandboxDrawer } from './EventExperiences';
import { ExperienceStage, FieldPickupLayer, EventFeed, type FieldPickup, type FeedLine } from './ExperienceStage';
import { SurvivorScreen } from './SurvivorScreen';
import { BuildBar, BUILD_KIT, BUILD_PAGES, type BuildTool, placeHint, waitHint } from './BuildBar';
import { edgeAt, nearestEdge } from '../game/edges';
import { hammerPlan, ghostsOf, summarize, raisePlan, pickPlaced, isTemplateTool, shiftPlan } from './build-hammer';
import { checkPlan, normalizePlan, type PlanPiece, type PlanCheck } from '../game/build-plan';
import { HOUSE_TEMPLATES } from '../game/build-templates';
import type { BuildGhost } from '../game/render';
import { clearSlotInteraction, getHoverSlot, getKeyboardPick, DragGhost } from './dragSlots';
import { loadJourney, flushJourney, ingestJourney, resolveTrack, rerollDaily, recordWorldMoment, markChronicleSeen, lessonState, type JourneyStore, type JourneyEvent, type TrackRef, type QuickJumpTarget } from '../game/journey';
import { directCues, standingIssues, ragnarokCinematic, eldersWakeCinematic, type Flare, type Cinematic, type Issue } from '../game/attention';
import { Waymark, WorldBeacon, DestinationBeacon, FlareLayer, CinematicLayer, IssueRail, findAnchor, type WaymarkMode } from './Waymark';
import { destinationView, storeDestination } from '../game/map-atlas';
import { JourneyLedger, useLang } from './Journey';
import { T } from '../game/i18n';

export default function Game({
  gs,
  report,
  initialBanner = null,
  qaMode = false,
  qaPreset = 'full_gear',
  onSwitchQaPreset,
  onInspect,
  onExit,
  onRunEnd,
}: {
  gs: GameState;
  report: { lines: string[]; report: OfflineReturnV1 | null } | null;
  initialBanner?: { text: string; sub: string } | null;
  qaMode?: boolean;
  qaPreset?: QaPresetId;
  onSwitchQaPreset?: (p: QaPresetId) => void;
  onInspect?: () => void;
  onExit: () => void;
  onRunEnd: () => void;
}) {
  const vp = useVisualPrefs();
  const meterRef = useRef<HTMLDivElement | null>(null);   // the frame meter's text; present only while the setting is on
  const stageScaleRef = useRef(1);
  useEffect(() => { applyCssTheme(); setVolume(gs.profile.settings.volume, gs.profile.settings.muted || getPrefs().muted); }, [gs, vp.muted]);
  const cvRef = useRef<HTMLCanvasElement>(null); const stageRef = useRef<HTMLDivElement>(null);
  const [, setFrame] = useState(0); const rerender = useCallback(() => setFrame(f => f + 1), []);
  const qaClockOffsetRef = useRef(0);
  const qaDayWorkerRef = useRef<Worker | null>(null);
  const qaDayBusyRef = useRef(false);
  const [qaDayProgress, setQaDayProgress] = useState<{ hours: number; fraction: number; regions: number; startedAt: number } | null>(null);
  const [qaDayElapsedMs, setQaDayElapsedMs] = useState(0);
  useEffect(() => {
    if (!qaMode) return;
    const original = Date.now;
    const nativeNow = original.bind(Date);
    const qaNow = () => nativeNow() + qaClockOffsetRef.current;
    Date.now = qaNow;
    return () => { if (Date.now === qaNow) Date.now = original; };
  }, [qaMode]);
  useEffect(() => () => {
    qaDayWorkerRef.current?.terminate();
    qaDayWorkerRef.current = null;
    qaDayBusyRef.current = false;
    holdRegionPrebuild(false);
  }, []);
  useEffect(() => {
    if (!qaDayProgress) { setQaDayElapsedMs(0); return; }
    const timer = setInterval(() => setQaDayElapsedMs(Date.now() - qaDayProgress.startedAt), 1000);
    return () => clearInterval(timer);
  }, [qaDayProgress]);
  const initialSeverity = report?.report ? classifyOfflineReturn(report.report) : null;
  const openFullInitial = !!(report && (initialSeverity ? initialSeverity !== 'minimal' : report.lines.length > 0));
  const [panel, setPanel] = useState<PanelState | null>(openFullInitial ? { kind: 'report', lines: report!.lines, report: report!.report } : null);
  const [returnDigest, setReturnDigest] = useState<OfflineReturnV1 | null>(!openFullInitial && report?.report ? report.report : null);
  const [returnHistory, setReturnHistory] = useState<StoredReturnEntry[]>(() => gs.run ? (report?.report ? recordReturnHistory(gs.run, qaMode, report.report) : readReturnHistory(gs.run, qaMode)) : []);
  const [fieldNoteStore, setFieldNoteStore] = useState<FieldNoteStore>(() => gs.run ? readFieldNoteStore(gs.run, qaMode) : { dismissed: [], resolved: [], triggered: [], muted: false });
  const fieldActionsRef = useRef<Set<string>>(new Set());
  const [sel, setSel] = useState<{ c: string; slot: number } | null>(null);
  const [buildType, setBuildType] = useState<string | null>(null); const [reclaim, setReclaim] = useState(false); const [repairMode, setRepairMode] = useState(false); const [upgradeMode, setUpgradeMode] = useState(false);
  const placePackUidRef = useRef<string | null>(null);
  const [editLayer, setEditLayer] = useState('auto');
  const [toasts, setToasts] = useState<{ id: number; text: string; tone?: string; t: number }[]>([]);
  const [banner, setBanner] = useState<{ text: string; sub?: string; id: number } | null>(null);
  const [experiences, setExperiences] = useState<ExperienceEvent[]>([]);
  const [fieldPickups, setFieldPickups] = useState<FieldPickup[]>([]);
  const [feed, setFeed] = useState<FeedLine[]>([]);
  const feedRef = useRef(feed); feedRef.current = feed;
  const [buildMode, setBuildMode] = useState(false);
  const [buildTool, setBuildTool] = useState<BuildTool>('floor_wood');
  const buildToolRef=useRef<BuildTool>(buildTool); buildToolRef.current=buildTool;
  const buildModeRef = useRef(buildMode); buildModeRef.current = buildMode;
  const lastPieceRef = useRef<BuildTool>('floor_wood');
  // The build hammer (ui/build-hammer.ts): fill mode, template turn, the drag in progress, and the blueprint, which is
  // the part of a plan that waits for the player to come closer or to bring materials. None of it is saved.
  const hammer = useRef<{ fill: boolean; turns: number; drag: { wx: number; wy: number } | null; blueprint: PlanPiece[]; bpAt: number; bpGhosts: BuildGhost[]; key: string; at: number; checks: PlanCheck[]; ghosts: BuildGhost[]; pick?: Entity; bpLeft?: PlanCheck[]; refused?: PlanCheck[]; origin?: [number, number, number] }>({ fill: false, turns: 0, drag: null, blueprint: [], bpAt: 0, bpGhosts: [], key: '', at: 0, checks: [], ghosts: [] });
  const [hammerFill, setHammerFill] = useState(false); const [blueprintCount, setBlueprintCount] = useState(0);
  const editLayerRef = useRef('auto');
  const feedbackSeen = useRef<Map<string, number>>(new Map());
  const fieldMerge = useRef<Map<string, { id: string; t: number }>>(new Map());
  const seenCores = useRef<Set<string>>(new Set());
  const lastCueSeq = useRef<number>(gs.run?.receipts.at(-1)?.seq ?? 0);
  // SOUND: its own receipt cursor (every routed receipt sounds once), the once-a-second watch, and read-only lookups.
  const lastSfxSeq = useRef<number>(gs.run?.receipts.at(-1)?.seq ?? 0);
  const sfxWatch = useRef(newWatch());
  const sfxSpoken = useRef<Set<string>>(new Set());
  useEffect(() => { setSfxContext(routeContext(() => gs.run)); return () => { setSfxContext(null); stopWorldAudio(); }; }, [gs]);
  // Every button answers a press. One listener for the whole screen: when the press already produced a sound of its
  // own (an action, a panel opening) nothing is added; otherwise a tab gives the tab sound and a button the click.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target.closest('button, [role="tab"], [data-sfx]') : null;
      if (!el || (el as HTMLButtonElement).disabled || el.closest('.touch-btn, [data-sfx="off"]')) return;
      window.setTimeout(() => { if (directSoundAge() > 120) play(el.getAttribute('role') === 'tab' || el.getAttribute('data-sfx') === 'tab' ? 'ui.tab' : 'ui.click'); }, 30);
    };
    document.addEventListener('click', onClick); return () => document.removeEventListener('click', onClick);
  }, []);
  const sfxPanel = useRef<{ kind: string | null; eid?: string; build: boolean } | null>(null);
  useEffect(() => {
    const next = { kind: panel?.kind ?? null, eid: panel?.eid, build: buildMode };
    const prev = sfxPanel.current; sfxPanel.current = next;
    if (!prev) return;   // the first render: nothing was opened by the player
    const seen = (id?: string) => { const e = id ? gs.run?.entities[id] : undefined; return e ? { kind: e.kind, station: !!e.station } : null; };
    playAll(panelSound(prev, next, seen(prev.eid), seen(next.eid)));
  }, [panel?.kind, panel?.eid, buildMode, gs]);
  const phaseWatch = useRef<{ runId: string; phase: string } | null>(null);
  // ---------------- JOURNEY + ATTENTION state ----------------
  const [journey, setJourneyState] = useState<JourneyStore>(() => loadJourney(gs, qaMode));
  const journeyRef = useRef(journey); journeyRef.current = journey;
  const setJourney = useCallback((next: JourneyStore) => { journeyRef.current = next; setJourneyState(next); if (qaMode) flushJourney(gs, true, next); }, [gs, qaMode]);
  const [stamps, setStamps] = useState<JourneyEvent[]>([]);
  const nearSurvivorRef = useRef(false);
  const [flares, setFlares] = useState<Flare[]>([]);
  const flaresRef = useRef(flares); flaresRef.current = flares;
  const heldFlares = useRef<Omit<Flare, 'born'>[]>([]);
  const [cines, setCines] = useState<Cinematic[]>([]);
  const [peek, setPeek] = useState(false);
  const [hurtBehindPanel, setHurtBehindPanel] = useState(0);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [snoozed, setSnoozed] = useState<Record<string, string>>({});
  const anchorCache = useRef<{ t: number; key: string; v: { x: number; y: number; label: string } | null }>({ t: 0, key: '', v: null });
  const journeyAcc = useRef(0);
  const runJourney = useCallback((now: number) => {
    const res = ingestJourney(journeyRef.current, gs, now);
    if (!res.changed) return;
    setJourney(res.store);
    const big = res.events.filter(e => e.level >= 2);
    const away = big.filter(e => e.away);
    const live = big.filter(e => !e.away);
    // Offline/absent completions are grouped into ONE quiet record instead of a parade.
    if (away.length > 1) live.push({ id: `away:${now}`, level: 2, kind: 'step', title: `${away.length} records while away`, detail: 'Written in your Journey ledger [J]', icon: 'blueprint', away: true });
    else live.push(...away);
    // A claimed bundle retires its own "ready" notice so the tracker never asks for what was just done.
    const claimedNow = new Set(live.filter(e => e.id.startsWith('hbclaim:')).map(e => e.id.replace('hbclaim:', 'hbready:')));
    if (live.length) setStamps(cur => [...cur.filter(c => !claimedNow.has(c.id)), ...live.filter(e => !cur.some(c => c.id === e.id))].slice(-6));
    if (!big.length && res.events.some(e => e.kind === 'progress')) sfx({ type: 'jtick' });
  }, [gs, setJourney]);
  const flushJourneyNow = useCallback(() => { if (!qaMode) flushJourney(gs, false, journeyRef.current); }, [gs, qaMode]);
  const stampsRef = useRef(stamps); stampsRef.current = stamps;
  const cinesRef = useRef(cines); cinesRef.current = cines;
  const gateRef = useRef({ stamp: false, flare: false, cine: false });
  const shownRef = useRef<{ stamp: { id: string; t: number } | null; cine: string | null }>({ stamp: null, cine: null });
  // Deferral clock: moments wait while combat / full-screen / death own the screen; sound plays when the visual does.
  useEffect(() => { const t = window.setInterval(() => {
    const n = Date.now(); const g = gateRef.current; const sh = shownRef.current;
    const head = stampsRef.current[0];
    if (head && g.stamp) {
      if (!sh.stamp || sh.stamp.id !== head.id) { sh.stamp = { id: head.id, t: n }; sfx({ type: head.kind === 'milestone' || head.kind === 'reward' ? 'jmilestone' : 'jstamp' }); }
      else if (n - sh.stamp.t > (head.kind === 'milestone' || head.kind === 'reward' ? 3600 : 2700)) { sh.stamp = null; setStamps(cur => cur.filter(x => x.id !== head.id)); }
    }
    const incoming = g.flare && heldFlares.current.length
      ? heldFlares.current.splice(0, 2).map(f => ({ ...f, born: n }))
      : [];
    const currentFlares = flaresRef.current;
    const liveFlares = currentFlares.filter(f => n - f.born <= 3700);
    if (incoming.length || liveFlares.length !== currentFlares.length) {
      const nextFlares = [...liveFlares, ...incoming].slice(-3);
      flaresRef.current = nextFlares;
      setFlares(nextFlares);
      if (incoming.length) sfx({ type: 'jcapability' });
    }
    const c0 = cinesRef.current[0]; if (c0 && g.cine && sh.cine !== c0.id) { sh.cine = c0.id; sfx({ type: 'jepic' }); }
  }, 200); return () => window.clearInterval(t); }, []);
  const [qaOpen, setQaOpen] = useState<boolean>(qaMode);
  const [bikeDemoState, setBikeDemoState] = useState<string | null>(null);
  useEffect(() => {
    setBanner(null);
    const sev = report?.report ? classifyOfflineReturn(report.report) : null;
    const full = !!(report && (sev ? sev !== 'minimal' : report.lines.length > 0));
    setPanel(full ? { kind: 'report', lines: report!.lines, report: report!.report } : null);
    setReturnDigest(!full && report?.report ? report.report : null);
    setReturnHistory(gs.run ? (report?.report ? recordReturnHistory(gs.run, qaMode, report.report) : readReturnHistory(gs.run, qaMode)) : []);
    setFieldNoteStore(gs.run ? readFieldNoteStore(gs.run, qaMode) : { dismissed: [], resolved: [], triggered: [], muted: false });
    fieldActionsRef.current.clear();
    setExperiences([]); setFieldPickups([]);
    lastCueSeq.current = gs.run?.receipts.at(-1)?.seq ?? 0; lastSfxSeq.current = lastCueSeq.current;
    seenCores.current = new Set(gs.run ? C(gs.run, 'inv').slots.filter(s => s && ITEMS[s.key]?.creatorCore).map(s => s!.uid) : []);
    phaseWatch.current = gs.run ? { runId: gs.run.id, phase: phaseOf(gs.run, Date.now()) } : null;
    feedbackSeen.current.clear(); fieldMerge.current.clear();
    { const j = loadJourney(gs, qaMode); journeyRef.current = j; setJourneyState(j); }
    setStamps([]); setFlares([]); flaresRef.current = []; setCines([]); heldFlares.current = []; setPeek(false);
  }, [gs, initialBanner, report, qaMode]);
  const inp = useRef<Input>({ up: false, down: false, left: false, right: false, mx: 0, my: 0, attack: false, attackPressed: false, roll: false, cancel: false });
  const [coreAim, setCoreAim] = useState<null | { mode: 'refined' | 'signature'; uid: string; code: string }>(null);
  const spiritTarget=useRef<null | {uid:string;x:number;y:number}>(null);
  const coreAimRef = useRef(coreAim); coreAimRef.current = coreAim;
  const touchAim = useRef<{ x: number; y: number } | null>(null); // stick direction: the character aims where it walks
  const mouse = useRef({ x: 320, y: 180 }); const target = useRef<Interact | null>(null); const hitstop = useRef(0);
  const idleAcc = useRef(0); // presentation only: lets the score fall silent while gathering
  const panelRef = useRef(panel); panelRef.current = panel; const buildRef = useRef(buildType); buildRef.current = buildType; const reclaimRef = useRef(reclaim); reclaimRef.current = reclaim; const repairRef = useRef(repairMode); repairRef.current = repairMode; const upgradeRef = useRef(upgradeMode); upgradeRef.current = upgradeMode;
  const saveT = useRef<any>(null); const toastKeys = useRef<Record<string, number>>({});
  const scheduleSave = () => { if (qaMode) return; clearTimeout(saveT.current); saveT.current = setTimeout(() => { void saveDetailed(gs, { light: !panelRef.current }).then(reportSave); }, 250); };
  const reportSave = (o: { ok: boolean; category: string; idbStatus: string }) => {
    if (qaMode) return;
    if (o.ok) flushJourneyNow();
    const text = !o.ok ? SAVE_TOAST[o.category] ?? SAVE_TOAST['serialize-error'] : o.idbStatus === 'idb-init' || o.idbStatus === 'idb-transaction' ? 'Saved to this browser; the backup database write failed.' : '';
    if (text) toast(text, 'bad');
  };
  const toast = useCallback((text: string, tone?: string) => { if (!text) return; const k = text; const n = Date.now(); if (toastKeys.current[k] && n - toastKeys.current[k] < 2500) return; toastKeys.current[k] = n; const id = n + Math.random(); setToasts(t => [...t.slice(-3), { id, text, tone, t: n }]); setTimeout(() => setToasts(t => t.filter(v => v.id !== id)), 3300); }, []);
  const present = useCallback((event: ExperienceEvent) => {
    const now = Date.now(); const seen = feedbackSeen.current.get(event.id);
    if (seen && now - seen < 30000) return;
    feedbackSeen.current.set(event.id, now);
    for (const [id, at] of feedbackSeen.current) if (now - at > 30000) feedbackSeen.current.delete(id);
    if (event.tier === 'feed') {
      // Feed: merge with an identical recent line (×N) instead of stacking; 4 lines max; never the screen centre.
      setFeed(cur => {
        const k = `${event.title}|${event.detail}`; const hit = cur.find(l => `${l.title}|${l.detail}` === k && now - l.at < 4000);
        const next = hit ? cur.map(l => l === hit ? { ...l, count: l.count + 1, at: now } : l)
          : [...cur, { id: event.id, icon: event.icon, title: event.title, detail: event.detail, accent: event.accent || '#c4d4b0', warn: event.kind === 'warning', count: 1, at: now }];
        return next.slice(-4);
      });
      return;
    }
    setExperiences(current => [...current.filter(v => v.id !== event.id), event].sort((a, b) => b.priority - a.priority).slice(0, 4));
    // Let ExperienceStage drive active display timing so queued plaques aren't evicted before being seen;
    // prune only genuinely stale unshown items after 30s.
    window.setTimeout(() => setExperiences(current => current.filter(v => v.id !== event.id)), 90000);
  }, []);
  useEffect(() => { const t = window.setInterval(() => {
    const n = Date.now(); const current = feedRef.current;
    const live = current.filter(l => n - l.at <= 4200);
    if (live.length !== current.length) setFeed(live);
  }, 500); return () => window.clearInterval(t); }, []);
  const applyTool = useCallback((t: BuildTool) => {
    setBuildTool(t); if ((BUILD_KIT as readonly string[]).includes(t) || isTemplateTool(t)) lastPieceRef.current = t;
    hammer.current.drag = null; hammer.current.key = '';
    setUpgradeMode(t === 'upgrade'); setRepairMode(t === 'repair'); setReclaim(t === 'reclaim');
    setBuildType((BUILD_KIT as readonly string[]).includes(t) ? t : null);
  }, []);
  const cancelBuildState = useCallback(() => { hammer.current.drag = null; placePackUidRef.current = null; setBuildMode(false); setBuildType(null); setReclaim(false); setRepairMode(false); setUpgradeMode(false); }, []);
  const enterBuild = useCallback((t?: BuildTool) => { cancelBuildState(); setPanel(null); setBuildMode(true); applyTool(t ?? lastPieceRef.current); }, [applyTool, cancelBuildState]);
  const exitBuild = cancelBuildState;
  const selectQuickbar = useCallback((i: number) => {
    const r = gs.run; if (!r || i < 0 || i > 7) return;
    r.player.active = i;
    const stack = C(r, 'inv').slots[i], type = structureForPackItem(stack?.key);
    if (stack && type && (!ITEMS[stack.key]?.dur || (stack.dur ?? 0) > 0)) {
      hammer.current.drag = null; placePackUidRef.current = stack.uid;
      setBuildMode(false); setBuildType(type); setReclaim(false); setRepairMode(false); setUpgradeMode(false);
    } else cancelBuildState();
    rerender();
  }, [gs, cancelBuildState, rerender]);
  const dismissExperience = useCallback((id: string) => setExperiences(current => current.filter(v => v.id !== id)), []);
  useEffect(() => {
    if (!initialBanner) return;
    const text = initialBanner.text.toUpperCase();
    const kind = text.includes('RAGNAROK') ? 'world' : text.includes('ELDER') ? 'boss' : text.includes('CORE') ? 'relic' : 'milestone';
    present({ id: `qa-entry:${initialBanner.text}`, kind, priority: kind === 'world' || kind === 'boss' ? 90 : 44, title: initialBanner.text, detail: initialBanner.sub || '', icon: kind === 'relic' ? 'core_dragon' : undefined, accent: kind === 'world' ? '#ff7650' : kind === 'boss' ? '#f1c16a' : kind === 'relic' ? '#d99bff' : '#93d8b4', duration: kind === 'world' || kind === 'boss' ? 4200 : 2600, source: qaMode ? 'staged' : 'engine', tier: kind === 'milestone' ? 'feed' : 'stage' });
  }, [initialBanner, qaMode, present]);
  const floatItem = useCallback((key: string, qty: number, x: number, y: number, id?: string) => {
    if (!ITEMS[key] || qty <= 0) return;
    const now = Date.now(); const prior = fieldMerge.current.get(key);
    if (prior && now - prior.t < 360) {
      prior.t = now;
      setFieldPickups(current => current.map(v => v.id === prior.id ? { ...v, qty: v.qty + qty, x, y } : v));
      return;
    }
    const next = { id: id || `field-${now}-${Math.random().toString(36).slice(2, 6)}`, key, qty, x, y };
    fieldMerge.current.set(key, { id: next.id, t: now });
    setFieldPickups(current => [...current.slice(-5), next]);
    window.setTimeout(() => {
      setFieldPickups(current => current.filter(v => v.id !== next.id));
      const last = fieldMerge.current.get(key); if (last?.id === next.id) fieldMerge.current.delete(key);
    }, 1250);
  }, []);
  const act = useCallback((type: string, payload: Record<string, any> = {}) => {
    const now = Date.now();
    const sourceRun = gs.run;
    const sourceStack = type === 'move' && payload.to === 'inv' && payload.from !== 'inv' && sourceRun?.custody[payload.from]?.slots[payload.fs];
    const sourceEntity = sourceStack && sourceRun ? valuesOf(sourceRun.entities).find(e => e.c === payload.from || e.station?.outC === payload.from || e.station?.fuelC === payload.from) : undefined;
    const sourceBefore = sourceStack && sourceRun ? { key: sourceStack.key, uid: sourceStack.uid, qty: sourceStack.qty, x: sourceEntity?.x ?? sourceRun.player.x, y: sourceEntity?.y ?? sourceRun.player.y } : null;
    // An input arriving before a frame must not precede elapsed world events.
    const ready = syncWorld(gs, now);
    const res = ready ? dispatch(gs, mkIntent(type, payload), now) : { ok: false as const, reason: gs.run ? 'The device clock moved backwards.' : 'No active run.' };
    if (res.ok) {
      const openPanel = panelRef.current;
      if (openPanel?.kind === 'container' && openPanel.eid && !gs.run?.entities[openPanel.eid]) { setPanel(null); setSel(null); }
      // a world chest that has just been emptied is gone: its panel closes with it
      { const pe = openPanel?.kind === 'container' && openPanel.eid ? gs.run?.entities[openPanel.eid] : null; if (pe?.g1b?.kind === 'chest' && pe.g1b.state === 'empty') { setPanel(null); setSel(null); } }
      // Bind UI acknowledgement to the receipt returned by this transaction,
      // not the last receipt in the log (which may belong to an achievement).
      const committed = gs.run?.receipts.find(v => v.id === res.receipt);
      const projected = committed && gs.run ? deriveCues([committed], committed.seq - 1).some(c => !!experienceFromCue(c, gs.run!)) : false;
      scheduleSave(); if (res.msg && !projected) toast(res.msg, 'ok');
      // SOUND: the committed receipt names the sound; a request about a person is named by the request itself.
      // When that slot has neither a file nor a stand-in yet, the plain acknowledgement the game always gave stays.
      const asked = intentRoute(type);
      const plays = asked.length ? asked : committed && receiptHasRoute(committed.kind) ? receiptRoute(committed.kind, String(committed.detail ?? ''), sfxContext()) : [];
      if (committed) sfxSpoken.current.add(committed.id);   // spoken here, at once; the frame loop skips it
      if (!QUIET_INTENTS.includes(type) && !playAll(plays)) sfx({ type: type === 'build' ? 'build' : type === 'craft' ? 'craft' : type === 'deposit' || type === 'buy' ? 'coin' : 'ui' });
      if (sourceBefore && committed?.kind === 'move') {
        const after = gs.run?.custody[payload.from]?.slots[payload.fs];
        const moved = Math.max(0, sourceBefore.qty - (after?.uid === sourceBefore.uid ? after.qty : 0));
        if (moved) floatItem(sourceBefore.key, moved, sourceBefore.x, sourceBefore.y, committed.id);
      }
    }
    else if (!(res as any).dup) { toast((res as any).reason, 'bad'); playAll(refusalRoute(type, String((res as any).reason ?? ''))); }
    rerender(); return res;
  }, [gs, floatItem]);
  /** One intent of a batch (a dragged plan, the blueprint): no toast and no sound of its own; the batch speaks once. */
  const quiet = (type: string, payload: Record<string, any>): boolean => {
    const now = Date.now(); if (!syncWorld(gs, now)) return false;
    const res = dispatch(gs, mkIntent(type, payload), now);
    if (res.ok && res.receipt) sfxSpoken.current.add(res.receipt);
    return res.ok;
  };
  /** Once a frame while the build bar is open: raise what the blueprint can raise, and work out the ghosts to draw. */
  const hammerFrame = (now: number, wx: number, wy: number): BuildGhost[] => {
    const h = hammer.current, r = gs.run!, tool = buildToolRef.current; h.pick = undefined;
    // The blueprint is written in the tile numbers of the window the player is in. When the window moves the numbers
    // move with it; on another storey the blueprint is dropped.
    { const [ox, oy] = r.layoutId?.startsWith('veyra05-') ? windowOrigin(r) : [0, 0], fl = activeFloor(r), o = h.origin;
      if (o && (o[0] !== ox || o[1] !== oy || o[2] !== fl)) {
        h.blueprint = o[2] !== fl ? [] : shiftPlan(h.blueprint, ox - o[0], oy - o[1], WW, WH);
        h.bpGhosts = []; h.bpAt = 0; h.drag = null; h.key = ''; setBlueprintCount(h.blueprint.length);
      }
      h.origin = [ox, oy, fl]; }
    if (h.blueprint.length && now - h.bpAt > 300) {
      h.bpAt = now;
      const res = raisePlan(gs, h.blueprint, p => quiet('build', { struct: p.type, tx: p.tx, ty: p.ty, side: p.side }));
      h.blueprint = res.left.map(c => ({ type: c.type, tx: c.tx, ty: c.ty, side: c.side })); h.bpGhosts = ghostsOf(res.left); h.bpLeft = res.left;
      if (res.built) { sfx({ type: 'build' }); scheduleSave(); h.key = ''; }
      if (res.refused.length) { h.refused = [...(h.refused ?? []), ...res.refused].slice(-40); toast(`${res.refused.length} cannot stand there · ${placeHint(res.refused[0].reason ?? '')}`, 'bad'); }
      if (res.built || res.refused.length) { setBlueprintCount(h.blueprint.length); if (!h.blueprint.length && !res.refused.length) toast('Blueprint finished', 'ok'); }
    } else if (!h.blueprint.length && h.bpGhosts.length) h.bpGhosts = [];
    if ((BUILD_KIT as readonly string[]).includes(tool) || isTemplateTool(tool)) {
      const plan = hammerPlan(r, tool, h.fill, h.turns, { wx, wy }, isTemplateTool(tool) ? null : h.drag);
      const a = plan[0], b = plan[plan.length - 1], key = plan.length ? `${tool}|${plan.length}|${a.tx},${a.ty},${a.side}|${b.tx},${b.ty},${b.side}` : tool;
      if (key !== h.key || now - h.at > 250) { h.key = key; h.at = now; h.checks = checkPlan(gs, plan); h.ghosts = ghostsOf(h.checks); }
      return h.bpGhosts.length ? [...h.bpGhosts, ...h.ghosts] : h.ghosts;
    }
    h.checks = []; h.ghosts = [];
    const hit = pickPlaced(r, wx, wy, editLayerRef.current, tool === 'upgrade'); h.pick = hit;
    return hit?.edge ? [...h.bpGhosts, { type: hit.type!, tx: hit.tx!, ty: hit.ty!, side: hit.edge, tone: 'pick' }] : h.bpGhosts;
  };
  const api: Api = { gs, now: () => Date.now(), act, toast, open: (p) => { if (p) cancelBuildState(); setPanel(p); setSel(null); }, panel, sel, setSel, setBuild: (k) => {
    if (k && (BUILD_KIT as readonly string[]).includes(k)) { enterBuild(k as BuildTool); return; }
    const item = k ? STRUCTS[k]?.item : undefined;
    const pack = item && gs.run ? [...C(gs.run, 'inv').slots].reverse().find(s => s?.key === item && (!ITEMS[item]?.dur || (s.dur ?? 0) > 0)) : null;
    if (k && item && pack) { hammer.current.drag = null; placePackUidRef.current = pack.uid; setBuildMode(false); setBuildType(k); setReclaim(false); setRepairMode(false); setUpgradeMode(false); }
    else if (k && !item) { cancelBuildState(); setBuildType(k); }
    else cancelBuildState();
  }, buildType, reclaim, setReclaim, repairMode, setRepairMode, setUpgradeMode, sfx: (t) => sfx({ type: t }), rerender };
  const handleJump = useCallback((target: QuickJumpTarget) => {
    if (target === 'build') { enterBuild(); return; }
    if (buildModeRef.current) exitBuild();
    if (target === 'craft') fieldActionsRef.current.add('survivor');
    setPanel({ kind: target === 'craft' ? 'craft' : 'map' });
    setSel(null);
    sfx({ type: 'ui' });
  }, [enterBuild, exitBuild]);
  const claimRequisition = useCallback((date: string, milestone: string) => {
    act('journeyRequisition', { date, milestone });
  }, [act]);
  const claimChapter = useCallback((chapter: string) => {
    const res = act('handbookClaim', { chapter });
    if (res.ok) sfx({ type: 'jmilestone' });
  }, [act]);
  const rerollWaypoint = useCallback((id: string) => {
    const d = journeyRef.current.daily;
    if (!d) return;
    const res = act('journeyReroll', { date: d.date, from: id });
    if (res.ok) setJourney(rerollDaily(journeyRef.current, id, gs.run));
  }, [act, gs]);

  // scale stage to fit window smoothly at native resolution ('fit') or strict integer multiples ('integer').
  // The view takes the window's shape (640x360 up to 768x400) so a browser window that is not exactly 16:9 has no bars;
  // game rules keep the 640x360 frame in its centre (see game/viewport.ts).
  const [scale, setScale] = useState(1); const [off, setOff] = useState({ x: 0, y: 0 }); const [view, setView] = useState({ w: VIEW_W, h: VIEW_H });
  stageScaleRef.current = scale;
  useEffect(() => {
    const fit = () => {
      const f = computeStageView(window.innerWidth, window.innerHeight, { stageScale: vp.stageScale, stageView: vp.stageView });
      if (setViewSize(f.w, f.h)) cam.init = false;   // a new view size: the camera re-centres at once instead of drifting there
      setScale(f.k);
      setOff({ x: f.x, y: f.y });
      setView(v => v.w === f.w && v.h === f.h ? v : { w: f.w, h: f.h });
    };
    fit();
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); if (setViewSize(VIEW_W, VIEW_H)) cam.init = false; };
  }, [vp.stageScale, vp.stageView]);
  const insetX = (view.w - VIEW_W) >> 1, insetY = (view.h - VIEW_H) >> 1;   // where the 640x360 frame sits in the view
  const scaleRef = useRef(scale); scaleRef.current = scale; const offRef = useRef(off); offRef.current = off;

  const findNearAnimal = (r: NonNullable<GameState['run']>) => {
    if (r.player.dead) return null;
    let best: typeof r.creatures[number] | null = null;
    let bestD = 2.8 * TILE;
    for (const m of r.creatures) {
      if (m.state === 'dead' || ((m as any).floor ?? 0) !== activeFloor(r)) continue;
      if (!m.husbandry?.tamed && !TAMING_SPECIES[m.type]) continue;
      const d = Math.hypot(m.x - r.player.x, m.y - r.player.y);
      if (d < bestD && (m.husbandry?.following || clearWallLine(r, r.player, m))) { bestD = d; best = m; }
    }
    return best;
  };

  const interact = (stairsOnly = false) => {
    const r = gs.run; if (!r || playerAtSea(r)) return;
    cancelBuildState();
    if ((stairsOnly || !target.current) && r.layoutId?.startsWith('veyra05-') && !r.player.dead && !r.player.vehicle && !panelRef.current) {
      const ww = getWindowWorld(r.layoutId);
      const tx = Math.floor(r.player.x / TILE), ty = Math.floor(r.player.y / TILE);
      const [ox, oy] = windowOrigin(r);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const stx = tx + dx, sty = ty + dy;
        const s = stairAt(ww.floors, r, stx, sty);
        if (!s || !clearWallLine(r, r.player, { x: stx * TILE + 8, y: sty * TILE + 8 })) continue;
        const level = s.from === activeFloor(r) ? s.to : s.from;
        const landing = level === s.to ? [s.tx - ox, s.ty - oy] : [s.x - ox, s.y - oy];
        if (applyFloor(gs, ww, ww.floors, level, landing as [number, number], markDirty)) {
          resetRenderCaches(); cam.init = false; scheduleSave(); toast('Entered ' + s.label + ' · floor ' + level, 'ok'); rerender();
          return;
        }
      }
    }
    if (stairsOnly) return;
    const t = target.current;
    if (!t) {
      const anim = findNearAnimal(r);
      if (anim) act('husbandry', { cid: anim.id, op: anim.husbandry?.tamed ? 'lead' : 'tame' });
      return;
    }
    const e = t.eid ? r.entities[t.eid] : null;
    switch (t.kind) {
      case 'fire': act('douseTree', { tx: Math.floor(t.x/16), ty: Math.floor(t.y/16) }); return;
      case 'water': act('drink', { x: t.x, y: t.y }); return;
      case 'loot': act('observeLoot', { eid: t.eid }); setPanel({ kind: 'container', eid: t.eid }); return;
      case 'recycler': case 'bag': case 'cart': case 'vehicle': setPanel({ kind: 'container', eid: t.eid }); return;
      case 'airdrop': { const res=act('openAirdrop',{eid:t.eid}); if(res.ok){setPanel({kind:'container',eid:t.eid});} return; }
      case 'cash': { const res = act('openCash', { eid: t.eid }); if (res.ok) { setPanel({ kind: 'container', eid: t.eid }); } return; }
      case 'vendor': setPanel({ kind: 'vendor', eid: t.eid }); return;
      case 'door': act('door', { eid: t.eid }); act('observeGate', { eid: t.eid }); return;
      case 'drop': act('pickup', { eid: t.eid }); return;
      case 'g1b:chest': case 'g1b:card': { const res = act('g1bOpen', { eid: t.eid }); if (res.ok) { act('observeLoot', { eid: t.eid }); setPanel({ kind: 'container', eid: t.eid }); } return; }
      case 'g1b:gen': { const res = act('g1bGenerator', { eid: t.eid }); if (res.ok || !/out of reach/i.test((res as any).reason ?? '')) act('observeGate', { eid: t.eid }); return; }
      case 'gen': act('generator', { eid: t.eid }); act('observeGate', { eid: t.eid }); return;
      case 'evac': setPanel({ kind: 'evac', eid: t.eid }); return;
      case 'human': if (t.eid) setPanel({ kind: 'human', actorId: t.eid }); return;
    }
    if (e && e.kind === 'struct') {
      const d = STRUCTS[e.type!];
      if (e.type!.startsWith('door')) act('door', { eid: e.id });
      else if (e.type === 'power_switch') act('wireSwitch', { eid: e.id });
      else if (e.type === 'ir_sensor') act('irSensorToggle', { eid: e.id });
      else if (e.type === 'bear_trap') act('bearTrapSet', { eid: e.id });
      else if (e.type === 'escrow') setPanel({ kind: 'escrow', eid: e.id });
      else if (e.type === 'bed_straw' && (e.hp ?? 0) > 0) setPanel({ kind: 'rest', eid: e.id });
      else if (e.type === 'claim') setPanel({ kind: 'container', eid: e.id });
      else if (e.type === 'garden' || e.workLight || (e.owner?.startsWith('com:') && d.layer==='wall')) setPanel({ kind: 'container', eid: e.id });
      else if (e.type === 'barrel') act('barrel', { eid: e.id });
      else if (d.station || d.slots) setPanel({ kind: 'container', eid: e.id });
    }
  };

  // input
  useEffect(() => {
    const keyMap: Record<string, keyof Input> = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
    const toggle = (k: PanelState['kind']) => { cancelBuildState(); coreAimRef.current=null; setCoreAim(null); inp.current.skill=undefined; inp.current.cancel=true; setPanel(p => (p?.kind === k ? null : { kind: k })); setSel(null); };
    const down = (e: KeyboardEvent) => {
      if (qaDayBusyRef.current) { e.preventDefault(); return; }
      if (e.target instanceof HTMLElement && (e.target.matches('input, textarea, select') || e.target.isContentEditable)) { if (e.code === 'Escape') e.target.blur(); return; }
      initAudio(); const r = gs.run; if (!r) return;
      if (playerAtSea(r)) { if (e.code === 'Escape') setPanel(current=>current ? null : {kind:'menu'}); return; }
      if (keyMap[e.code]) { if (!panelRef.current) (inp.current as any)[keyMap[e.code]] = true; e.preventDefault(); return; }
      if (e.code === 'Tab') {
        // The Survivor screen promises keyboard use ("Enter pick/place"); its slots are focusable, so Tab must reach them.
        // Everywhere else Tab still toggles the Skills panel.
        const k = panelRef.current?.kind; if (k === 'inv' || k === 'craft') return;
        e.preventDefault(); toggle('skills'); return;
      }
      if (e.code === 'F9') {
        if (!QA_BUILD) return;                 // the player build has no QA lab behind any key
        e.preventDefault();
        if (onInspect && (gs as any).__ephemeralInspect) { onInspect(); return; }
        if (!qaMode) {
          if (onInspect && r.qaUsed) { onInspect(); return; }
          toast('Visual QA is isolated. Launch it from the Title screen.');
          return;
        }
        setQaOpen(v => !v); sfx({ type: 'ui' }); return;
      }
      if (e.repeat) return;
      if (buildModeRef.current && !panelRef.current && (e.code === 'KeyF' || e.code === 'KeyR')) {
        // Build hammer: F toggles "wall it in" / "roof the whole floor"; R turns a house template a quarter turn.
        if (e.code === 'KeyF') { hammer.current.fill = !hammer.current.fill; setHammerFill(hammer.current.fill); }
        else hammer.current.turns = (hammer.current.turns + 1) & 3;
        hammer.current.key = ''; sfx({ type: 'ui' }); e.preventDefault(); return;
      }
      switch (e.code) {
        case 'Space': if (!panelRef.current) { if (buildRef.current) cancelBuildState(); inp.current.roll = true; } e.preventDefault(); break;
        case 'KeyQ': case 'KeyE': {
          const s=activeStack(r);
          if(!r.player.vehicle && s && ITEMS[s.key]?.creatorCore && !coreAimRef.current && !panelRef.current && !r.player.dead && !r.player.action){const aim={mode:e.code==='KeyQ'?'refined' as const:'signature' as const,uid:s.uid,code:e.code};coreAimRef.current=aim;setCoreAim(aim);e.preventDefault();}
          else if(e.code==='KeyE' && !ITEMS[s?.key||'']?.creatorCore && !panelRef.current) interact();
          break;
        }
        case 'KeyF': { if (panelRef.current) break; cancelBuildState(); if(r.player.vehicle){act('vehicleExit',{});break;} if(e.altKey){e.preventDefault();interact(true);break;} if(e.shiftKey || r.player.pulling){const c = valuesOf(r.entities).find(x => x.kind === 'cart' && onActiveFloor(r, x) && Math.hypot(x.x-r.player.x,x.y-r.player.y)<34); if(c) act('grabCart',{eid:c.id}); else if(r.player.pulling) act('grabCart',{eid:r.player.pulling}); else toast('No cart within reach.');} else if(target.current || r.layoutId?.startsWith('veyra05-')) { const c=!target.current && valuesOf(r.entities).find(x=>x.kind==='cart' && onActiveFloor(r, x) && Math.hypot(x.x-r.player.x,x.y-r.player.y)<34); if(c) act('grabCart',{eid:c.id}); else interact(); } else {const c=valuesOf(r.entities).find(x=>x.kind==='cart' && onActiveFloor(r, x) && Math.hypot(x.x-r.player.x,x.y-r.player.y)<34);if(c)act('grabCart',{eid:c.id});} break; }
        case 'KeyI': case 'KeyC': cancelBuildState(); fieldActionsRef.current.add('survivor'); toggle(e.code === 'KeyC' ? 'craft' : 'inv'); break;
        case 'KeyM': toggle('map'); break;
        case 'KeyN': toggle('notes'); break;
        case 'KeyJ': toggle('journey'); break;
        case 'KeyT': {
          cancelBuildState();
          const anim = !panelRef.current ? findNearAnimal(r) : null;
          if (anim) {
            act('husbandry', { cid: anim.id, op: e.shiftKey ? 'butcher' : anim.husbandry?.tamed ? 'lead' : 'tame' });
          } else {
            setPeek(v => !v); sfx({ type: 'ui' });
          }
          break;
        }
        case 'KeyB': if (buildModeRef.current) exitBuild(); else enterBuild(); break;
        case 'KeyG': setEditLayer(v => { const a=['auto','edge','obj','roof','floor']; return a[(a.indexOf(v)+1)%a.length]; }); break;
        case 'KeyU': enterBuild('upgrade'); break;
        case 'KeyX': enterBuild('reclaim'); break;
        case 'KeyV': enterBuild('repair'); break;
        case 'KeyR': { const selected=activeStack(r); const t = valuesOf(r.entities).find(x => x.type === 'research' && onActiveFloor(r, x) && Math.hypot(x.x - r.player.x, x.y - r.player.y) < 3 * TILE && clearWallLine(r, r.player, x)); if (t) setPanel({ kind: 'container', eid: t.id }); else toast('Research needs a Research Table within reach.'); break; }
        case 'Escape': if (buildModeRef.current || buildRef.current || reclaimRef.current || repairRef.current || upgradeRef.current) { cancelBuildState(); break; } if(coreAimRef.current || (r.player.action?.kind==='cast' && !r.player.action.done)){coreAimRef.current=null;setCoreAim(null);inp.current.skill=undefined;inp.current.cancel=true;break;} if (panelRef.current && getKeyboardPick()) { clearSlotInteraction(); setSel(null); break; } if (panelRef.current) setPanel(null); else setPanel({ kind: 'menu' }); setSel(null); break;
        default: {
          const dm = e.code.match(/^Digit(\d)$/); if (!dm) break;
          const n = +dm[1];
          if (buildModeRef.current) {
            const i=n===0?9:n-1;
            if(isTemplateTool(buildToolRef.current)){if(HOUSE_TEMPLATES[i])applyTool(`tpl:${HOUSE_TEMPLATES[i].id}`);break;}
            const page=Object.values(BUILD_PAGES).find(parts=>
              (parts as readonly string[]).includes(buildToolRef.current)) ?? BUILD_PAGES.Foundation;
            if(page[i])applyTool(page[i] as BuildTool);
            break;
          }
          if (n < 1 || n > 8) break;
          // Hover (or keyboard-focus) a slot in any open container and press 1-8: move/swap onto that quickbar slot.
          const focusedEl = !getHoverSlot() && document.activeElement instanceof HTMLElement ? document.activeElement.closest('[data-dslot]') as HTMLElement | null : null;
          const hv = getHoverSlot() ?? (focusedEl?.dataset.c ? { c: focusedEl.dataset.c, slot: Number(focusedEl.dataset.s) } : null);
          if (panelRef.current && hv && !(hv.c === 'inv' && hv.slot === n - 1)) { act('move', { from: hv.c, fs: hv.slot, to: 'inv', ts: n - 1 }); break; }
          if (!panelRef.current) selectQuickbar(n - 1);
        }
      }
    };
    const up = (e: KeyboardEvent) => { if (keyMap[e.code]) (inp.current as any)[keyMap[e.code]] = false; const a=coreAimRef.current;if(a && a.code===e.code){coreAimRef.current=null;setCoreAim(null);const selected=gs.run && activeStack(gs.run);if(!panelRef.current && selected?.uid===a.uid && gs.run && !gs.run.player.dead){const vx=Math.round(cam.x),vy=Math.round(cam.y),spirit=selected.key==='core_demon' && a.mode==='signature';const dest=spiritTarget.current;if(spirit && (!dest||dest.uid!==a.uid)){toast('Open M and select explored safe ground first.');return;}inp.current.skill=a.mode;inp.current.skillAim={uid:a.uid,slot:gs.run.player.active,mx:spirit?dest!.x:mouse.current.x+vx,my:spirit?dest!.y:mouse.current.y+vy,viewX:vx+viewInsetX(),viewY:vy+viewInsetY()};}} };
    const blur = () => { cancelBuildState(); const i = inp.current; i.up = i.down = i.left = i.right = i.attack = false; i.skill=undefined;i.cancel=true;coreAimRef.current=null;setCoreAim(null); };
    const wheel = (e: WheelEvent) => { const r = gs.run; if (!r || panelRef.current || playerAtSea(r)) return; if (buildModeRef.current) { setBuildTool(t => { const all: BuildTool[] = [...BUILD_KIT, 'upgrade', 'repair', 'reclaim']; const nx = all[(all.indexOf(t) + (e.deltaY > 0 ? 1 : all.length - 1)) % all.length]; applyTool(nx); return nx; }); return; } selectQuickbar((r.player.active + (e.deltaY > 0 ? 1 : 7)) % 8); };
    const vis = () => { if (document.hidden) { if (!qaMode) { if (saveSync(gs)) flushJourney(gs, false, journeyRef.current); void save(gs); } blur(); } };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur); window.addEventListener('wheel', wheel, { passive: true }); document.addEventListener('visibilitychange', vis); window.addEventListener('beforeunload', vis as any);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); window.removeEventListener('wheel', wheel); document.removeEventListener('visibilitychange', vis); window.removeEventListener('beforeunload', vis as any); };
  }, [gs, cancelBuildState, selectQuickbar]);

  // Never resume an uncommitted Creator cast after a saved/reopened UI.
  useEffect(() => { const a=gs.run?.player.action; if(a?.kind==='cast' && a.coreUid && !a.done) gs.run!.player.action=null; }, [gs]);
  useEffect(() => { if(panel){cancelBuildState();coreAimRef.current=null;setCoreAim(null);inp.current.skill=undefined;inp.current.cancel=true;inp.current.attack=false;inp.current.up=inp.current.down=inp.current.left=inp.current.right=false;} }, [panel, cancelBuildState]);

  // VFX showcase hotkeys (active ONLY when QA preset `vfx_showcase` sets VFX_TEST_KIT = true):
  // F6 summon next Veyra side boss beside player, F7 heal + reload all 7 Cores, F8 Spirit warp to cursor.
  useEffect(() => {
    if (!VFX_TEST_KIT) return;
    let idx = 0;
    const onKey = (ev: KeyboardEvent) => {
      const r = gs.run; if (!r) return;
      const p = r.player;
      if (ev.code === 'F6') {
        ev.preventDefault();
        const grid = vfxBlockGrid(r);
        const name = vfxTestSummonBoss(r, idx++, (tx, ty) => grid[ty * WW + tx] === 0);
        if (name) { p.hp = BAL.player.maxHp; toast('Summoned Side Boss: ' + name, 'ok'); }
        else toast('No open tile beside you to summon a Side Boss.');
      } else if (ev.code === 'F7') {
        ev.preventDefault();
        p.hp = BAL.player.maxHp; p.stamina = BAL.player.maxStamina; p.hunger = 100; p.thirst = 100;
        for (const s of r.custody.inv.slots) if (s && ITEMS[s.key]?.creatorCore) { s.lvl = 3; s.dur = 300; delete s.cd; delete s.upg; }
        toast('Restored vitals; all 7 Creator Cores set to Lv3, full durability.', 'ok');
      } else if (ev.code === 'F8') {
        ev.preventDefault();
        const targetBoss = r.creatures.find(c => c.state !== 'dead' && (c.sideBoss || c.elder)) || r.creatures.find(c => c.state !== 'dead');
        if (targetBoss && vfxTestWarp(gs, targetBoss)) toast('Warped beside ' + (CREATURES[targetBoss.type]?.name || targetBoss.type), 'ok');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  }, [gs, qaPreset, toast]);

  // main loop
  useEffect(() => {
    const cv = cvRef.current; const g = cv?.getContext('2d'); if (!cv || !g) return; g.imageSmoothingEnabled = false;
    const keepCrisp = () => { if (g.imageSmoothingEnabled) g.imageSmoothingEnabled = false; };   // resizing the canvas resets its drawing state
    void pfx.initPfx(); vfxDirector.init();
    const meter = createFrameMeter(); let meterPrev = 0, meterSim = 0, meterDraw = 0;
    let last = performance.now(); let raf = 0; let uiAcc = 0, prebuildAcc = 1000, ambAcc = 0; let autosavedAt = last, movedAt = last, frameGap = 16.7, frameAt = last; let ended = false;
    const loop = (t: number) => {
      // Cap animation/input physics only; tick catches up autonomous wall time from lastSimAt.
      raf = requestAnimationFrame(loop); const dt = Math.min(50, t - last); last = t; const now = Date.now();
      const meterOn = !!meterRef.current, meterStart = meterOn ? performance.now() : 0, meterGap = t - meterPrev; meterPrev = t;
      if (!gs.run) { if (!ended) { ended = true; if (!qaMode) save(gs); onRunEnd(); } return; }
      if (qaDayBusyRef.current) return;
      { const ta = touchAim.current, tp = gs.run?.player; if (ta && tp) mouse.current = { x: tp.x - Math.round(cam.x) + ta.x * 56, y: tp.y - Math.round(cam.y) + ta.y * 56 }; }
      const i = inp.current; i.mx = mouse.current.x + Math.round(cam.x); i.my = mouse.current.y + Math.round(cam.y); i.viewX=Math.round(cam.x)+viewInsetX(); i.viewY=Math.round(cam.y)+viewInsetY();   // "in view" for game rules is the 640x360 frame, whatever the window shows
      let simDt = dt; if (hitstop.current > 0) { hitstop.current -= dt; simDt = dt * 0.08; }
      const phaseBefore = phaseOf(gs.run, now);
      const wasDead = gs.run.player.dead;
      { const at = meterOn ? performance.now() : 0; tick(gs, i, simDt, now); if (meterOn) meterSim = performance.now() - at; } i.attackPressed = false; i.roll = false; i.cancel = false; i.skill=undefined; i.skillAim=undefined;
      if (!gs.run) return;
      const phaseAfter = phaseOf(gs.run, now);
      if (!phaseWatch.current || phaseWatch.current.runId !== gs.run.id) phaseWatch.current = { runId: gs.run.id, phase: phaseAfter };
      else if (phaseWatch.current.phase !== phaseAfter) {
        phaseWatch.current.phase = phaseAfter;
        const cine = phaseAfter === 'danger' ? ragnarokCinematic(gs.run.id) : phaseAfter === 'awakening' ? eldersWakeCinematic(gs.run.id) : null;
        if (cine) { setCines(c => c.some(x => x.id === cine.id) ? c : [...c, cine]); setJourney(recordWorldMoment(journeyRef.current, gs.run.id, phaseAfter, cine.title, cine.detail, now)); }
        else { const event = experienceForPhase(phaseAfter, gs.run.id, now); if (event) { present(event); sfx({ type: 'banner' }); } }
      }
      // Death transfers the entire pack to a physical bag. Persist that custody
      // transition immediately instead of leaving a five-second rollback window.
      if (!wasDead && gs.run.player.dead) {
        sfx({ type: 'death' });
        if (!qaMode) {
          if (!saveSync(gs)) toast('Death save failed. Your changes are not confirmed on disk.', 'bad');
          void save(gs).then(ok => { if (!ok) toast('Death save failed. Your changes are not confirmed on disk.', 'bad'); });
        }
      }
      // VISUAL ARENA: connect committed engine receipts (presentation-cues.ts) to unified audio & UI cues
      const cues = deriveCues(gs.run.receipts, lastCueSeq.current);
      if (cues.length) {
        lastCueSeq.current = gs.run.receipts.at(-1)?.seq ?? lastCueSeq.current;
        // ATTENTION: fold one receipt batch into proportional feedback (L3 flares, L5 cinematics) before the feed sees it.
        const runNow = gs.run;
        const dir = directCues(cues, runNow, type => valuesOf(runNow.entities).filter(e => e.kind === 'struct' && e.type === type && (!e.owner || e.owner === 'player')).length <= 1);
        for (const c of dir.cinematics) setCines(cur => cur.some(x => x.id === c.id) ? cur : [...cur, c]);
        if (dir.flares.length) heldFlares.current.push(...dir.flares);
        for (const cue of cues) {
          const event = dir.absorb.has(cue.receiptId) ? null : experienceFromCue(cue, gs.run);
          if (event) present(event);
        }
      }
      // SOUND: every receipt written since the last frame speaks once (game/sfx/route.ts says which slot). This is
      // where job-done, fuel-out, tool-broke, airdrop and cash sounds now come from, along with all the others.
      if ((gs.run.receipts.at(-1)?.seq ?? 0) > lastSfxSeq.current) {
        lastSfxSeq.current = receiptSounds(gs.run, lastSfxSeq.current, sfxContext(), sfxSpoken.current);
        sfxSpoken.current.clear();
      }
      // JOURNEY: receipt-cursor ingestion (immediately after new receipts, otherwise ~2.5 Hz for observed discoveries).
      journeyAcc.current += dt; if (cues.length || journeyAcc.current > 400) { journeyAcc.current = 0; runJourney(now); }
      // Cores are special only when their UID enters custody during this session; loading a save or QA preset is not a discovery.
      for (const sl of C(gs.run, 'inv').slots) {
        if (sl && ITEMS[sl.key]?.creatorCore && !seenCores.current.has(sl.uid)) {
          seenCores.current.add(sl.uid);
          present({ id: `core:${sl.uid}`, kind: sl.made ? 'forge' : 'relic', priority: 96, title: sl.made ? 'CREATOR CORE CRAFTED' : 'CREATOR CORE FOUND', detail: `${ITEMS[sl.key].name} · Lv${sl.lvl ?? 3} · LMB spends 1 Basic Energy`, icon: sl.key, accent: ITEMS[sl.key].essence === 'fire' ? '#ff8a3a' : ITEMS[sl.key].essence === 'water' ? '#7fd8ff' : ITEMS[sl.key].essence === 'spirit' ? '#d99bff' : '#91d66d', duration: 5200, source: 'engine', tier: 'stage' });
          sfx({ type: 'jrelic' });
        }
      }
      target.current = findInteract(gs, now);
      pfx.update(simDt,now);vfxDirector.update(simDt);pfx.tickStats(dt);
      consumeFX(e => { if(!vfxDirector.onEvent(e,gs)) pfxFromSimEvent(e); sfx(e); if(e.type==='spiritDepart'){spiritTarget.current=null;setToasts(t=>t.filter(v=>!v.text.startsWith('Destination set.')));toast('Departed. The cart stays behind.');} else if(e.type==='spiritArrive'){setToasts(t=>t.filter(v=>!v.text.startsWith('Destination set.')&&!v.text.startsWith('Departed.')));toast('Arrived — Signature charge spent.','ok');scheduleSave();} else if (e.type === 'toast') toast(e.text); else if (e.type === 'hitstop') hitstop.current = Math.max(hitstop.current, e.ms); else if (e.type === 'banner') setBanner({ text: e.text, sub: e.sub, id: now }); else if (e.type === 'discover') setBanner({ text: e.name, sub: 'Discovered', id: now }); else if (e.type === 'region') setBanner(b => (b && now - b.id < 2500 ? b : { text: e.name, id: now })); else if (e.type === 'pickup') { fieldActionsRef.current.add('harvested'); scheduleSave(); } else if (e.type === 'struct.destroyed') scheduleSave(); });
      keepCrisp();
      const ghosts = buildModeRef.current && !panelRef.current && !playerAtSea(gs.run) ? hammerFrame(now, i.mx, i.my) : undefined;
      { const at = meterOn ? performance.now() : 0;
        if (!playerAtSea(gs.run)) draw(g, gs, now, dt, { buildType: buildRef.current, reclaim: reclaimRef.current || repairRef.current || upgradeRef.current, mouseX: i.mx, mouseY: i.my, target: target.current, time: t, working: panelRef.current?.kind === 'container', ghosts, ghostOnly: buildModeRef.current && (!!buildRef.current || isTemplateTool(buildToolRef.current) || !!hammer.current.pick?.edge) });
        if (meterOn) meterDraw = performance.now() - at; }
      // close container panels when walking away
      const P = panelRef.current; if (P?.eid && gs.run.entities[P.eid]) { const e = gs.run.entities[P.eid]; if ((Math.hypot(e.x - gs.run.player.x, e.y - gs.run.player.y) > 3.4 * TILE || (e.kind === 'struct' && !clearWallLine(gs.run, gs.run.player, e)))) setPanel(null); } else if (P?.eid && !gs.run.entities[P.eid]) setPanel(null);
      // VISUAL ARENA audio: listener follows the camera; music is scheduled at
      // 10 Hz and ambience/machines/mood are re-derived at 1 Hz from real state.
      setListener(cam.x + viewInsetX() + VIEW_W / 2, cam.y + viewInsetY() + VIEW_H / 2);
      uiAcc += dt; if (uiAcc > 100) { uiAcc = 0; rerender(); tickMusic(now); watchFast(gs.run, sfxWatch.current); }
      { const clock = performance.now(); frameGap += (Math.min(250, clock - frameAt) - frameGap) * 0.05; frameAt = clock; }   // smoothed real time between frames; above ~20 ms the game is missing its frame rate
      prebuildAcc += dt; if (prebuildAcc > 1000) { prebuildAcc = 0; prebuildRegions(gs.run, now, frameGap > 20); }
      // Timed autosave: taken at a quiet moment, at the latest AUTOSAVE_MAX_MS after the previous one (autosave-policy.ts).
      // (clock time, not frame time: on a slow machine frame time runs behind and would stretch the 20 s limit)
      { const pl = gs.run.player, inp0 = inp.current;
        if (Math.hypot(pl.vx, pl.vy) > 6 || inp0.up || inp0.down || inp0.left || inp0.right || inp0.attack) movedAt = t;
        const sinceLastMs = t - autosavedAt, stillMs = t - movedAt;
        if (sinceLastMs > AUTOSAVE_MIN_MS) {
          const rr = gs.run;
          const when = autosaveDecision({ sinceLastMs, panelOpen: !!panelRef.current, deadOrResting: pl.dead || !!rr.rest, stillMs,
            threatNear: stillMs >= AUTOSAVE_STILL_MS && rr.creatures.some(m => (m.state === 'chase' || m.state === 'attack' || m.state === 'tell') && Math.hypot(m.x - pl.x, m.y - pl.y) < 190) });
          if (when !== 'wait') { autosavedAt = t; if (!qaMode) void saveDetailed(gs, { light: when === 'light' }).then(reportSave); }
        } }
      // Frame meter (Menu > Display): written straight into its element twice a second; it costs nothing while it is off.
      if (meterOn) { const reading = meter.add({ gapMs: meterGap, simMs: meterSim, drawMs: meterDraw, workMs: performance.now() - meterStart }); const el = meterRef.current;
        if (reading && el) el.textContent = frameMeterLine(reading, { view: `${cv.width}×${cv.height} ×${Math.round(stageScaleRef.current * (window.devicePixelRatio || 1) * 100) / 100}`, objects: Object.keys(gs.run.entities).length + gs.run.creatures.length + Object.keys(gs.run.humanWorld?.people ?? {}).length }); }
      ambAcc += dt; if (ambAcc > 1000) {
        ambAcc = 0; setIssues(standingIssues(gs.run));
        // SOUND: background layers, machine and fire loops, body warnings, wildlife and the music mood, all re-derived
        // once a second from the real state of the run (game/sfx/director.ts).
        watchSecond(gs.run, now, sfxWatch.current);
      }
    };
    raf = requestAnimationFrame(loop);
    // Registered after the loop, so each of these runs after a frame of the loop: once two frames are drawn the world
    // is on screen and the "one moment" cover the title put up (ui/veil.tsx) can come down.
    let drew = requestAnimationFrame(() => { drew = requestAnimationFrame(gameDrew); });
    return () => { cancelAnimationFrame(raf); cancelAnimationFrame(drew); };
  }, [gs]);

  const onMouseMove = (e: React.MouseEvent) => { const s = scaleRef.current; mouse.current = { x: (e.clientX - offRef.current.x) / s, y: (e.clientY - offRef.current.y) / s }; };
  const onMouseDown = (e: React.MouseEvent) => {
    const shiftHeld = e.shiftKey; // B01: Shift+click in repair mode reinforces a wall/door with one Iron Plate
    initAudio(); const r = gs.run; if (!r || playerAtSea(r)) return; onMouseMove(e);
    if (e.button === 2) { cancelBuildState(); coreAimRef.current=null;setCoreAim(null);inp.current.skill=undefined;inp.current.cancel = true; return; }
    if (e.button !== 0) return;
    if ((e as any).nativeEvent) touchAim.current = null; // a real click or tap aims by itself; only the Hit button keeps the stick aim
    if (panel || coreAimRef.current) return;
    const wx = mouse.current.x + Math.round(cam.x), wy = mouse.current.y + Math.round(cam.y); const tx = Math.floor(wx / 16), ty = Math.floor(wy / 16);
    // Build hammer: the button going down starts a drag; the plan goes up when it is released (onMouseUp).
    if (buildMode && (buildType || isTemplateTool(buildTool))) { hammer.current.drag = { wx, wy }; hammer.current.key = ''; return; }
    if (buildType) {
      // The lock module goes into a door, and a thin door stands on a border: aim at the border nearest the pointer.
      const edge = buildType === 'door_powered' ? nearestEdge(wx, wy) : null, onEdge = edge && edgeAt(r, edge.tx, edge.ty, edge.side) ? edge : null;
      const packUid = placePackUidRef.current;
      const res = act('build', onEdge ? { struct: buildType, tx: onEdge.tx, ty: onEdge.ty, side: onEdge.side, packUid } : { struct: buildType, tx, ty, packUid });
      if (res.ok && packUid) cancelBuildState(); return;
    }
    if (upgradeMode || repairMode || reclaim) {
      const hit = pickPlaced(r, wx, wy, editLayer, upgradeMode); const ents = hit ? [hit] : [];
      if (hit && upgradeMode && shiftHeld) {
        // Every piece of this kind within reach, nearest first; each one is its own upgrade and pays its own cost.
        const same = valuesOf(r.entities).filter(x => x.kind === 'struct' && x.type === hit.type && onActiveFloor(r, x) && Math.hypot(x.x - r.player.x, x.y - r.player.y) <= 4.6 * TILE).sort((a, b) => Math.hypot(a.x - r.player.x, a.y - r.player.y) - Math.hypot(b.x - r.player.x, b.y - r.player.y));
        let done = 0; for (const x of same) if (quiet('upgradeStructure', { eid: x.id })) done++;
        if (done) { sfx({ type: 'build' }); scheduleSave(); toast(`Upgraded ${done} piece${done === 1 ? '' : 's'}`, 'ok'); rerender(); } else act('upgradeStructure', { eid: hit.id });
      }
      else if (ents[0]) act(upgradeMode ? 'upgradeStructure' : repairMode ? 'repairStructure' : 'reclaim', repairMode ? { eid: ents[0].id, material: shiftHeld ? 'iron_plate' : undefined } : { eid: ents[0].id });
      else if (reclaim && editLayer === 'auto') { const cart=valuesOf(r.entities).find(x=>x.kind==='cart'&&Math.hypot(x.x-wx,x.y-wy)<12); if(cart) act('reclaim',{eid:cart.id}); else toast('No matching structure there.'); }
      else toast('No matching structure there. Use G to change layer.'); return;
    }
    const s = activeStack(r);
    // PA1: a physical station pack selects its placement ghost. The raw inputs
    // were spent in Craft; the next successful Build consumes only this UID.
    inp.current.attackPressed = true; inp.current.attack = true;
  };
  const onMouseUp = () => {
    inp.current.attack = false;
    const h = hammer.current, r = gs.run; if (!h.drag || !r) return;
    const drag = h.drag; h.drag = null; h.key = '';
    const tool = buildToolRef.current; if (!buildModeRef.current || !((BUILD_KIT as readonly string[]).includes(tool) || isTemplateTool(tool))) return;
    const at = { wx: mouse.current.x + Math.round(cam.x), wy: mouse.current.y + Math.round(cam.y) };
    const plan = hammerPlan(r, tool, h.fill, h.turns, at, isTemplateTool(tool) ? null : drag);
    if (!plan.length) { toast(h.fill ? 'Nothing to add here.' : 'Point at the ground.', 'bad'); return; }
    if (plan.length === 1) { const p = plan[0]; act('build', { struct: p.type, tx: p.tx, ty: p.ty, side: p.side }); return; }
    const res = raisePlan(gs, plan, p => quiet('build', { struct: p.type, tx: p.tx, ty: p.ty, side: p.side }));
    if (res.left.length) { h.blueprint = normalizePlan([...h.blueprint, ...res.left.map(c => ({ type: c.type, tx: c.tx, ty: c.ty, side: c.side }))]); h.bpAt = 0; setBlueprintCount(h.blueprint.length); }
    if (res.built) { sfx({ type: 'build' }); scheduleSave(); }
    // One line, its parts joined by " · " so that each part is a phrase of the Vietnamese book.
    const why = waitHint(res.left.find(c => c.state === 'short')?.reason ?? res.left.find(c => c.state === 'far')?.reason ?? '');
    const parts = [res.built ? `Built ${res.built} piece${res.built === 1 ? '' : 's'}` : res.left.length ? 'Blueprint laid' : '', res.left.length ? `${res.left.length} wait as a blueprint` : '', res.left.length ? why : '', res.refused.length ? `${res.refused.length} cannot stand there` : ''].filter(Boolean);
    if (res.built || res.left.length) toast(parts.join(' · '), res.built ? 'ok' : 'info');
    else toast(res.refused[0]?.reason ?? 'Already built here.', 'bad');
    rerender();
  };

  // ---- touch: the stick and buttons fill the same Input and send the same key codes as mouse and keyboard ----
  const [sawTouch, setSawTouch] = useState(false);
  useEffect(() => { const f = () => setSawTouch(true); window.addEventListener('touchstart', f, { once: true, passive: true }); return () => window.removeEventListener('touchstart', f); }, []);
  const touchOn = vp.touchControls === 'on' || ((vp.touchControls ?? 'auto') === 'auto' && (sawTouch || isTouchDevice()));
  const touchApi: TouchApi = {
    onStick: d => {
      const i = inp.current;
      if (!d || panelRef.current) { i.up = i.down = i.left = i.right = false; return; }
      i.left = d.x < -0.38; i.right = d.x > 0.38; i.up = d.y < -0.38; i.down = d.y > 0.38;
      touchAim.current = d;
    },
    onAttack: down => {
      if (!down) { onMouseUp(); return; }
      const r0 = gs.run; if (!r0) return; const pl = r0.player;
      // aim assist: a thumb cannot point the way a mouse does, so Hit turns to the nearest creature within reach
      let best: { x: number; y: number } | null = null, bd = 72;
      for (const m of r0.creatures) { if (m.state === 'dead' || ((m as any).floor ?? 0) !== activeFloor(r0)) continue; const d = Math.hypot(m.x - pl.x, m.y - pl.y); if (d < bd) { bd = d; best = { x: (m.x - pl.x) / Math.max(d, 1e-6), y: (m.y - pl.y) / Math.max(d, 1e-6) }; } }
      if (best) touchAim.current = best;
      const ta = touchAim.current ?? { x: Math.cos(pl.aim), y: Math.sin(pl.aim) };
      const sx = pl.x - Math.round(cam.x) + ta.x * 56, sy = pl.y - Math.round(cam.y) + ta.y * 56;
      onMouseDown({ button: 0, shiftKey: false, clientX: offRef.current.x + sx * scaleRef.current, clientY: offRef.current.y + sy * scaleRef.current } as unknown as React.MouseEvent);
    },
    onKey: code => { initAudio(); window.dispatchEvent(new KeyboardEvent('keydown', { code })); window.dispatchEvent(new KeyboardEvent('keyup', { code })); },
  };

  // Automated Vehicle Choreography Demo for QA Lab [F9]:
  // approach -> mount -> accelerate -> steer -> stop -> dismount
  const runBikeDemo = useCallback(async () => {
    const rr = gs.run; if (!rr || bikeDemoState) return;
    const b = valuesOf(rr.entities).find(e => e.kind === 'vehicle' && e.vehicle);
    if (!b || !b.vehicle) { toast('Switch to Vehicle preset first.', 'bad'); return; }
    if ((b.hp ?? 0) <= 0) b.hp = BAL.motorbike.maxHp;
    if (b.vehicle.fuel <= 5) b.vehicle.fuel = 80;
    const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
    setQaOpen(false); // the drawer must not cover the actor while the creator watches the transition

    setBikeDemoState('1/5 Approaching bike on foot');
    for (let n = 0; n < 90 && Math.hypot(b.x - rr.player.x, b.y - rr.player.y) > 21; n++) {
      const dx = b.x - rr.player.x, dy = b.y - rr.player.y;
      inp.current.left = dx < -4; inp.current.right = dx > 4;
      inp.current.up = dy < -4; inp.current.down = dy > 4;
      await sleep(45);
    }
    inp.current.up = inp.current.down = inp.current.left = inp.current.right = false;
    await sleep(180);
    if (Math.hypot(b.x - rr.player.x, b.y - rr.player.y) > 27) {
      setBikeDemoState(null); toast('Could not reach the parked bike; its real collision route is blocked.', 'bad'); setQaOpen(true); return;
    }

    setBikeDemoState('2/5 Mounting saddle');
    const mounted = act('vehicleMount', { eid: b.id });
    if (!mounted.ok) { setBikeDemoState(null); toast(mounted.reason, 'bad'); setQaOpen(true); return; }
    await sleep(480);

    setBikeDemoState('3/5 Accelerating East');
    inp.current.right = true;
    await sleep(850);
    inp.current.right = false;

    setBikeDemoState('4/5 Steering South-West');
    inp.current.down = true;
    await sleep(550);
    inp.current.left = true;
    await sleep(550);
    inp.current.down = false; inp.current.left = false;
    await sleep(350);

    setBikeDemoState('5/5 Dismounting');
    const exited = act('vehicleExit', {});
    if (!exited.ok) { setBikeDemoState(null); toast(exited.reason, 'bad'); setQaOpen(true); return; }
    await sleep(700);
    setBikeDemoState(null); setQaOpen(true);
  }, [gs, bikeDemoState, act, toast]);

  const simulateQaOffline = useCallback(() => {
    if (!qaMode || !gs.run) { toast('Offline replay is available only in the isolated QA session.', 'bad'); return; }
    const r = gs.run; const now = Date.now();
    // Advance QA run clock cleanly by 6.5h and align lastSimAt so settle() executes the real 6.5h absence window.
    r.qaOffset += 6.5 * HOUR;
    r.qaUsed = true;
    r.clock.lastSimAt = now - 6.5 * HOUR;
    const result = settleWithReturn(gs, now);
    lastCueSeq.current = r.receipts.at(-1)?.seq ?? lastCueSeq.current; lastSfxSeq.current = lastCueSeq.current;
    if (result.report) setReturnHistory(recordReturnHistory(r, qaMode, result.report));
    const sev = result.report ? classifyOfflineReturn(result.report) : 'notable';
    if (sev === 'minimal' && result.report) {
      setReturnDigest(result.report);
      setPanel(null);
    } else {
      setReturnDigest(null);
      setPanel({ kind: 'report', lines: result.lines, report: result.report });
    }
    setQaOpen(false);
    rerender();
  }, [gs, qaMode, toast, rerender]);

  const finishQaDayWorker = useCallback((worker: Worker) => {
    if (qaDayWorkerRef.current !== worker) return;
    qaDayWorkerRef.current = null;
    worker.terminate();
    holdRegionPrebuild(false);
    qaDayBusyRef.current = false;
    setQaDayProgress(null);
  }, []);
  const cancelQaDay = useCallback(() => {
    const worker = qaDayWorkerRef.current;
    if (!worker) return;
    finishQaDayWorker(worker);
    toast('QA time step cancelled. The staged simulation was not applied.', 'ok');
  }, [finishQaDayWorker, toast]);
  const simulateQaDay = useCallback((hours: number) => {
    if (!qaMode || !gs.run) { toast('Time steps are available only in the isolated QA session.', 'bad'); return; }
    if (qaDayBusyRef.current) return;
    if (!Number.isFinite(hours) || hours <= 0 || hours > 336) { toast('Choose a QA time step from 0 to 336 hours.', 'bad'); return; }
    const startedAt = Date.now();
    const now = startedAt + hours * HOUR;
    gs.run.qaUsed = true;
    try {
      const snapshot = serializeSnapshot(gs);
      const packs = waitingRegionPacks();
      const request = { snapshot, now, packs, kept: keptRegionsWanted(gs.run, packs) };
      const worker = new Worker(new URL('../game/offline-return-worker.ts', import.meta.url), { type: 'module' });
      qaDayWorkerRef.current = worker;
      qaDayBusyRef.current = true;
      holdRegionPrebuild(true);
      setQaDayProgress({ hours, fraction: 0, regions: 0, startedAt });
      worker.onerror = event => {
        if (qaDayWorkerRef.current !== worker) return;
        finishQaDayWorker(worker);
        toast(`QA time step failed; the previous sandbox state is intact. ${event.message}`, 'bad');
      };
      worker.onmessage = ({ data }: MessageEvent<ReturnMessage>) => {
        if (qaDayWorkerRef.current !== worker) return;
        if (data.kind === 'progress') {
          setQaDayProgress(p => p && { ...p, fraction: data.fraction, regions: data.regions });
          return;
        }
        if (data.kind === 'failed') {
          finishQaDayWorker(worker);
          toast(`QA time step failed; the previous sandbox state is intact. ${data.reason}`, 'bad');
          return;
        }
        try {
          const next = selectSnapshots([data.snapshot]).gs;
          if (!next) throw new Error('The settlement returned an invalid sandbox snapshot.');
          Object.assign(gs, next);
          qaClockOffsetRef.current += hours * HOUR;
          if (gs.run && gs.run.layoutId?.startsWith('veyra05-')) {
            const world = getWindowWorld(gs.run.layoutId);
            syncFloor(gs, world, world.floors, markDirty);
          }
          if (gs.run && data.result.report) setReturnHistory(recordReturnHistory(gs.run, true, data.result.report));
          if (gs.run) {
            lastCueSeq.current = gs.run.receipts.at(-1)?.seq ?? lastCueSeq.current;
            lastSfxSeq.current = lastCueSeq.current;
          }
          finishQaDayWorker(worker);
          setQaOpen(false);
          setPanel({ kind: 'report', lines: data.result.lines, report: data.result.report });
          toast(`${hours} in-game hours settled through the offline worker.`, 'ok');
          rerender();
        } catch (error) {
          finishQaDayWorker(worker);
          toast(`QA time step could not be applied. ${error instanceof Error ? error.message : String(error)}`, 'bad');
        }
      };
      worker.postMessage(request);
    } catch (error) {
      const worker = qaDayWorkerRef.current;
      if (worker) finishQaDayWorker(worker);
      else { qaDayBusyRef.current = false; setQaDayProgress(null); holdRegionPrebuild(false); }
      toast(`QA time step could not start. ${error instanceof Error ? error.message : String(error)}`, 'bad');
    }
  }, [finishQaDayWorker, gs, qaMode, toast, rerender]);

  if (import.meta.env.VITE_SOH_QA === '1') (window as any).__soh = gs; // QA builds only: mutable state reference for drivers
  // QA read-only view: camera + stage transform + current interaction target (lets a driver aim the real mouse). No authority.
  (window as any).__sohView = () => ({ regions: regionPrebuildStats(), lastSave: lastSaveOutcome(), cam: { x: cam.x, y: cam.y }, view: { w: viewW, h: viewH }, ruleFrame: { x: inp.current.viewX, y: inp.current.viewY, w: VIEW_W, h: VIEW_H }, scale: scaleRef.current, off: offRef.current, target: target.current ? { kind: target.current.kind, label: target.current.label, eid: target.current.eid ?? null } : null });
  // QA fixture passthrough: used ONLY by disclosed browser fixtures (pack filling, cart placement). Gameplay still goes through dispatch.
  if (import.meta.env.VITE_SOH_QA === '1') (window as any).__sohQA = { // QA builds only: fixture helpers (all mutations via engine rules)
    act: (type: string, payload: Record<string, any> = {}) => act(type, payload),
    hammer: hammer.current,
    preparePack: () => qaPrepareFullPack(gs.run!), fillPack: () => qaFillPack(gs.run!), setSecuredCash: (n: number) => qaSetSecuredCash(gs, n),
  };
  (window as any).__sohJourney = () => journeyRef.current; // read-only QA view, no authority
  // QA builds only, read-only: the collision grid the player is moved against (one digit per tile of the current window), for a driver that draws it over a screenshot.
  if (import.meta.env.VITE_SOH_QA === '1') { (window as any).__sohPropArt = measureLandmarkArt; (window as any).__sohPropBoxes = () => gs.run ? [...propArtGrid(gs.run)] : []; }   // QA only, read-only: where each prop's art is (see prop-collision.ts)
  if (import.meta.env.VITE_SOH_QA === '1') (window as any).__sohBlock = () => gs.run ? Array.from(vfxBlockGrid(gs.run)).join('') : '';
  // A dispatched ending clears gs.run before the next animation frame.
  // Keep the same hooks even during that one render before the title takes over.
  const r = gs.run, now = Date.now();
  const hrs = r ? runHours(r, now) : 0;
  const fieldEval = r ? evaluateFieldNotes(r, now, fieldActionsRef.current, fieldNoteStore) : null;
  const nextStore = fieldEval?.nextStore;
  useEffect(() => {
    if (r && nextStore && nextStore !== fieldNoteStore) setFieldNoteStore(writeFieldNoteStore(r, qaMode, nextStore));
  }, [nextStore, fieldNoteStore, r, qaMode]);
  // Context only chooses WHICH open chapter the tracker offers (a survivor in reach, Ragnarok); it never gates anything.
  const lang = useLang();
  const trackView = r ? resolveTrack(journey, hrs, { nearSurvivor: nearSurvivorRef.current, ragnarok: r.achievements.includes('ragnarok') }) : null;
  // A suggestion that has actually been displayed counts as "seen" (never as progress).
  useEffect(() => { if (trackView?.ref.type === 'lesson' && lessonState(journeyRef.current, trackView.ref.id).status === 'unseen') { const id = trackView.ref.id; setJourney({ ...journeyRef.current, lessons: { ...journeyRef.current.lessons, [id]: { ...lessonState(journeyRef.current, id), status: 'seen' } } }); } }, [trackView?.ref.id]);
  // The world never pauses (it also runs while the player is away), so a panel must not hide an attack:
  // losing health behind an open panel raises a warning the panel cannot cover.
  const hpSeen = useRef<number | null>(null); const hurtWarnAt = useRef(0);
  useEffect(() => {
    const pl = r?.player; if (!pl) return;
    const prev = hpSeen.current; hpSeen.current = pl.hp;
    if (prev === null || pl.dead || !panelRef.current || pl.hp > prev - 0.5) return;
    const t = Date.now(); if (t - hurtWarnAt.current < 6000) return;
    hurtWarnAt.current = t; setHurtBehindPanel(t);
    toast('You are losing health. The world does not stop while this is open: press Esc.', 'bad');
  });
  // The destination picked on the chart [M]: shown while walking, put away on arrival.
  const dest = r ? destinationView(r, qaMode) : null;
  const destArrived = !!dest?.arrived && !!r && !r.player.dead;
  useEffect(() => {
    if (!destArrived || !dest || !r) return;
    storeDestination(r, qaMode, null);
    toast(dest.place.custom ? 'You reached the spot you marked.' : `Arrived: ${dest.place.name}`, 'ok');
  }, [destArrived]);
  if (!r || !fieldEval) return <div className="stage" />;
  const p = r.player, ph = phaseOf(r, now); const day = Math.floor(hrs / 24) + 1;
  const dtm = dayTime(r, now); const clock = `${String(Math.floor(dtm * 24)).padStart(2, '0')}:${String(Math.floor((dtm * 24 % 1) * 60)).padStart(2, '0')}`;
  const w = weatherAt(r, now); const slot = Math.floor((now - r.startedAt + r.qaOffset) / (BAL.weather.slotMinutes * 60000)); const next = weatherSlot(r.seed, slot + 1);
  const WICON: Record<string, string> = { clear: '☀', cloudy: '☁', rain: '☂', storm: '⚡', fog: '≋' };
  const engaged = r.creatures.find(m =>
    ((m as any).floor ?? 0) === activeFloor(r) &&
    m.state !== 'sleep' && m.state !== 'dead' &&
    Math.hypot(m.x - p.x, m.y - p.y) < 260 &&
    (m.elder || (m.sideBoss && (m.knows?.kind === 'sight' || m.hp < m.maxHp)))
  );
  const cart = p.pulling ? r.entities[p.pulling] : null;
  const bike=p.vehicle ? r.entities[p.vehicle] : null;
  const isVeyra05 = !!r.layoutId?.startsWith('veyra05-');
  const veyraWw = isVeyra05 ? getWindowWorld(r.layoutId!) : null;
  const nearStair = (() => {
    if (!veyraWw || p.dead || p.vehicle) return null;
    const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const stx = tx + dx, sty = ty + dy;
      const s = stairAt(veyraWw.floors, r, stx, sty);
      if (s && clearWallLine(r, p, { x: stx * TILE + 8, y: sty * TILE + 8 })) return { stair: s, x: stx * TILE + 8, y: sty * TILE + 8 };
    }
    return null;
  })();
  const contacts = !panel && !buildMode && !p.vehicle && r.humanWorld ? valuesOf(r.humanWorld.people).filter(h => humanContact(r, h, now)) : [];
  if (!panel && !buildMode) nearSurvivorRef.current = contacts.length > 0;
  const nearAnimal = findNearAnimal(r);
  const tgt = target.current; const targetEntity = tgt?.eid ? r.entities[tgt.eid] : undefined;
  const targetHp = targetEntity?.kind === 'struct' && targetEntity.hp !== undefined && targetEntity.maxHp !== undefined && targetEntity.hp < targetEntity.maxHp ? ` · HP ${Math.ceil(targetEntity.hp)}/${targetEntity.maxHp}` : '';
  const ts = tgt ? { x: tgt.x - Math.round(cam.x), y: tgt.y - Math.round(cam.y) } : nearStair ? { x: nearStair.x - Math.round(cam.x), y: nearStair.y - Math.round(cam.y) } : nearAnimal ? { x: nearAnimal.x - Math.round(cam.x), y: nearAnimal.y - Math.round(cam.y) } : null;
  const zone = veyraWw && activeFloor(r) !== 0 ? storeyLabel(veyraWw.floors, r) : (getWorld().zoneNames || ZONES)[getWorld().zone[Math.floor(p.y / 16) * WW + Math.floor(p.x / 16)]];
  const hoverX=Math.floor((mouse.current.x+Math.round(cam.x))/TILE), hoverY=Math.floor((mouse.current.y+Math.round(cam.y))/TILE);
  editLayerRef.current = editLayer;
  const hover = upgradeMode || repairMode || reclaim ? pickPlaced(r, mouse.current.x + Math.round(cam.x), mouse.current.y + Math.round(cam.y), editLayer, false) : undefined;
  const lockEdge=buildType==='door_powered'&&r?nearestEdge(mouse.current.x+Math.round(cam.x),mouse.current.y+Math.round(cam.y)):null,lockOn=lockEdge&&edgeAt(r!,lockEdge.tx,lockEdge.ty,lockEdge.side)?lockEdge:null;
  const placementReason=buildType?(lockOn?buildReason(gs,buildType,lockOn.tx,lockOn.ty,lockOn.side):buildReason(gs,buildType,hoverX,hoverY)):null;
  const cabinetSite=buildType==='claim'?claimAt(r,hoverX,hoverY):null;
  const cabinetForecast=cabinetSite?territoryForecast(r,cabinetSite):null;
  const placementStatus=buildType?(placementReason?placeHint(placementReason):buildType==='claim'
    ?T('Placement allowed','Có thể đặt',lang)
    :cabinetForecast
      ?`${T('Placement allowed','Có thể đặt',lang)} · ${T('cabinet coverage','vùng phủ Cabinet',lang)} ${cabinetForecast.funded?T('funded','đủ kinh phí',lang):T('unfunded','thiếu kinh phí',lang)}`
      :T(`Placement allowed · unprotected, decays in ~${BAL.territory.unprotectedCollapseHours}h`,`Có thể đặt · chưa được bảo vệ, tự sụp sau khoảng ${BAL.territory.unprotectedCollapseHours} giờ`,lang)):null;
  const placementStop=T('RMB/Esc stop','Chuột phải / Esc: hủy đặt',lang);
  const heldCash = countItem(r, 'inv', 'rcash'); const surf = SPEED_KEY[effTile(r, Math.floor(p.x / 16), Math.floor(p.y / 16))] || '';
  // ---------------- HUD ARBITRATION ----------------
  // One question per moment: what does the player need RIGHT NOW? Everything else steps back.
  //  · full-screen surfaces (Survivor, map, return report) own the screen: HUD cards, feed and centre theatre wait;
  //  · a docked panel (station, chest, vendor…) owns its side: context cards there are withdrawn;
  //  · combat (Elder in range, Core aim) withdraws comfort cards and the airdrop strip, keeps vitals + boss bar;
  //  · at most ONE context card (heat OR home) is shown, chosen by urgency; build mode prefers home.
  const fullScreen = panel?.kind === 'inv' || panel?.kind === 'craft' || panel?.kind === 'report' || panel?.kind === 'map' || panel?.kind === 'notes' || panel?.kind === 'journey';
  // a chest, a station or the trader opens the pack on the right, over the clock plate: the plate steps aside
  const sidePack = panel?.kind === 'container' || panel?.kind === 'vendor';
  const combatFocus = !!engaged || !!coreAim;
  const thermal = thermalStatusView(r, thermalEnvNow(r, now), p.warmth);
  const heatUrgent = thermal.cold || thermal.warmth < thermal.coldThreshold + 12 || (thermal.warmth < 70 && thermal.heaters.some(h => h.status === 'out_of_fuel' || h.status === 'blocked_by_wall'));
  const nearHome = !!nearestHomeStructure(r, Math.floor(p.x / 16), Math.floor(p.y / 16), 6);
  const homeAtRisk = nearHome && (() => { const n = nearestHomeStructure(r, Math.floor(p.x / 16), Math.floor(p.y / 16), 6)!; const st = homeStatus(r).structures.find(x => x.id === n.id); return !!st && (st.state !== 'funded' || st.damaged); })();
  const contextCard: 'heat' | 'home' | null = panel || combatFocus || p.dead || qaOpen ? null
    : buildMode ? (nearHome ? 'home' : null)
      : heatUrgent ? 'heat' : nearHome && (homeAtRisk) && !touchOn ? 'home' : null;
  const rigBottom = bike || cart ? 74 : 32;
  const updateFieldStore = (patch: Partial<FieldNoteStore>) => {
    setFieldNoteStore(cur => writeFieldNoteStore(r, qaMode, { ...cur, ...patch }));
  };
  const criticalEdge = !p.dead && !fullScreen && (p.hp < 25 || thermal.cold);
  // ---------------- JOURNEY / ATTENTION view model ----------------
  const wmVisible = !fullScreen && !p.dead && !qaOpen;
  const calmish = !combatFocus && p.hp >= 35;
  gateRef.current = { stamp: wmVisible && !panel && calmish, flare: !fullScreen && !combatFocus && !p.dead, cine: !fullScreen && !p.dead };
  const activeStamp = gateRef.current.stamp ? stamps[0] ?? null : null;
  const anchorKey = trackView?.anchor && !trackView.done ? JSON.stringify(trackView.anchor) : '';
  if (anchorKey && (anchorCache.current.key !== anchorKey || now - anchorCache.current.t > 500)) anchorCache.current = { t: now, key: anchorKey, v: findAnchor(r, trackView!.anchor, now) };
  const anchor = anchorKey ? anchorCache.current.v : null;
  const nearAnchor = !!anchor && trackView?.anchor?.kind === 'struct' && Math.hypot(anchor.x - p.x, anchor.y - p.y) < 5 * TILE;
  const wmMode: WaymarkMode = !calmish ? 'glyph' : peek || (nearAnchor && !buildMode) || (buildMode && !!trackView?.focus?.includes('build')) ? 'open' : 'compact';
  const blocked = trackView?.anchor?.kind === 'struct' && !anchor && !trackView.done ? (lang === 'vi' ? `Cần ${STRUCTS[trackView.anchor.types[0]]?.name ?? 'trạm'} của chính bạn trước — Xây [B].` : `Needs your own ${STRUCTS[trackView.anchor.types[0]]?.name ?? 'station'} first — Build [B].`) : null;
  const shownIssues = issues.filter(i => snoozed[i.id] !== i.sig);
  const unseenCount = journey.chronicle.filter(c => !c.seen).length;
  const track = (t: TrackRef) => { setJourney({ ...journeyRef.current, tracked: t, trackQuiet: !t }); sfx({ type: t ? 'pin' : 'ui' }); };
  const showBeacon = wmVisible && !panel && calmish && !!trackView && !trackView.done; // world-space guidance never collides with the HUD stamp
  const cine0 = cines[0] ?? null;


  const voyage = playerVoyage(r);
  // Why the skill being aimed cannot be cast (level, upgrade in progress, wear, cooldown, missing energy), or null. Same text the refusal toast gives on release.
  const coreAimStack = coreAim ? activeStack(r) : undefined;
  const coreAimWhy = coreAim && coreAimStack && coreAimStack.uid === coreAim.uid && ITEMS[coreAimStack.key]?.creatorCore ? coreCastBlock(r, coreAimStack, coreAim.mode, Date.now()) : null;
  return <div style={{ position: 'fixed', inset: 0, cursor: buildMode || buildType || reclaim || repairMode || upgradeMode ? 'cell' : 'crosshair' }} onMouseMove={onMouseMove} onMouseDown={onMouseDown} onMouseUp={onMouseUp} onContextMenu={e => e.preventDefault()}>
    {vp.frameMeter && <div ref={meterRef} className="frame-meter" data-notr aria-hidden="true">… fps</div>}
    <div ref={stageRef} className={`stage ${touchOn ? 'stage--touch' : ''}`} data-view={`${view.w}x${view.h}`} style={{ width: view.w, height: view.h, transform: `translate(${off.x}px, ${off.y}px) scale(${scale})`, '--hud-zoom': resolveHudScale(scale, vp, touchOn) } as React.CSSProperties}>
      <canvas ref={cvRef} className="px" width={view.w} height={view.h} style={{ width: view.w, height: view.h, imageRendering: 'pixelated' }} />
      {voyage ? <VoyageView trip={voyage} at={r.clock.lastSimAt} onMenu={()=>setPanel({kind:'menu'})} /> : <>
      {touchOn && !p.dead && !qaOpen && <TouchControls api={touchApi} panelOpen={!!panel} building={buildMode || !!buildType || reclaim || repairMode || upgradeMode} useLabel={tgt?.label ?? (nearStair ? nearStair.stair.label : null)} />}
      {criticalEdge && <div className={`danger-vignette ${vp.reduceFlash ? 'soft' : ''}`} aria-hidden="true" />}
      {panel && now - hurtBehindPanel < 2400 && <div className={`hurt-edge ${vp.reduceFlash ? 'soft' : ''}`} aria-hidden="true" />}

      {/* TOP-LEFT COLUMN: Vitals + Urgent Danger Rail + Thermal Context Card */}
      {/* A panel opens at the top of the stage: the two plates slim down to the strip above it, and a full-screen
          panel replaces the HUD altogether (its own toast rail and the red edge still report danger). */}
      <div className="hud hud-col hud-col--left" style={{ left: 4, top: 4, visibility: fullScreen ? 'hidden' : undefined }} onMouseDown={e => e.stopPropagation()}>
        <Vitals r={r} now={now} slim={!!panel} />
        {touchOn && !panel && !p.dead && !qaOpen && <TouchScreens api={touchApi} building={buildMode || !!buildType || reclaim || repairMode || upgradeMode} />}
        {isVeyra05 && !fullScreen && (() => { const [ax, ay] = playerGlobalAu(r); return <div className="chip" style={{ color: 'var(--info)', alignSelf: 'flex-start' }} title="Your position on the continent. The chart [M] uses the same numbers."><span data-notr>{`AU ${ax.toFixed(0)}, ${ay.toFixed(0)}`}</span>{activeFloor(r) !== 0 ? ` · Floor ${activeFloor(r)}` : ''}{veyraWw && activeFloor(r) !== 0 ? ` · ${zone}` : ''}</div>; })()}
        {!fullScreen && <UrgentAlerts r={r} cold={thermal.cold} />}
        {!fullScreen && !p.dead && <IssueRail issues={shownIssues} px={p.x} py={p.y} compact={combatFocus} onSnooze={i => setSnoozed(sn => ({ ...sn, [i.id]: i.sig }))} />}
        {contextCard === 'heat' && <ThermalStatusCard r={r} now={now} inline />}
      </div>

      {/* TOP-RIGHT COLUMN: Clock + Quick Controls + Ragnarok + Digest / Home / Field Notes */}
      <div className="hud hud-col hud-col--right" style={{ right: 4, top: 4, visibility: fullScreen || sidePack ? 'hidden' : undefined }} onMouseDown={e => e.stopPropagation()}>
        <WorldClock r={r} now={now} secured={gs.profile.securedCash} slim={!!panel} />
        <div style={{ display: panel ? 'none' : 'flex', gap: 3, alignItems: 'center' }}>
          {ph === 'calm' && hrs > 230 && <span className="chip pulse" style={{ color: 'var(--warn)' }}>RAGNAROK IN {(264 - hrs).toFixed(1)}h</span>}
          {!panel && !buildMode && contacts.length > 0 && <select aria-label="Nearby survivors" value="" className="btn sm" style={{maxWidth:120}} onChange={e => { if (e.target.value) setPanel({kind:'human', actorId:e.target.value}); }}>
            <option value="" disabled>{`Survivors (${contacts.length})`}</option>
            {contacts.map(h => <option key={h.actorId} value={h.actorId}>{h.name}{h.following ? ' · companion' : h.state === 'DOWNED' ? ' · downed' : ''}</option>)}
          </select>}
          {qaMode && <button className={`btn sm ${qaOpen ? 'gold' : ''}`} title="Visual Experience QA Lab [F9]" onClick={() => setQaOpen(v => !v)}>QA [F9]</button>}
          <button className={`btn sm jbtn ${panel?.kind === 'journey' ? 'gold' : ''}`} title="Journey ledger: Fieldcraft, Waypoints, Chronicle [J]" onClick={() => setPanel(pp => pp?.kind === 'journey' ? null : { kind: 'journey' })}>Journey [J]{unseenCount > 0 && <i>{unseenCount}</i>}</button>
          <button className={`btn sm ${panel?.kind === 'notes' ? 'gold' : ''}`} title="Contextual Field Notes & Reference [N]" onClick={() => setPanel(pp => pp?.kind === 'notes' ? null : { kind: 'notes' })}>Notes [N]</button>
          {returnHistory.length > 0 && <button className="btn sm" title="Review offline return chronicle" onClick={() => { setReturnDigest(null); setPanel(pp => pp?.kind === 'report' ? null : { kind: 'report', lines: [], report: returnHistory[0].report }); }}>Return</button>}
          <button className="btn sm" title="Mute everything" onClick={() => { const m = !getPrefs().muted; setPrefs({ muted: m }); setVolume(gs.profile.settings.volume, m || gs.profile.settings.muted); }}
            style={{ color: vp.muted ? 'var(--bad)' : 'var(--muted)' }}>{vp.muted ? 'OFF' : 'SFX'}</button>
          <button className="btn sm" title="Menu, offline forecast & presentation [Esc]" style={{ position: 'relative' }} onClick={() => setPanel(pp => pp?.kind === 'menu' ? null : { kind: 'menu' })}><Mark ch="☰" /></button>
        </div>
        {!panel && !combatFocus && <RagnarokStrip r={r} now={now} secured={gs.profile.securedCash} />}
        {!panel && !qaOpen && returnDigest && <ReturnDigest report={returnDigest} onExpand={() => { setPanel({ kind: 'report', lines: [], report: returnDigest }); setReturnDigest(null); }} onDismiss={() => setReturnDigest(null)} />}
        {contextCard === 'home' && <HomeStatusCard r={r} px={p.x} py={p.y} inline />}
        {wmVisible && !panel && <Waymark touch={touchOn} brief={buildMode} view={trackView} mode={wmMode} store={journey} stamp={activeStamp} blocked={blocked} lang={lang} onToggle={() => setPeek(v => !v)} onUntrack={() => track(null)} onOpenJournal={() => setPanel({ kind: 'journey' })} onJump={handleJump} />}
        {!panel && !buildMode && !combatFocus && !qaOpen && !returnDigest && !touchOn && contextCard !== 'home' && fieldEval.active && !activeStamp && wmMode !== 'open' && !(trackView && ['first_landfall', 'pack_and_craft'].includes(fieldEval.active.id)) && (
          <FieldNoteCard
            note={fieldEval.active}
            onDismiss={id => updateFieldStore({ dismissed: [...fieldNoteStore.dismissed, id] })}
            onOpenJournal={() => setPanel({ kind: 'notes' })}
            onMute={() => updateFieldStore({ muted: true })}
            onAction={['death_bag', 'spirit_blink', 'pack_and_craft', 'worn_tool', 'hunger_thirst'].includes(fieldEval.active.id)
              ? () => setPanel({ kind: ['death_bag', 'spirit_blink'].includes(fieldEval.active!.id) ? 'map' : 'inv' })
              : undefined}
          />
        )}
      </div>

      {/* TOP-CENTER UNIFIED ATTENTION STACK: Elder Boss -> Airdrop -> Core Aim -> Stage Plaques */}
      <div className="hud hud-col hud-col--center" style={{ left: '50%', transform: 'translateX(-50%)', top: 4, pointerEvents: 'none' }}>
        {engaged && <ElderBossHUD m={engaged} />}
        {!engaged && !fullScreen && valuesOf(r.entities).filter(e => e.kind === 'airdrop' && e.airdrop).map(e => <AirdropCard key={e.id} e={e} now={now} stacks={e.c ? C(r, e.c).slots.filter(Boolean).length : 0} />)}
        {coreAim && coreAimWhy && <div className="plate core-aim-chip core-aim-chip--blocked" data-testid="core-aim-blocked">{`${coreAimWhy} · RMB/Esc cancel`}</div>}
        {coreAim && !coreAimWhy && <div className="plate core-aim-chip" data-testid="core-aim-chip">
          {activeStack(r)?.key==='core_meteor' ? (coreAim.mode==='refined'?'Q: targeted meteor':'E: ten meteors in view') : activeStack(r)?.key==='core_dragon' ? (coreAim.mode==='refined'?'Q: fire tornado':'E: collect visible eligible foes') : activeStack(r)?.key==='core_demon' ? (coreAim.mode==='refined'?'Q: stationary beam':spiritTarget.current?.uid===activeStack(r)?.uid?'E: selected map destination':'E: select destination on M map') : activeStack(r)?.key==='core_mjolnir' ? (coreAim.mode==='refined'?'Q: five lightning strikes':'E: electrical attraction') : activeStack(r)?.key==='core_earthmother' ? (coreAim.mode==='refined'?'Q: ten trees on open ground':'E: binding roots and grass') : activeStack(r)?.key==='core_elsa' ? (coreAim.mode==='refined'?'Q: one-second ice ward':'E: freeze visible terrain') : (coreAim.mode==='refined'?'Q: timed bomb · release to throw':'E: burning projectile · release to cast')} · RMB/Esc cancel
        </div>}
        {cine0 && combatFocus && gateRef.current.cine && <CinematicLayer c={cine0} compact reduceMotion={vp.reduceFlash} onDone={() => setCines(c => c.slice(1))} />}
        {!fullScreen && !p.dead && !cine0 && !(combatFocus && experiences[0] && experiences[0].kind !== 'world' && experiences[0].kind !== 'warning') && <ExperienceStage events={experiences} onDismiss={dismissExperience} combatFocus={combatFocus || p.hp < 35} inline />}
        {banner && !experiences.length && !fullScreen && <div key={banner.id} className="banner" style={{ textAlign: 'center', pointerEvents: 'none', marginTop: 4 }} onAnimationEnd={() => setBanner(null)}><div className="title-font" style={{ fontSize: 18, color: '#ffe8b0', textShadow: '2px 2px 0 #2a1006, 0 0 8px #ff9a3a' }}>{banner.text}</div>{banner.sub && <div style={{ fontSize: 11, color: '#e0d0f0', textShadow: '1px 1px 0 #000' }}>{banner.sub}</div>}</div>}
      </div>

      <FieldPickupLayer items={fieldPickups} camX={Math.round(cam.x)} camY={Math.round(cam.y)} />
      {showBeacon && <WorldBeacon target={anchor} camX={Math.round(cam.x)} camY={Math.round(cam.y)} icon={trackView!.icon} />}
      {wmVisible && !panel && !engaged && !cine0 && dest && !dest.arrived && <DestinationBeacon dest={dest} camX={Math.round(cam.x)} camY={Math.round(cam.y)} />}
      <FlareLayer flares={flares} camX={Math.round(cam.x)} camY={Math.round(cam.y)} />
      {cine0 && !combatFocus && gateRef.current.cine && <CinematicLayer c={cine0} compact={false} reduceMotion={vp.reduceFlash} onDone={() => setCines(c => c.slice(1))} />}
      {coreAim && ['core_meteor','core_dragon','core_elsa'].includes(activeStack(r)?.key||'') && coreAim.mode==='signature' && <svg className="absolute" data-testid="signature-frame" width={view.w} height={view.h} style={{left:0,top:0,pointerEvents:'none'}}><rect x={insetX+2} y={insetY+2} width={VIEW_W-4} height={VIEW_H-4} fill="none" stroke="#ffd98a" strokeDasharray="4 3"/></svg>}
      {coreAim && !(activeStack(r)?.key==='core_demon' && coreAim.mode==='signature') && !(['core_meteor','core_dragon','core_elsa'].includes(activeStack(r)?.key||'') && coreAim.mode==='signature') && (()=>{const px=p.x-Math.round(cam.x),py=p.y-Math.round(cam.y),len=rayLen(r,p.x,p.y,p.aim,['core_meteor','core_dragon','core_elsa'].includes(activeStack(r)?.key||'')?Math.min(activeStack(r)?.key==='core_meteor'?180:157,Math.hypot(mouse.current.x+Math.round(cam.x)-p.x,mouse.current.y+Math.round(cam.y)-p.y)):coreAim.mode==='refined'?120:195);return <svg className="absolute" width={view.w} height={view.h} style={{left:0,top:0,pointerEvents:'none'}}><line x1={px} y1={py} x2={px+Math.cos(p.aim)*len} y2={py+Math.sin(p.aim)*len} stroke="#ffd98a" strokeWidth="1" strokeDasharray="4 3"/><circle cx={px+Math.cos(p.aim)*len} cy={py+Math.sin(p.aim)*len} r="4" fill="none" stroke="#ffd98a"/></svg>;})()}

      {/* interaction prompt */}
      {(tgt || nearStair || nearAnimal) && ts && !panel && !buildMode && <div className="prompt absolute" style={{ left: Math.max(60, Math.min(view.w - 60, Math.round(ts.x))), top: Math.round(ts.y) - 34, transform: 'translateX(-50%)', pointerEvents: 'none' }}>
        {/* E interacts unless a Creator Core is in hand (then E casts); F always interacts. Show the key the handbook teaches whenever it works. */}
        <span className="key">{bike ? 'F' : tgt || nearStair ? (ITEMS[activeStack(r)?.key || '']?.creatorCore ? 'F' : 'E') : 'T'}</span>
        {tgt ? tgt.label : nearStair ? nearStair.stair.label : (() => { const sexSym = (nearAnimal!.husbandry?.sex ?? deterministicAnimalSex(nearAnimal!.id)) === 'f' ? '♀' : '♂'; const spName = CREATURES[nearAnimal!.type]?.name || nearAnimal!.type; return nearAnimal!.husbandry?.tamed ? `${nearAnimal!.husbandry.following ? 'Release' : 'Lead'} ${sexSym} ${nearAnimal!.husbandry.stage === 'juvenile' ? 'Juvenile ' : ''}${spName} (${nearAnimal!.husbandry.penned ? 'Penned' : 'Open'} · FD ${Math.round(nearAnimal!.husbandry.hunger)}%) · [Shift+T] Butcher` : `Feed ${spName} (${sexSym})`; })()}
        {tgt && nearStair && <span> · [Alt+F] {nearStair.stair.label}</span>}
        {targetHp && <span style={{ color: 'var(--warn)' }}>{targetHp}</span>}
      </div>}

      {/* build helper */}
      {!buildMode && (buildType || reclaim || repairMode || upgradeMode) && <div className="panel absolute" style={{ left: '50%', marginLeft: -175, bottom: 38, width: 350, padding: '3px 6px', fontSize: 11, textAlign: 'center',lineHeight:1.1 }} onMouseDown={e => e.stopPropagation()}>{buildType ? <><b style={{color:'#ffd98a'}}>{T(`Place ${STRUCTS[buildType].name}`,`Đặt ${STRUCTS[buildType].name}`,lang)}</b> · {(STRUCTS[buildType].item ? [[STRUCTS[buildType].item!,1] as [string,number]] : STRUCTS[buildType].cost).map(([k,q])=>`${ITEMS[k].name} ${countItem(r,'inv',k)}/${q}`).join(' · ')}<br/><span style={{color:placementReason?'#ff9a8a':'#9ae0a0'}}>{placementStatus} · {placementStop}</span></> : <><b>{upgradeMode?'Upgrade':repairMode?'Repair':'Dismantle'}</b> · G layer: {editLayer} · {placementStop}<br/>{hover ? <span>{STRUCTS[hover.type!].name} · HP {Math.ceil(hover.hp||0)}/{hover.maxHp} · {hover.owner && hover.owner!=='player'?'not owned':'owned'}{upgradeMode && STRUCTURE_UPGRADES[hover.type!] ? ` → ${STRUCTS[STRUCTURE_UPGRADES[hover.type!]].name}: ${STRUCTS[STRUCTURE_UPGRADES[hover.type!]].cost.map(([k,q])=>`${ITEMS[k].name} ${countItem(r,'inv',k)}/${q}`).join(', ')}` : ''}{repairMode ? ` · Repair: ${STRUCTS[hover.type!].cost.map(([k,q])=>`${ITEMS[k].name} ${countItem(r,'inv',k)}/${Math.max(1,Math.ceil(q/4))}`).join(', ')}` : ''}{reclaim ? ` · Refund: ${STRUCTS[hover.type!].item ? ITEMS[STRUCTS[hover.type!].item!].name : STRUCTS[hover.type!].cost.map(([k,q])=>`${ITEMS[k].name} ${Math.floor(q*BAL.economy.reclaimRefund)}`).join(', ')}` : ''}</span> : 'Point at a structure; click to act.'}</>}</div>}

      {/* cargo + bottom-left event feed */}
      {(bike || cart) && !fullScreen && <div className="hud" style={{ left: 4, bottom: 32 }} onMouseDown={e => e.stopPropagation()}><RigStatus r={r} /></div>}
      {!fullScreen && !qaOpen && <EventFeed lines={feed} bottom={rigBottom} />}
      {!panel && !feed.length && <div className="absolute log-fallback" style={{ left: 4, bottom: `calc(${rigBottom}px * var(--hud-zoom, 1))` }}>{r.log.slice(-2).map((l, i) => { const age = now - l.t; if (age > 7500) return null; return <div key={i} className="logline" style={{ opacity: Math.max(0, 1 - age / 7500), color: l.tone === 'gold' ? 'var(--brassLit)' : l.tone === 'red' ? 'var(--bad)' : l.tone === 'blue' ? 'var(--info)' : 'var(--paper)' }}>{l.msg}</div>; })}</div>}

      {/* full-screen toast rail (when a modal covers the bottom hotbar) */}
      {/* under a full-screen panel the notices sit at the foot of the screen: the top row holds its tabs and the close button */}
      {fullScreen && <div className="absolute toast-rail" style={{ left: 0, right: 0, bottom: 6, pointerEvents: 'none', zIndex: 60 }}>{toasts.filter(t => now - t.t < 3200).map(t => <div key={t.id} className={`toast toastin ${t.tone === 'bad' ? 'bad' : t.tone === 'ok' ? 'ok' : ''}`}><span className="toast__mark">{t.tone === 'bad' ? '✕' : t.tone === 'ok' ? '✓' : '•'}</span><span>{t.text}</span></div>)}</div>}

      {/* BOTTOM-CENTER STACK: Toasts -> Core Reserve Strip -> Quickbar / BuildBar */}
      <div className="hud" style={{ left: '50%', transform: 'translateX(-50%)', bottom: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, zIndex: 25 }} onMouseDown={e => e.stopPropagation()}>
        {!fullScreen && !!toasts.filter(t => now - t.t < 3200).length && <div className="toast-rail" style={{ pointerEvents: 'none' }}>{toasts.filter(t => now - t.t < 3200).map(t => <div key={t.id} className={`toast toastin ${t.tone === 'bad' ? 'bad' : t.tone === 'ok' ? 'ok' : ''}`}><span className="toast__mark">{t.tone === 'bad' ? '✕' : t.tone === 'ok' ? '✓' : '•'}</span><span>{t.text}</span></div>)}</div>}
        {!buildMode && !panel && coreAim && <CoreReserveStrip r={r} />}
        {buildMode ? <BuildBar gs={gs} tool={buildTool} onPick={applyTool} checks={hammer.current.checks} summary={summarize(hammer.current.checks)} fill={hammerFill} onFill={() => { hammer.current.fill = !hammer.current.fill; hammer.current.key = ''; setHammerFill(hammer.current.fill); }} blueprint={blueprintCount} onClearBlueprint={() => { hammer.current.blueprint = []; hammer.current.bpGhosts = []; setBlueprintCount(0); }} hover={hover} />
          : !panel && !p.dead && <Hotbar r={r} onPick={selectQuickbar} onUse={i => act('useItem', { slot: i })} onOpenPack={() => { fieldActionsRef.current.add('survivor'); setPanel({ kind: 'inv' }); sfx({ type: 'ui' }); }} />}
      </div>

      {/* panels: a panel that throws is closed with a notice; the island keeps running underneath */}
      {/* Panels are laid out for 640x360: they live in a frame of that size in the middle of the view, so a wider
          window never moves or stretches them. A full-screen panel gets a dark surround instead of a strip of world. */}
      {fullScreen && (insetX > 0 || insetY > 0) && <div className="stage-scrim" aria-hidden="true" />}
      <div className="stage-frame" data-testid="stage-frame">
      <PanelGuard resetKey={panel ? `${panel.kind}:${panel.eid ?? panel.actorId ?? ''}` : ''} onError={() => { setPanel(null); toast('That panel could not be shown and was closed. Your game is still running.', 'bad'); }}>
      {(panel?.kind === 'inv' || panel?.kind === 'craft') && <SurvivorScreen api={api} initial="all" initialView={panel.kind === 'craft' ? 'work' : 'pack'} focusRecipe={panel.recipe} />}
      {panel?.kind === 'container' && panel.eid && <ContainerPanel api={api} eid={panel.eid} />}
      {panel?.kind === 'map' && <MapPanel api={api} qaSession={qaMode} teleportTarget={spiritTarget.current?.uid===activeStack(r)?.uid?spiritTarget.current:null} onTeleportSelect={activeStack(r)?.key==='core_demon' ? (x,y)=>{const reason=spiritDestination(r,x,y);if(reason){toast(reason,'bad');return;}spiritTarget.current={uid:activeStack(r)!.uid,x,y};toast('Destination set. Close the map, then hold and release E.','ok');} : undefined} />}
      {panel?.kind === 'notes' && <FieldNotesPanel
        matching={fieldEval.matching}
        store={fieldNoteStore}
        onDismiss={id => updateFieldStore({ dismissed: [...fieldNoteStore.dismissed, id] })}
        onRestore={id => updateFieldStore({ dismissed: fieldNoteStore.dismissed.filter(x => x !== id) })}
        onToggleMute={() => updateFieldStore({ muted: !fieldNoteStore.muted })}
        onClose={() => setPanel(null)}
      />}
      {panel?.kind === 'journey' && <JourneyLedger gs={gs} store={journey} now={now}
        onTrack={t => track(t)}
        onLesson={(id, st) => setJourney({ ...journeyRef.current, lessons: { ...journeyRef.current.lessons, [id]: { ...lessonState(journeyRef.current, id), status: st } } })}
        onReroll={rerollWaypoint}
        onSeen={() => setJourney(markChronicleSeen(journeyRef.current))}
        onClaimRequisition={!qaMode ? claimRequisition : undefined}
        onClaimChapter={!qaMode ? claimChapter : undefined}
        onJump={handleJump}
        onClose={() => setPanel(null)} onOpenNotes={() => setPanel({ kind: 'notes' })} />}
      {panel?.kind === 'skills' && <SkillsPanel api={api} />}
      {panel?.kind === 'menu' && <div className="panel absolute fadein scroll" style={{ left: 6, top: 34, width: 198, maxHeight: 306, overflowY: 'auto', padding: 6 }} onMouseDown={e => e.stopPropagation()}>
        <div className="panel-h" style={{ marginBottom: 4 }}>Presentation</div>
        <PresentationPanel />
      </div>}
      {panel?.kind === 'vendor' && panel.eid && <VendorPanel api={api} eid={panel.eid} />}
      {panel?.kind === 'escrow' && panel.eid && <EscrowPanel api={api} eid={panel.eid} />}
      {panel?.kind === 'rest' && panel.eid && <RestPanel api={api} eid={panel.eid} />}
      {panel?.kind === 'evac' && panel.eid && <EvacPanel api={api} eid={panel.eid} />}
      {panel?.kind === 'human' && panel.actorId && <HumanPanel key={panel.actorId} api={api} actorId={panel.actorId} onClose={() => setPanel(null)} />}
      </PanelGuard>
      </div>

      <DragGhost />
      {p.dead && <DeathRecoveryOverlay gs={gs} onRespawn={() => act('respawn')} />}
      {qaOpen && !p.dead && !panel && <QaSandboxDrawer
        gs={gs}
        activePreset={qaPreset}
        onSelectPreset={(id) => { if (onSwitchQaPreset) onSwitchQaPreset(id); }}
        onTriggerEvent={(ev, ek) => {
          if (ev === 'ragnarok') {
            const hours = Math.max(0, 264.05 - runHours(r, Date.now()));
            qaClockOffsetRef.current += hours * HOUR;
            r.qaUsed = true;
            toast('QA clock jumped to Ragnarok. This staged skip does not replay the elapsed world simulation.', 'ok');
            rerender();
            return;
          }
          const res = triggerQaEvent(gs, ev, Date.now(), ek);
          if (res.banner) present(stagedExperience(`qa:${ev}:${Date.now()}`, ev === 'awaken_elder' || ev === 'defeat_elder' || ev === 'overheat_elder' ? 'boss' : ev.includes('airdrop') ? 'world' : 'milestone', res.banner.text, res.banner.sub, ev.includes('airdrop') ? 'airdrop_open' : undefined));
          if (res.coreKey) sfx({ type: 'rare' });
          rerender();
        }}
        onCycleBike={() => { const st = qaCycleBikeState(r); toast(`Motorbike: ${st}`, 'ok'); rerender(); }}
        onRunBikeDemo={() => { void runBikeDemo(); }}
        onSimulateOffline={simulateQaOffline}
        bikeDemoState={bikeDemoState}
        onClose={() => setQaOpen(false)}
      />}
      </>}
      <div className="stage-frame">
      {panel?.kind === 'report' && <ReportPanel api={api} lines={panel.lines || []} report={panel.report ?? null} history={returnHistory} />}
      {panel?.kind === 'menu' && <MenuPanel api={api} qaMode={qaMode} returnHistory={returnHistory} onQaAdvance={simulateQaDay} qaAdvanceProgress={qaDayProgress} qaAdvanceElapsedMs={qaDayElapsedMs} qaAdvanceBusy={qaDayBusyRef.current} onSave={() => qaMode ? Promise.resolve(false) : save(gs)} onQuit={async () => { if (qaMode) { onExit(); return; } if (await save(gs)) onExit(); else toast('Save failed; staying in the run.', 'bad'); }} />}
      </div>
    </div>
    {qaDayProgress && <div style={{ position: 'fixed', inset: 0, zIndex: 10000, display: 'grid', placeItems: 'center', background: 'rgba(5,8,11,.86)', padding: 16 }}>
      <section className="panel" role="dialog" aria-modal="true" aria-labelledby="qa-day-title" style={{ width: 'min(420px, 92vw)', padding: 16 }}>
        <h2 id="qa-day-title" className="panel-h" style={{ marginTop: 0 }}>{qaDayProgress.hours === 336 ? T('Simulating +14 days (QA)', 'Đang mô phỏng +14 ngày (QA)', lang) : T(`Simulating +${qaDayProgress.hours}h (QA)`, `Đang mô phỏng +${qaDayProgress.hours} giờ (QA)`, lang)}</h2>
        <p style={{ fontSize: 12, lineHeight: 1.35 }}>{T('The worker is running the game’s real offline settlement. Keep this page open; cancel to keep the previous state unchanged.', 'Worker đang chạy settlement vắng mặt thật của game. Hãy giữ trang mở; hủy để giữ nguyên trạng thái trước bước mô phỏng.', lang)}</p>
        <progress aria-label={T('QA simulation progress', 'Tiến độ mô phỏng QA', lang)} {...(qaDayProgress.fraction > 0 ? { value: qaDayProgress.fraction } : {})} max={1} style={{ width: '100%' }} />
        <p aria-live="polite" style={{ fontSize: 11, margin: '8px 0' }}>{qaDayProgress.fraction <= 0
          ? T(`Preparing the world · ${qaDayProgress.regions} regions · ${Math.floor(qaDayElapsedMs / 1000)}s`, `Đang chuẩn bị thế giới · ${qaDayProgress.regions} vùng · ${Math.floor(qaDayElapsedMs / 1000)} giây`, lang)
          : T(`${Math.floor(qaDayProgress.fraction * 100)}% · ${qaDayProgress.regions} regions · ${Math.floor(qaDayElapsedMs / 1000)}s`, `${Math.floor(qaDayProgress.fraction * 100)}% · ${qaDayProgress.regions} vùng · ${Math.floor(qaDayElapsedMs / 1000)} giây`, lang)}</p>
        <button className="btn" onClick={cancelQaDay}>{T('Cancel QA step', 'Hủy bước QA', lang)}</button>
      </section>
    </div>}
    {import.meta.env.VITE_FX_TEST === '1' && <SpiritVfxEditor gs={gs} top={off.y + Math.round(62 * scale) + 4} right={Math.max(0, window.innerWidth - off.x - view.w * scale) + 8} viewport={{left:off.x,top:off.y,scale,width:view.w,height:view.h}} />}
  </div>;
}
void HOUR; void CREATURES;
