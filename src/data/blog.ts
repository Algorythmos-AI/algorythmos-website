/**
 * Clean blog catalogue (single source of truth for the Blog section).
 *
 * The actual copy lives in the i18n dictionaries (zero duplication):
 *  - index metadata  → `blog.posts.<postIndex>.{title,snippet,date}`
 *  - post body        → `blogDetail.posts.<slug>.*`
 *
 * This module only carries the structural facts the routes/components need:
 * the published slug, its index position (`blog.posts.N`), an ISO date for
 * machine-readable schema, and a description of the post body so the page can
 * render prose uniformly without porting the legacy chart layouts.
 *
 * Only the 6 slugs with index metadata are published here (the other slugs
 * referenced in the legacy detail page have no index entry — excluded to avoid
 * orphan/404 pages).
 */
import type { ExplainerId } from './explainers';

/** One renderable block within a post body. */
export type BlogBlock =
  /** A `<section>` keyed off `blogDetail.posts.<slug>.<base>.*` with a heading + prose. */
  | {
      kind: 'prose';
      /** Key prefix under the post, e.g. `content.0`. */
      base: string;
      /** Indices for `<base>.paragraphs.N`, if any. */
      paragraphs?: number[];
      /** Indices for `<base>.<listKey>.N`, if any. */
      list?: number[];
      /** Sub-key holding the list items (default `list`; pulse uses `points`). */
      listKey?: string;
    }
  /**
   * Marks where a post has charts. Without `index`, BlogPostPage skips it inline and renders the
   * post's charts (src/data/blogCharts.ts) once, after the prose. With `index`, that one chart is
   * drawn here, in the flow of the text, and left out of the list after the prose.
   */
  | { kind: 'chart'; label: string; index?: number }
  /** A step-through diagram (src/data/explainers.ts), drawn in the flow of the text. */
  | { kind: 'explainer'; id: ExplainerId };

export interface BlogPost {
  slug: string;
  /** Index into the `blog.posts.N.*` dictionary keys (title/snippet/date). */
  postIndex: number;
  /** Machine-readable publish date (ISO 8601) for Article schema. */
  date: string;
  /**
   * Last substantive revision (ISO 8601) — set ONLY when a post is genuinely
   * updated. Feeds BlogPosting.dateModified, sitemap lastmod, and RSS.
   */
  updatedAt?: string;
  /** Ordered body blocks resolved from `blogDetail.posts.<slug>.*` keys. */
  body: BlogBlock[];
  /** Organisations the post is about (schema.org `mentions` on the BlogPosting). */
  mentions?: { name: string; url: string }[];
}

export const blog: BlogPost[] = [
  {
    slug: 'radio-signals-testing-ai',
    postIndex: 25,
    date: '2026-12-24',
    // A research note on the OpenRF Intelligence Lab, release v0.2.0. Every result is on simulated
    // signals, and every figure comes from that release's model card or a committed results.json
    // (docs/COPY_CLAIMS_SIGNOFF.md §6; the chart values are pinned in blogCharts.test.ts).
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0, 1] },
      { kind: 'chart', label: 'Accuracy on the confirmation recordings', index: 0 },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.5', paragraphs: [0], list: [0, 1, 2, 3, 4] },
      { kind: 'chart', label: 'Accuracy by signal-to-noise ratio', index: 1 },
      { kind: 'prose', base: 'content.6', paragraphs: [0], list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.7', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'quantum-computing-explained',
    postIndex: 24,
    date: '2026-12-06',
    // A teaching guide: eight step-through diagrams and four charts, placed in the flow of the text.
    // Every chart is arithmetic; the only external facts are the NIST and ASD items in section 13
    // (docs/COPY_CLAIMS_SIGNOFF.md §6).
    mentions: [
      { name: 'National Institute of Standards and Technology', url: 'https://www.nist.gov' },
      { name: 'Australian Signals Directorate', url: 'https://www.asd.gov.au' },
    ],
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.2', paragraphs: [0, 1, 2], list: [0, 1, 2] },
      { kind: 'chart', label: 'Digits in the step count', index: 0 },
      { kind: 'prose', base: 'content.3', paragraphs: [0, 1], list: [0, 1, 2] },
      { kind: 'explainer', id: 'qubit-state' },
      { kind: 'prose', base: 'content.4', paragraphs: [0, 1] },
      { kind: 'chart', label: 'Bell pair versus independent qubits', index: 1 },
      { kind: 'prose', base: 'content.5', paragraphs: [0], list: [0, 1, 2, 3, 4] },
      { kind: 'explainer', id: 'bell-circuit' },
      { kind: 'prose', base: 'content.6', paragraphs: [0, 1] },
      { kind: 'explainer', id: 'amplitude-interference' },
      { kind: 'prose', base: 'content.7', paragraphs: [0, 1, 2], list: [0, 1, 2, 3, 4] },
      { kind: 'explainer', id: 'quantum-stack' },
      { kind: 'prose', base: 'content.8', paragraphs: [0], list: [0, 1, 2, 3] },
      { kind: 'explainer', id: 'hybrid-compute' },
      { kind: 'prose', base: 'content.9', paragraphs: [0, 1], list: [0, 1, 2] },
      { kind: 'chart', label: 'Majority-vote error', index: 2 },
      { kind: 'prose', base: 'content.10', paragraphs: [0, 1], list: [0, 1, 2, 3, 4] },
      { kind: 'explainer', id: 'complexity-map' },
      { kind: 'prose', base: 'content.11', paragraphs: [0, 1] },
      { kind: 'chart', label: 'Classical search versus Grover', index: 3 },
      { kind: 'prose', base: 'content.12', paragraphs: [0], list: [0, 1, 2, 3] },
      { kind: 'explainer', id: 'quantum-fit' },
      { kind: 'prose', base: 'content.13', paragraphs: [0], list: [0, 1, 2, 3, 4] },
      { kind: 'explainer', id: 'pqc-timeline' },
      { kind: 'prose', base: 'content.14', list: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
      { kind: 'prose', base: 'content.15', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'why-memory-density-matters-for-ai',
    postIndex: 23,
    date: '2026-10-13',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'where-ai-runs-fibre-satellite-orbit',
    postIndex: 22,
    date: '2026-10-13',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'ai-control-plane-robots-satellites-payments',
    postIndex: 21,
    date: '2026-10-11',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'mbsc-australia-partnership',
    postIndex: 20,
    date: '2026-09-29',
    mentions: [{ name: 'MBSC Australia', url: 'https://www.mbscaustralia.com.au' }],
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.2', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.3', paragraphs: [0] },
    ],
  },
  {
    slug: 'llmops-in-production',
    postIndex: 16,
    date: '2026-09-27',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.6', paragraphs: [0], list: [0, 1, 2, 3, 4] },
      { kind: 'prose', base: 'content.7', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'ai-platform-kubernetes',
    postIndex: 17,
    date: '2026-09-27',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.6', paragraphs: [0], list: [0, 1, 2, 3, 4] },
      { kind: 'prose', base: 'content.7', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'model-monitoring-drift',
    postIndex: 18,
    date: '2026-09-27',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.6', paragraphs: [0], list: [0, 1, 2, 3, 4] },
      { kind: 'prose', base: 'content.7', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'feature-stores-lineage',
    postIndex: 19,
    date: '2026-09-27',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.6', paragraphs: [0], list: [0, 1, 2, 3, 4] },
      { kind: 'prose', base: 'content.7', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'port-botany-document-flows',
    postIndex: 15,
    date: '2026-09-26',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.2', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.3', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.4', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.5', paragraphs: [0], list: [0, 1, 2] },
      { kind: 'prose', base: 'content.6', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'choosing-ai-consultancy-sydney',
    postIndex: 14,
    date: '2026-07-12',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
      { kind: 'prose', base: 'content.2', list: [0, 1, 2, 3] },
    ],
  },
  {
    slug: 'ai-automation-australian-smes',
    postIndex: 12,
    date: '2026-07-12',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3, 4] },
      { kind: 'prose', base: 'content.2', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.3', paragraphs: [0, 1] },
    ],
  },
  {
    slug: 'eu-ai-act-gdpr-sme-roadmap',
    postIndex: 13,
    date: '2026-07-12',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.2', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.3', list: [0, 1, 2, 3, 4] },
    ],
  },
  {
    slug: 'pulse-clinical-ai',
    postIndex: 10,
    date: '2026-01-15',
    // Bespoke key shape (no `content.N`): context → diagnosis → method → execution → cta.
    body: [
      { kind: 'prose', base: 'context', paragraphs: [] },
      { kind: 'chart', label: 'Funding vs. System Access (2020-2024)' },
      { kind: 'prose', base: 'diagnosis', paragraphs: [] },
      { kind: 'prose', base: 'method', list: [0, 1, 2], listKey: 'points' },
      { kind: 'chart', label: 'Efficiency Uplift Projection' },
      { kind: 'prose', base: 'execution', paragraphs: [] },
    ],
  },
  {
    slug: 'ai-consultancy-australia',
    postIndex: 9,
    date: '2025-10-15',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3] },
      { kind: 'chart', label: 'AI Maturity: AU SME vs Global Leader' },
    ],
  },
  {
    slug: 'gdpr-ai',
    postIndex: 0,
    date: '2025-08-15',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.2', paragraphs: [0, 1] },
      { kind: 'chart', label: 'Compliance Compass' },
    ],
  },
  {
    slug: 'mlops-production',
    postIndex: 1,
    date: '2025-07-15',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1, 2] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.2', paragraphs: [0] },
      { kind: 'chart', label: 'The Performance Drift Crisis' },
    ],
  },
  {
    slug: 'agentic-ai',
    postIndex: 2,
    date: '2025-06-15',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.2', paragraphs: [0, 1] },
      { kind: 'chart', label: 'Agentic Capability Matrix' },
    ],
  },
  {
    slug: 'llmsecops',
    postIndex: 3,
    date: '2025-05-15',
    body: [
      { kind: 'prose', base: 'content.0', paragraphs: [0, 1] },
      { kind: 'prose', base: 'content.1', list: [0, 1, 2, 3] },
      { kind: 'prose', base: 'content.2', paragraphs: [0] },
      { kind: 'chart', label: 'Security Lifecycle Phases' },
    ],
  },
];

export const blogSlugs = blog.map((p) => p.slug);
export const getPost = (slug: string): BlogPost | undefined => blog.find((p) => p.slug === slug);
