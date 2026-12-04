import { describe, expect, it } from 'vitest';
import { FIELD_NOTES, FIELD_NOTES_VI } from '../src/game/field-notes';
import { translateVi } from '../src/game/i18n-vi';

describe('cold field-note placement guidance', () => {
  const cold = FIELD_NOTES.find(note => note.id === 'cold_night_shelter')!;

  it('explains direct Quickbar placement and keeps B for shelter only', () => {
    expect(cold.keyHint).toContain('1–8');
    expect(cold.body).toContain('Campfire pack on the Quickbar');
    expect(cold.body).toContain('left-click nearby ground');
    expect(cold.body).toContain('[C] > Deploy');
    expect(cold.body).toContain('Walls + Roof [B]');
    expect(cold.body).not.toContain('Campfire or enclosed Walls + Roof [B]');
  });

  it('keeps the live note, Field Notes reference, and phrase-book translation aligned', () => {
    const vi = FIELD_NOTES_VI.cold_night_shelter.body;
    expect(vi).toContain('gói Campfire trên thanh nhanh');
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
