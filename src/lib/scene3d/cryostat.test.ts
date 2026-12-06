/**
 * The cryostat's qubit glow must never flash (WCAG 2.3.1: at most three flashes a
 * second), and pairs must hand over without a jump in brightness.
 */
import { describe, it, expect } from 'vitest';
import { COUPLERS, PAIR_PERIOD, PLATES, pairPulse } from './scenes/cryostat';

describe('cryostat', () => {
  it('one pair lasts well over a third of a second', () => {
    expect(PAIR_PERIOD).toBeGreaterThanOrEqual(1);
  });

  it('a pair starts and ends dark, so the next one takes over without a jump', () => {
    expect(pairPulse(0)).toBeCloseTo(0, 6);
    expect(pairPulse(1)).toBeCloseTo(0, 6);
    expect(pairPulse(0.5)).toBeCloseTo(1, 6);
  });

  it('brightness changes smoothly and peaks fewer than three times a second', () => {
    const dt = 1 / 240;
    let peaks = 0;
    let prev = pairPulse(0);
    let rising = true;
    for (let t = dt; t <= 10; t += dt) {
      const phase = (t / PAIR_PERIOD) % 1;
      const v = pairPulse(phase);
      expect(Math.abs(v - prev)).toBeLessThan(0.02);
      if (rising && v < prev) peaks++;
      rising = v >= prev;
      prev = v;
    }
    expect(peaks / 10).toBeLessThan(3);
  });

  it('couplers join neighbours on the 3×3 chip, 12 in all', () => {
    expect(COUPLERS).toHaveLength(12);
    for (const [a, b] of COUPLERS) {
      const dr = Math.abs(Math.floor(a / 3) - Math.floor(b / 3));
      const dc = Math.abs((a % 3) - (b % 3));
      expect(dr + dc).toBe(1);
    }
  });

  it('the plates get smaller and lower toward the cold end', () => {
    for (let i = 1; i < PLATES.length; i++) {
      expect(PLATES[i].r).toBeLessThan(PLATES[i - 1].r);
      expect(PLATES[i].y).toBeLessThan(PLATES[i - 1].y);
    }
  });
});
