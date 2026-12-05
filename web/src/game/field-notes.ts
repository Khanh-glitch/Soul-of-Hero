import { BAL, type RunState } from './core';
import { ITEMS } from './catalog';
import { C, carryLimit, dayTime, invWeight, isRagnarok, nearestHomeStructure, homeStatus, runHours } from './engine';
import { activeStack } from './sim';
import { deathBagView } from './death-view';

export type FieldNoteCategory = 'survival' | 'craft' | 'shelter' | 'combat' | 'expedition';

export interface FieldNoteDef {
  id: string;
  category: FieldNoteCategory;
  title: string;
  keyHint: string;
  body: string;
  priority: number;
  when: (ctx: FieldNoteCtx) => boolean;
  autoResolve?: (ctx: FieldNoteCtx) => boolean;
}

export interface FieldNoteCtx {
  r: RunState;
  now: number;
  hrs: number;
  actions: Set<string>;
}

export interface FieldNoteStore {
  dismissed: string[];
  resolved: string[];
  triggered: string[];
  muted: boolean;
}

const qaMemory = new WeakMap<RunState, FieldNoteStore>();

const DEFAULT_STORE = (): FieldNoteStore => ({ dismissed: [], resolved: [], triggered: [], muted: false });

function storageKey(r: RunState): string {
  return `soh.field-notes.v1:${r.id}`;
}

export function readFieldNoteStore(r: RunState, qaSession: boolean): FieldNoteStore {
  if (qaSession) return qaMemory.get(r) ?? DEFAULT_STORE();
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(r)) || 'null');
    if (!raw || typeof raw !== 'object') return DEFAULT_STORE();
    return {
      dismissed: Array.isArray(raw.dismissed) ? raw.dismissed.filter((x: unknown) => typeof x === 'string') : [],
      resolved: Array.isArray(raw.resolved) ? raw.resolved.filter((x: unknown) => typeof x === 'string') : [],
      triggered: Array.isArray(raw.triggered) ? raw.triggered.filter((x: unknown) => typeof x === 'string') : [],
      muted: !!raw.muted,
    };
  } catch {
    return DEFAULT_STORE();
  }
}

export function writeFieldNoteStore(r: RunState, qaSession: boolean, next: FieldNoteStore): FieldNoteStore {
  const clean: FieldNoteStore = {
    dismissed: [...new Set(next.dismissed)].slice(0, 32),
    resolved: [...new Set(next.resolved)].slice(0, 32),
    triggered: [...new Set(next.triggered)].slice(0, 32),
    muted: !!next.muted,
  };
  if (qaSession) qaMemory.set(r, clean);
  else {
    try { localStorage.setItem(storageKey(r), JSON.stringify(clean)); } catch { /* ignore storage quota */ }
  }
  return clean;
}

const hasAny = (r: RunState, keys: string[]) => C(r, 'inv').slots.some(s => !!s && keys.includes(s.key));

export const FIELD_NOTES: FieldNoteDef[] = [
  {
    id: 'death_bag',
    category: 'expedition',
    title: 'Recover Fallen Gear',
    keyHint: 'M',
    body: 'Your last death bag is charted on Field Chart [M]. Prepare food and tools before heading back for it.',
    priority: 95,
    when: ({ r }) => deathBagView(r).status === 'present',
    autoResolve: ({ r }) => deathBagView(r).status !== 'present' && r.receipts.some(rc => rc.kind === 'death'),
  },
  {
    id: 'overloaded_pack',
    category: 'survival',
    title: 'Pack Overloaded',
    keyHint: 'B · F',
    body: 'Weight above carry limit slows movement. Drop excess, store in a Chest [B], or haul it with a Cart [F].',
    priority: 88,
    when: ({ r }) => invWeight(r) > carryLimit(r),
  },
  {
    id: 'cold_night_shelter',
    category: 'shelter',
    title: 'Cold & Exposure',
    keyHint: '1–8 · C · B · I',
    body: "Warmth is falling. Trees give Wood; boulders give Stone. Get close, aim, left-click. Craft Campfire in [C] > Deploy, select on Quickbar 1–8, then left-click nearby ground. Save extra Wood for fuel: stand beside it, press [E], click Wood in your pack. Unlit Campfires give no warmth. Build Walls + Roof [B] or wear warm gear [I].",
    priority: 86,
    when: ({ r, now }) => {
      const dtm = dayTime(r, now);
      const night = dtm < 0.25 || dtm > 0.78;
      return !r.player.sheltered && (r.player.warmth < 58 || (night && r.player.warmth < 78));
    },
    autoResolve: ({ r }) => !!r.player.sheltered && r.player.warmth >= 70,
  },
  {
    id: 'hunger_thirst',
    category: 'survival',
    title: 'Hunger & Thirst',
    keyHint: '1-8 · E',
    body: 'Select food or a water flask on Quickbar 1–8 and left-click to consume, or press E beside fresh river water.',
    priority: 82,
    when: ({ r }) => r.player.hunger < 62 || r.player.thirst < 62,
  },
  {
    id: 'worn_tool',
    category: 'craft',
    title: 'Worn Tool or Weapon',
    keyHint: 'I · C',
    body: 'A carried tool is near breaking or broken. Craft a replacement [C] or repair it at your Workbench [E] with the listed materials.',
    priority: 76,
    when: ({ r }) => C(r, 'inv').slots.some(s => !!s && !!ITEMS[s.key]?.dur && s.dur !== undefined && s.dur <= 4),
  },
  {
    id: 'spirit_blink',
    category: 'combat',
    title: 'Spirit Blink Destination',
    keyHint: 'M → E',
    body: 'Spirit Core signature needs a charted landing spot: open Field Chart [M], pick safe open ground, then hold and release E.',
    priority: 74,
    when: ({ r }) => activeStack(r)?.key === 'core_demon',
    autoResolve: ({ r }) => r.receipts.some(rc => rc.kind === 'core.commit' && rc.detail.includes('core_demon')),
  },
  {
    id: 'creator_core',
    category: 'combat',
    title: 'Creator Core Reserves',
    keyHint: 'Q · E',
    body: 'LMB fires Basic (1 Basic Energy). Lv2 unlocks hold Q (1 Refined Energy); Lv3 unlocks hold E (1 Refined Energy + 1 Essence). Energy is spent from your pack per cast; there is no reload. Upgrade and repair at your Workbench.',
    priority: 70,
    when: ({ r }) => C(r, 'inv').slots.some(s => !!s && !!ITEMS[s.key]?.creatorCore),
    autoResolve: ({ r }) => r.receipts.some(rc => rc.kind === 'core.commit' || rc.kind === 'core.load'),
  },
  {
    id: 'ragnarok_final',
    category: 'expedition',
    title: 'Ragnarok · Final 72h',
    keyHint: 'M · E',
    body: 'Sealed POI vaults are open and Elders stir. Secure Ragnarok coins in an Escrow Chest or reach the Evacuation Beacon.',
    priority: 68,
    when: ({ r, now }) => isRagnarok(r, now),
  },
  {
    id: 'base_and_cabinet',
    category: 'shelter',
    title: 'Territory & Stations',
    keyHint: 'E · V',
    body: 'Interact [E] with stations to fuel or queue work. Keep your Territory Cabinet stocked so walls do not decay; V repairs.',
    priority: 60,
    when: ({ r }) => {
      const ptx = Math.floor(r.player.x / 16), pty = Math.floor(r.player.y / 16);
      const near = nearestHomeStructure(r, ptx, pty, 7);
      if (!near) return false;
      const hs = homeStatus(r);
      return hs.cabinets.some(c => c.state !== 'funded') || hs.structures.some(s => s.state !== 'funded');
    },
  },
  {
    id: 'pack_and_craft',
    category: 'craft',
    title: 'Pack, Quickbar & Craft',
    keyHint: 'I · C',
    body: 'Open Survivor [I / C] to craft tools, inspect stats, or drag items onto Quickbar 1–8. Backpack sorts keep 1–8 safe.',
    priority: 52,
    when: ({ r, actions }) => !actions.has('survivor') && hasAny(r, ['wood', 'stone', 'fiber']),
    autoResolve: ({ actions, r }) => actions.has('survivor') || r.receipts.some(rc => rc.kind === 'craft.hand'),
  },
  {
    id: 'first_landfall',
    category: 'survival',
    title: 'First Landfall',
    keyHint: 'WASD · LMB · E',
    body: 'No quests here — choose your own survival path. Move with WASD. Trees give Wood, boulders Stone and bushes Fiber; aim at the trunk or target and swing LMB with your Stone Axe. Press E to interact or drink.',
    priority: 40,
    when: ({ hrs, actions, r }) => hrs < 0.25 && !actions.has('harvested') && !r.receipts.some(rc => rc.kind === 'harvest' || rc.kind === 'craft.hand'),
    autoResolve: ({ actions, r }) => actions.has('harvested') || r.receipts.some(rc => rc.kind === 'harvest' || rc.kind === 'craft.hand'),
  },
];

export const FIELD_REFERENCE_GROUPS: { title: string; items: [string, string][] }[] = [
  { title: 'Movement & Action', items: [['WASD / Arrows', 'Move'], ['LMB', 'Swing tool / Attack / Use'], ['Space', 'Dodge roll'], ['E', 'Interact / Drink / Open'], ['F', 'Grab Cart / Mount or Exit Bike']] },
  { title: 'Quickbar & Pack', items: [['1–8 / Wheel', 'Select Quickbar slot'], ['I / C', 'Survivor Pack & Crafting'], ['Hover + 1–8', 'Assign slot to Quickbar'], ['Sort Pack', 'Sorts slots 9–24; protects 1–8']] },
  { title: 'Build & Base', items: [['B', 'Toggle Build Mode'], ['U / V / X', 'Upgrade / Repair / Dismantle'], ['G', 'Cycle structure layer'], ['E on Cabinet', 'Deposit upkeep materials']] },
  { title: 'Cores & Navigation', items: [['Q / E (hold)', 'Refined / Signature Core skill'], ['Workbench', 'Upgrade / repair a Creator Core'], ['M', 'Field Chart (Continent ↔ Sector)'], ['J / N / Esc', 'Journey Ledger / Notes / Menu']] },
  { title: 'Husbandry & Waymark', items: [['T (near animal)', 'Feed / Tame / Command animal'], ['⇧T (near tamed)', 'Toggle Follow / Stay'], ['T (open field)', 'Peek Journey Waymark'], ['Walk on Stairs', 'Change floor (B1 · F1 · F2)']] },
];

/** Vietnamese presentation text (ids, triggers and rules are unchanged; item and structure names stay English). */
export const FIELD_NOTES_VI: Record<string, { title: string; body: string }> = {
  death_bag: { title: 'Lấy lại đồ đã rơi', body: 'Túi đồ lúc chết gần nhất được đánh dấu trên Field Chart [M]. Chuẩn bị thức ăn và dụng cụ trước khi quay lại lấy.' },
  overloaded_pack: { title: 'Balo quá nặng', body: 'Mang quá giới hạn sẽ đi chậm. Bỏ bớt đồ, cất vào Chest [B], hoặc kéo bằng Cart [F].' },
  cold_night_shelter: { title: 'Lạnh và phơi sương', body: 'Thân nhiệt đang giảm. Cây cho gỗ, đá cho đá: đứng gần, ngắm rồi nhấp chuột trái. Chế Campfire ở [C] > Deploy, chọn ô 1–8 rồi nhấp vào đất gần bạn. Chừa thêm gỗ làm nhiên liệu: đứng cạnh, nhấn [E], bấm vào gỗ trong túi. Campfire chưa cháy thì không sưởi ấm. Dựng tường và mái [B] hoặc mặc đồ ấm [I].' },
  hunger_thirst: { title: 'Đói và khát', body: 'Chọn thức ăn hoặc bình nước trên thanh nhanh 1–8 rồi nhấp chuột trái để dùng, hoặc bấm E cạnh nước sông ngọt.' },
  worn_tool: { title: 'Dụng cụ hoặc vũ khí mòn', body: 'Một dụng cụ đang mang sắp hỏng hoặc đã hỏng. Chế cái mới [C] hoặc sửa tại Workbench [E] bằng vật liệu ghi sẵn.' },
  spirit_blink: { title: 'Điểm đến của Spirit Blink', body: 'Chiêu đặc trưng của Spirit Core cần điểm đáp đã đánh dấu: mở Field Chart [M], chọn nền trống an toàn, rồi giữ và thả E.' },
  creator_core: { title: 'Năng lượng cho Creator Core', body: 'Chuột trái bắn đòn Cơ bản (1 Basic Energy). Cấp 2 mở giữ Q (1 Refined Energy); cấp 3 mở giữ E (1 Refined Energy + 1 Essence). Năng lượng bị trừ trong túi mỗi lần dùng, không có nạp lại. Nâng cấp và sửa tại Workbench.' },
  ragnarok_final: { title: 'Ragnarok · 72 giờ cuối', body: 'Các hầm niêm phong đã mở và các Elder thức dậy. Cất xu Ragnarok vào Escrow Chest hoặc tới Evacuation Beacon.' },
  base_and_cabinet: { title: 'Lãnh thổ và trạm', body: 'Bấm [E] vào trạm để nạp nhiên liệu hoặc xếp việc. Giữ Territory Cabinet luôn có vật liệu để tường không mục; V để sửa.' },
  pack_and_craft: { title: 'Balo, thanh nhanh và chế tạo', body: 'Mở bảng Nhân vật [I / C] để chế dụng cụ, xem chỉ số, hoặc kéo đồ lên thanh nhanh 1–8. Sắp xếp balo không đụng tới ô 1–8.' },
  first_landfall: { title: 'Lần đầu đặt chân', body: 'Không có nhiệm vụ nào — bạn tự chọn cách sống sót. Đi bằng WASD. Cây cho Gỗ, tảng đá cho Đá, bụi cây cho Sợi; ngắm vào thân cây hoặc mục tiêu rồi vung Rìu đá bằng chuột trái. Nhấn E để tương tác hoặc uống nước.' },
};
export const FIELD_REFERENCE_VI: { title: string; items: string[] }[] = [
  { title: 'Di chuyển và hành động', items: ['Di chuyển', 'Vung dụng cụ / Tấn công / Dùng', 'Lăn né', 'Tương tác / Uống / Mở', 'Kéo Cart / Lên hoặc xuống xe'] },
  { title: 'Thanh nhanh và balo', items: ['Chọn ô thanh nhanh', 'Balo và chế tạo', 'Gán ô vào thanh nhanh', 'Sắp xếp ô 9–24; giữ nguyên 1–8'] },
  { title: 'Xây dựng và căn cứ', items: ['Bật / tắt chế độ xây', 'Nâng cấp / Sửa / Tháo dỡ', 'Đổi lớp công trình', 'Nạp vật liệu bảo trì'] },
  { title: 'Core và điều hướng', items: ['Chiêu Refined / chiêu đặc trưng của Core', 'Nâng cấp / sửa Creator Core', 'Field Chart (Lục địa ↔ Khu vực)', 'Sổ Journey / Ghi chú / Menu'] },
  { title: 'Chăn nuôi và Waymark', items: ['Cho ăn / Thuần hóa / Ra lệnh', 'Bật / tắt Đi theo / Đứng yên', 'Xem nhanh Waymark', 'Đổi tầng (B1 · F1 · F2)'] },
];

export function evaluateFieldNotes(
  r: RunState,
  now: number,
  actions: Set<string>,
  store: FieldNoteStore,
): { active: FieldNoteDef | null; matching: FieldNoteDef[]; nextStore: FieldNoteStore } {
  const ctx: FieldNoteCtx = { r, now, hrs: runHours(r, now), actions };
  let changed = false;
  const resolved = new Set(store.resolved);
  const triggered = new Set(store.triggered);

  for (const note of FIELD_NOTES) {
    if (note.autoResolve?.(ctx) && !resolved.has(note.id)) {
      resolved.add(note.id);
      changed = true;
    }
  }

  const matching = FIELD_NOTES.filter(n => n.when(ctx)).sort((a, b) => b.priority - a.priority);
  for (const m of matching) {
    if (!triggered.has(m.id)) {
      triggered.add(m.id);
      changed = true;
    }
  }

  const active = store.muted
    ? null
    : matching.find(n => !store.dismissed.includes(n.id) && !resolved.has(n.id)) ?? null;

  const nextStore = changed
    ? { ...store, resolved: [...resolved], triggered: [...triggered] }
    : store;

  return { active, matching, nextStore };
}

export function clearFieldNoteQaMemory(r: RunState) {
  qaMemory.delete(r);
}
void BAL;
