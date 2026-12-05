import { describe, expect, it } from 'vitest';
import { FIELD_NOTES, FIELD_NOTES_VI } from '../src/game/field-notes';
import { translateVi } from '../src/game/i18n-vi';

describe('cold field-note placement guidance', () => {
  const cold = FIELD_NOTES.find(note => note.id === 'cold_night_shelter')!;

  it('teaches craft-before-place when the player may not own a Campfire', () => {
    expect(cold.keyHint).toContain('1–8');
    expect(cold.body).toContain('stand close and aim at a tree trunk or boulder');
    expect(cold.body).toContain('left-clicking to gather');
    expect(cold.body).toContain("If you don't have a Campfire, craft one in [C] > Deploy");
    expect(cold.body.indexOf('craft one')).toBeLessThan(cold.body.indexOf('select it on Quickbar'));
    expect(cold.body).toContain('select it on Quickbar 1–8');
    expect(cold.body).toContain('left-click nearby ground');
    expect(cold.body).toContain('Walls + Roof [B]');
  });

  it('keeps the live note, Field Notes reference, and phrase-book translation aligned', () => {
    const vi = FIELD_NOTES_VI.cold_night_shelter.body;
    expect(vi).toContain('ngắm vào thân cây hoặc tảng đá');
    expect(vi).toContain('nhấp chuột trái để thu hoạch');
    expect(vi).toContain('Nếu chưa có Campfire, hãy chế tại [C] > Deploy');
    expect(vi.indexOf('hãy chế tại')).toBeLessThan(vi.indexOf('chọn nó trên thanh nhanh'));
    expect(vi).toContain('chọn nó trên thanh nhanh 1–8');
    expect(vi).toContain('[C] > Deploy');
    expect(vi).toContain('nhấp chuột trái');
    expect(translateVi(cold.body)).toBe(vi);
  });
});

describe('food use guidance follows the actual world input', () => {
  const sustain = FIELD_NOTES.find(note => note.id === 'hunger_thirst')!;

  it('teaches left-click for Quickbar food and leaves E for river water', () => {
    expect(sustain.body).toContain('left-click to consume');
    expect(sustain.body).toContain('press E beside fresh river water');
    expect(sustain.body).not.toMatch(/RMB|right-click/i);
  });

  it('keeps the Quickbar and field-note translations explicit', () => {
    const vi = FIELD_NOTES_VI.hunger_thirst.body;
    expect(vi).toContain('nhấp chuột trái để dùng');
    expect(translateVi(sustain.body)).toBe(vi);
    expect(translateVi('LMB consume')).toBe('Chuột trái để dùng');
  });
});

describe('first-landfall guidance names the material source', () => {
  const note = FIELD_NOTES.find(item => item.id === 'first_landfall')!;

  it('maps the visible source to the material it yields', () => {
    expect(note.body).toContain('Trees give Wood, boulders Stone and bushes Fiber');
    expect(note.body).toContain('aim at the trunk');
    expect(FIELD_NOTES_VI.first_landfall.body).toContain('Cây cho Gỗ, tảng đá cho Đá, bụi cây cho Sợi');
    expect(FIELD_NOTES_VI.first_landfall.body).toContain('ngắm vào thân cây');
    expect(translateVi(note.body)).toBe(FIELD_NOTES_VI.first_landfall.body);
  });
});
