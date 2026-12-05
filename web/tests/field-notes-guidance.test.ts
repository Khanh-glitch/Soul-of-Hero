import { describe, expect, it } from 'vitest';
import type { ReactElement, ReactNode } from 'react';
import { FIELD_NOTES, FIELD_NOTES_VI } from '../src/game/field-notes';
import { setLang } from '../src/game/i18n';
import { translateVi } from '../src/game/i18n-vi';
import { FieldNoteCard } from '../src/ui/FieldNotes';

describe('cold field-note placement guidance', () => {
  const cold = FIELD_NOTES.find(note => note.id === 'cold_night_shelter')!;

  it('teaches gather, craft, place, and keep fuel for a Campfire', () => {
    expect(cold.keyHint).toContain('1–8');
    expect(cold.body).toContain('Trees give Wood; boulders give Stone');
    expect(cold.body).toContain('Get close, aim, left-click');
    expect(cold.body).toContain('Craft Campfire in [C] > Deploy');
    expect(cold.body.indexOf('Craft Campfire')).toBeLessThan(cold.body.indexOf('select on Quickbar'));
    expect(cold.body).toContain('select on Quickbar 1–8');
    expect(cold.body).toContain('left-click nearby ground');
    expect(cold.body).toContain('Save extra Wood for fuel');
    expect(cold.body).toContain('press [E], click Wood in your pack');
    expect(cold.body).toContain('Unlit Campfires give no warmth');
    expect(cold.body).toContain('Walls + Roof [B]');
  });

  it('keeps the live note, Field Notes reference, and phrase-book translation aligned', () => {
    const vi = FIELD_NOTES_VI.cold_night_shelter.body;
    expect(vi).toContain('Cây cho gỗ, đá cho đá');
    expect(vi).toContain('đứng gần, ngắm rồi nhấp chuột trái');
    expect(vi).toContain('Chế Campfire ở [C] > Deploy');
    expect(vi.indexOf('Chế Campfire')).toBeLessThan(vi.indexOf('chọn ô 1–8'));
    expect(vi).toContain('chọn ô 1–8');
    expect(vi).toContain('Chừa thêm gỗ làm nhiên liệu');
    expect(vi).toContain('nhấn [E], bấm vào gỗ trong túi');
    expect(vi).toContain('Campfire chưa cháy thì không sưởi ấm');
    expect(vi).toContain('[C] > Deploy');
    expect(vi).toContain('nhấp chuột trái');
    expect(translateVi(cold.body)).toBe(vi);
  });

  it('renders the full bilingual note in the contextual card instead of partial phrase translation', () => {
    setLang('vi');
    const viElement = FieldNoteCard({ note: cold, onDismiss: () => {}, onOpenJournal: () => {}, onMute: () => {} }) as ReactElement<{ children: ReactNode[] }>;
    const viBody = viElement.props.children[1] as ReactElement<{ children: ReactNode }>;
    expect(viBody.props.children).toBe(FIELD_NOTES_VI.cold_night_shelter.body);
    setLang('en');
    const enElement = FieldNoteCard({ note: cold, onDismiss: () => {}, onOpenJournal: () => {}, onMute: () => {} }) as ReactElement<{ children: ReactNode[] }>;
    const enBody = enElement.props.children[1] as ReactElement<{ children: ReactNode }>;
    expect(enBody.props.children).toBe(cold.body);
    setLang('vi');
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
