/**
 * The radio-signal study's figures, pinned to the source they were read from: OpenRF Intelligence
 * Lab v0.2.0, experiments/EXP-010-closing-the-gaps/results.json. That repository is not available
 * here, so the values below are copied from the file at full precision. The charts and the copy
 * must agree with them, in both locales.
 */
import { describe, it, expect } from 'vitest';
import en from '../i18n/ui/en.global.json';
import fr from '../i18n/ui/fr.fr.json';
import { blog } from './blog';
import { getBlogCharts } from './blogCharts';

type Dict = Record<string, string>;
const EN = en as Dict;
const FR = fr as Dict;
const SLUG = 'radio-signals-testing-ai';

/** `confirmation.arms.<arm>.accuracy` and `.ci95_recording_bootstrap`, in the order drawn. */
const CONFIRMATION = [
  { arm: 'iq_resnet', accuracy: 0.729758064516129, ci: [0.699525873655914, 0.7591276881720432] },
  { arm: 'iq_resnet_cfo', accuracy: 0.8682123655913978, ci: [0.8440016801075269, 0.8911290322580645] },
  { arm: 'svm_13', accuracy: 0.877728494623656, ci: [0.8540477150537635, 0.9000547715053763] },
  { arm: 'iq_resnet_shift', accuracy: 0.94622311827957, ci: [0.9333198924731182, 0.9589519489247312] },
];
/** `validation_diagnostics.accuracy_by_snr.<arm>[].accuracy`, lowest signal-to-noise ratio first. */
const BY_SNR = {
  svm_13: [0.7409725565719788, 0.8961693548387096, 0.8111723052714398, 0.902228134353176, 0.9123736157920077, 0.9123125851885506],
  iq_resnet_shift: [0.8208955223880597, 0.9334677419354839, 0.9783634933123525, 0.9890256069171932, 0.9624458353394318, 0.9813721035892776],
};

const pct = (x: number) => Number((x * 100).toFixed(1));
const text = (x: number, d: Dict) => (d === FR ? (x * 100).toFixed(1).replace('.', ',') : (x * 100).toFixed(1));

describe('radio-signal study charts', () => {
  const [confirmation, bySnr] = getBlogCharts(SLUG);

  it('draws the confirmation accuracies of EXP-010', () => {
    expect(confirmation.datasets.map((s) => s.data)).toEqual([CONFIRMATION.map((r) => pct(r.accuracy))]);
  });

  it('draws the validation accuracy by signal-to-noise ratio', () => {
    expect(bySnr.datasets.map((s) => s.data)).toEqual([BY_SNR.svm_13.map(pct), BY_SNR.iq_resnet_shift.map(pct)]);
  });

  it.each([['en', EN], ['fr', FR]] as const)('gives each interval with its figure, and says the data is simulated (%s)', (_loc, d) => {
    const body = Object.keys(d).filter((k) => k.startsWith(`blogDetail.posts.${SLUG}.content.`)).map((k) => d[k]).join('\n');
    const caption = d[`charts.blog.${SLUG}.0.caption`];
    for (const { arm, accuracy, ci } of CONFIRMATION) {
      expect(body, arm).toContain(text(accuracy, d));
      for (const bound of ci) {
        expect(body, arm).toContain(text(bound, d));
        expect(caption, arm).toContain(text(bound, d));
      }
    }
    const simulated = d === FR ? /simulé/ : /simulated/i;
    for (const k of [`blogDetail.posts.${SLUG}.meta`, `blogDetail.posts.${SLUG}.content.0.paragraphs.1`, `charts.blog.${SLUG}.0.caption`, `charts.blog.${SLUG}.1.caption`]) {
      expect(d[k], k).toMatch(simulated);
    }
  });

  it('renders every line of copy it has, and has copy for every line it renders', () => {
    const base = `blogDetail.posts.${SLUG}`;
    const wanted = blog.find((p) => p.slug === SLUG)!.body.flatMap((b) =>
      b.kind === 'prose'
        ? [`${b.base}.heading`, ...(b.paragraphs ?? []).map((n) => `${b.base}.paragraphs.${n}`), ...(b.list ?? []).map((n) => `${b.base}.list.${n}`)]
        : [],
    );
    for (const d of [EN, FR]) {
      const have = Object.keys(d).filter((k) => k.startsWith(`${base}.content.`)).map((k) => k.slice(base.length + 1));
      expect(have.sort()).toEqual([...wanted].sort());
    }
  });
});
