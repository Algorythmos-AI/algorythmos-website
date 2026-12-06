/**
 * Cited sources on blog posts (`blogDetail.posts.<slug>.sources.N.{label,url}`).
 *
 * Pins, for every post that lists sources: the list is contiguous from the first entry, every
 * entry has both a label and an https URL, and EN and FR cite the same URLs in the same order.
 */
import { describe, it, expect } from 'vitest';
import en from '../i18n/ui/en.global.json';
import fr from '../i18n/ui/fr.fr.json';
import { blog } from './blog';

type Dict = Record<string, string>;
const EN = en as Dict;
const FR = fr as Dict;

const sourceKeys = (d: Dict, slug: string) => Object.keys(d).filter((k) => k.startsWith(`blogDetail.posts.${slug}.sources.`));
const urls = (d: Dict, slug: string) => {
  const out: string[] = [];
  for (let i = 0; d[`blogDetail.posts.${slug}.sources.${i}.url`]; i++) out.push(d[`blogDetail.posts.${slug}.sources.${i}.url`]);
  return out;
};

const withSources = blog.map((p) => p.slug).filter((s) => sourceKeys(EN, s).length > 0);

describe('blog sources', () => {
  it('the quantum guide cites its two dated claims', () => {
    expect(withSources).toContain('quantum-computing-explained');
    expect(urls(EN, 'quantum-computing-explained')).toHaveLength(2);
  });

  it.each(withSources)('%s: contiguous, complete, https, and the same in EN and FR', (slug) => {
    for (const d of [EN, FR]) {
      const n = urls(d, slug).length;
      // Nothing listed past the first gap, and every listed entry has its label.
      expect(sourceKeys(d, slug)).toHaveLength(n * 2);
      for (let i = 0; i < n; i++) {
        expect(d[`blogDetail.posts.${slug}.sources.${i}.label`]?.trim()).toBeTruthy();
        expect(d[`blogDetail.posts.${slug}.sources.${i}.url`]).toMatch(/^https:\/\//);
      }
    }
    expect(urls(FR, slug)).toEqual(urls(EN, slug));
  });

  it('the heading exists in both locales', () => {
    expect(EN['blogDetail.sources']).toBeTruthy();
    expect(FR['blogDetail.sources']).toBeTruthy();
  });
});
