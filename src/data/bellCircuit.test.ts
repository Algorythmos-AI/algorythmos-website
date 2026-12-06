/**
 * The bell-circuit diagram labels the state after each gate. Compute them: H on qubit A, then CNOT
 * from A onto B, starting from |00⟩, with basis order |AB⟩ = 00, 01, 10, 11.
 */
import { describe, it, expect } from 'vitest';
import en from '../i18n/ui/en.global.json';
import fr from '../i18n/ui/fr.fr.json';

type State = [number, number, number, number];
const s = Math.SQRT1_2;
const hOnA = ([a00, a01, a10, a11]: State): State => [s * (a00 + a10), s * (a01 + a11), s * (a00 - a10), s * (a01 - a11)];
const cnotAB = ([a00, a01, a10, a11]: State): State => [a00, a01, a11, a10];
const probs = (v: State) => v.map((x) => x * x);

describe('bell-circuit maths', () => {
  const start: State = [1, 0, 0, 0];
  const afterH = hOnA(start);
  const bell = cnotAB(afterH);

  it('after H: (|00⟩ + |10⟩)/√2', () => {
    expect(afterH.map((x) => +x.toFixed(9))).toEqual([+s.toFixed(9), 0, +s.toFixed(9), 0]);
  });

  it('after CNOT: (|00⟩ + |11⟩)/√2, the Bell pair', () => {
    expect(bell.map((x) => +x.toFixed(9))).toEqual([+s.toFixed(9), 0, 0, +s.toFixed(9)]);
  });

  it('measuring gives 00 or 11, half the time each, never 01 or 10', () => {
    const p = probs(bell);
    expect(p[0]).toBeCloseTo(0.5, 12);
    expect(p[3]).toBeCloseTo(0.5, 12);
    expect(p[1]).toBe(0);
    expect(p[2]).toBe(0);
  });

  it('the step copy states those same results in both locales', () => {
    for (const d of [en, fr] as Record<string, string>[]) {
      expect(d['explainers.bell-circuit.steps.1']).toContain('(|00⟩ + |10⟩)/√2');
      expect(d['explainers.bell-circuit.steps.2']).toContain('(|00⟩ + |11⟩)/√2');
      expect(d['explainers.bell-circuit.steps.3']).toContain('1/2');
    }
  });
});
