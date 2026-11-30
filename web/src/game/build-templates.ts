/** House templates (Creator ruling 29/11/2026, second round: bigger and more complex than a hut and a 3x3 room).
 *  A template is a drawing. Odd rows and columns are tiles, the rows and columns between them are the borders:
 *
 *      +-+-+        tiles:    '.' floor and roof      'o' floor, open to the sky      ' ' bare ground
 *      |. .|        borders:  '-' '|' wall   'W' window   'D' door   'f' fence   'g' gate   ' ' nothing
 *      +-+D+        '+' marks a corner and means nothing
 *
 *  Every piece is paid for one by one; a template gives no discount. All templates are raised in wood and upgraded
 *  afterwards like any other piece. */
import type { PlanPiece } from './build-plan';

export interface HouseTemplate { id: string; name: string; note: string; art: string[] }
export const HOUSE_TEMPLATES: readonly HouseTemplate[] = [
  { id: 'cabin', name: 'Cabin 4x3', note: 'One room, a door, three windows.', art: [
    '+-+W+-+-+',
    '|. . . .|',
    '+ + + + +',
    'W. . . .W',
    '+ + + + +',
    '|. . . .|',
    '+-+D+-+-+' ] },
  { id: 'two_room', name: 'Two-room House 6x4', note: 'Living room and bedroom with a door between, front and back door.', art: [
    '+-+W+-+-+-+W+',
    '|. . . .|. .|',
    '+ + + + + + +',
    'W. . . .D. .W',
    '+ + + + + + +',
    '|. . . .|. .|',
    '+ + + + + + +',
    '|. . . .|. .D',
    '+-+D+W+-+-+-+' ] },
  { id: 'workshop', name: 'L-shaped Workshop', note: 'Work hall with a store room and a roofed porch.', art: [
    '+-+W+-+-+-+        ',
    '|. . . . .|        ',
    '+ + + + + +        ',
    'W. . . . .|        ',
    '+ + + + + +-+-+W+-+',
    '|. . . . .D. . . .|',
    '+ + + + + + + + + +',
    '|. . . . .|. . . .W',
    '+-+D+-+-+-+-+-+D+-+',
    ' . . . . .         ',
    '+ + + + + +        ' ] },
  { id: 'homestead', name: 'Homestead with Yard', note: 'Two-room house and a fenced yard with a gate.', art: [
    '+-+W+-+-+-+f+f+f+f+',
    '|. . .|. .|       f',
    '+ + + + + + + + + +',
    'W. . .D. .D       f',
    '+ + + + + + + + + +',
    '|. . .|. .W       f',
    '+ + + + + + + + + +',
    '|. . .|. .|       g',
    '+-+D+-+-+-+f+f+f+f+' ] },
  { id: 'barn', name: 'Barn and Pen', note: 'Fenced pen with a gate and a roofed stall open to the pen.', art: [
    '+-+-+-+f+f+f+f+',
    '|. . .        f',
    '+ + + + + + + +',
    '|. . .        f',
    '+-+-+-+ + + + +',
    'f             f',
    '+ + + + + + + +',
    'f             f',
    '+ + + + + + + +',
    'f             f',
    '+f+f+f+g+f+f+f+' ] },
  { id: 'keep', name: 'Walled Keep 7x7', note: 'Outer wall, open courtyard and a roofed keep in the middle.', art: [
    '+-+-+-+W+-+-+-+',
    '|o o o o o o o|',
    '+ + + + + + + +',
    '|o o o o o o o|',
    '+ + +-+W+-+ + +',
    '|o o|. . .|o o|',
    '+ + + + + + + +',
    'Wo oW. . .Wo oW',
    '+ + + + + + + +',
    '|o o|. . .|o o|',
    '+ + +-+D+-+ + +',
    '|o o o o o o o|',
    '+ + + + + + + +',
    '|o o o o o o o|',
    '+-+-+-+D+-+-+-+' ] },
];
const EDGE_OF: Record<string, string> = { '-': 'wall_edge_wood', '|': 'wall_edge_wood', W: 'window_edge_wood', D: 'door_edge_wood', f: 'fence_edge_wood', g: 'door_fence_wood' };

export interface TemplateShape { w: number; h: number; floors: [number, number][]; roofs: [number, number][]; edges: [number, number, 'n' | 'w', string][] }
/** Read the drawing: tiles and the pieces on their borders, in template coordinates. */
export function parseTemplate(t: HouseTemplate): TemplateShape {
  const rows = t.art, h = (rows.length - 1) >> 1, w = (Math.max(...rows.map(r => r.length)) - 1) >> 1;
  const at = (cx: number, cy: number) => rows[cy]?.[cx] ?? ' ';
  const floors: [number, number][] = [], roofs: [number, number][] = [], edges: [number, number, 'n' | 'w', string][] = [];
  for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) {
    if (x < w && y < h) { const c = at(2 * x + 1, 2 * y + 1); if (c === '.' || c === 'o') floors.push([x, y]); if (c === '.') roofs.push([x, y]); }
    if (x < w) { const c = EDGE_OF[at(2 * x + 1, 2 * y)]; if (c) edges.push([x, y, 'n', c]); }
    if (y < h) { const c = EDGE_OF[at(2 * x, 2 * y + 1)]; if (c) edges.push([x, y, 'w', c]); }
  }
  return { w, h, floors, roofs, edges };
}
/** Turn a shape a quarter turn clockwise. */
export function rotateShape(s: TemplateShape): TemplateShape {
  return { w: s.h, h: s.w,
    floors: s.floors.map(([x, y]) => [s.h - 1 - y, x]), roofs: s.roofs.map(([x, y]) => [s.h - 1 - y, x]),
    // the north border of (x, y) becomes the west border of (h - y, x); the west border becomes the north border of (h - y - 1, x)
    edges: s.edges.map(([x, y, side, type]) => side === 'n' ? [s.h - y, x, 'w', type] : [s.h - y - 1, x, 'n', type]) };
}
const shapes = new Map<string, TemplateShape>();
export function templateShape(id: string, turns = 0): TemplateShape | null {
  const key = `${id}:${turns & 3}`; let s = shapes.get(key);
  if (!s) { const t = HOUSE_TEMPLATES.find(v => v.id === id); if (!t) return null; s = parseTemplate(t); for (let k = 0; k < (turns & 3); k++) s = rotateShape(s); shapes.set(key, s); }
  return s;
}
/** The plan of a template whose middle tile lies on (tx, ty). */
export function templatePlan(id: string, tx: number, ty: number, turns = 0): PlanPiece[] {
  const s = templateShape(id, turns); if (!s) return [];
  const ox = tx - (s.w >> 1), oy = ty - (s.h >> 1);
  return [
    ...s.floors.map(([x, y]): PlanPiece => ({ type: 'floor_wood', tx: ox + x, ty: oy + y })),
    ...s.edges.map(([x, y, side, type]): PlanPiece => ({ type, tx: ox + x, ty: oy + y, side })),
    ...s.roofs.map(([x, y]): PlanPiece => ({ type: 'roof_thatch', tx: ox + x, ty: oy + y })),
  ];
}
/** What a template costs in all, piece by piece. */
export function templatePieces(id: string): Record<string, number> {
  const out: Record<string, number> = {}; for (const p of templatePlan(id, 0, 0)) out[p.type] = (out[p.type] ?? 0) + 1; return out;
}
