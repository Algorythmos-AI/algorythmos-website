/**
 * The single map of every build-time Open Graph card (1200×630), keyed by
 * `ogKey(localizedPath)`. Consumed by BOTH sides so they can never drift:
 *  - `src/pages/og/[...route].ts` renders one PNG per entry
 *  - `src/components/seo/SEO.astro` defaults a page's og:image to its card
 *    when an entry exists (brand fallback /Algorythmos.png otherwise)
 */
import { PREFIXED_LOCALES, useTranslations, localizePath } from '@/i18n';
import { blog } from '@/data/blog';
import { caseStudies } from '@/data/caseStudies';
import { services } from '@/data/services';
import { ogKey } from '@/seo/schema';

export interface OGPage {
  title: string;
  description: string;
  /** Artwork band behind the text (a transparent 1200×630 PNG from scripts/build-og-art.mjs). */
  art?: string;
  /** A finished 1200×630 card from scripts/build-og-card.mjs. It carries its own text, so the route draws none. */
  card?: string;
}

/** Case studies and posts whose card carries artwork. Text-only is the default. */
const CARD_ART: Record<string, string> = {
  'ai-robotics-space-bitcoin-convergence': './src/assets/og/art-quad-core.png',
  'ai-control-plane-robots-satellites-payments': './src/assets/og/art-quad-core.png',
  'where-ai-runs-fibre-satellite-orbit': './src/assets/og/art-signals.png',
};

/** Case studies and posts whose card is a finished image, one per locale, because its text is part of the picture. */
const CARD_FULL: Record<string, Record<string, string>> = {
  'signals-fibre-satellites-orbital-compute': {
    'au-en': './src/assets/og/card-signals-en.png',
    'fr-fr': './src/assets/og/card-signals-fr.png',
  },
  'dram-4f2-cell-architecture': {
    'au-en': './src/assets/og/card-dram-en.png',
    'fr-fr': './src/assets/og/card-dram-fr.png',
  },
  'ai-in-mining-mbsc': {
    'au-en': './src/assets/og/card-mining-en.png',
    'fr-fr': './src/assets/og/card-mining-fr.png',
  },
  // A post, not a study: the same lookup covers both.
  'quantum-computing-explained': {
    'au-en': './src/assets/og/card-quantum-en.png',
    'fr-fr': './src/assets/og/card-quantum-fr.png',
  },
};

/** Brand pages: path + the i18n keys their <head> already uses. */
const BRAND_PAGES: { path: string; titleKey: string; descKey: string }[] = [
  { path: '/about', titleKey: 'about.meta.title', descKey: 'about.meta.description' },
  { path: '/pricing', titleKey: 'pricing.meta.title', descKey: 'pricing.meta.description' },
  { path: '/contact', titleKey: 'contactPage.meta.title', descKey: 'contactPage.meta.description' },
  { path: '/services', titleKey: 'services.meta.title', descKey: 'services.meta.description' },
  { path: '/blog', titleKey: 'blog.meta.title', descKey: 'blog.meta.description' },
  { path: '/case-studies', titleKey: 'caseStudies.meta.title', descKey: 'caseStudies.meta.description' },
  { path: '/press', titleKey: 'press.meta.title', descKey: 'press.meta.description' },
  { path: '/careers', titleKey: 'careers.hero.title', descKey: 'careers.hero.description' },
  { path: '/privacy', titleKey: 'privacy.meta.title', descKey: 'privacy.meta.description' },
  { path: '/terms', titleKey: 'terms.meta.title', descKey: 'terms.meta.description' },
  { path: '/legal-notice', titleKey: 'legalNotice.meta.title', descKey: 'legalNotice.meta.description' },
  { path: '/pdf-algo-pro', titleKey: 'pdfAlgoPro.meta.title', descKey: 'pdfAlgoPro.meta.description' },
  { path: '/pdf-algo-pro/privacy', titleKey: 'pdfAlgoPro.privacy.meta.title', descKey: 'pdfAlgoPro.privacy.meta.description' },
  { path: '/pdf-algo-pro/terms', titleKey: 'pdfAlgoPro.terms.meta.title', descKey: 'pdfAlgoPro.terms.meta.description' },
  { path: '/pdf-algo-pro/support', titleKey: 'pdfAlgoPro.support.meta.title', descKey: 'pdfAlgoPro.support.meta.description' },
];

function buildPages(): Record<string, OGPage> {
  const pages: Record<string, OGPage> = {};

  for (const loc of PREFIXED_LOCALES) {
    const t = useTranslations(loc);

    pages[ogKey(localizePath(loc, '/'))] = {
      title: t('home.meta.title'),
      description: t('hero.subtitle'),
    };

    for (const { path, titleKey, descKey } of BRAND_PAGES) {
      pages[ogKey(localizePath(loc, path))] = { title: t(titleKey), description: t(descKey) };
    }

    for (const post of blog) {
      pages[ogKey(localizePath(loc, `/blog/${post.slug}`))] = {
        title: t(`blogDetail.posts.${post.slug}.title`),
        description: t(`blogDetail.posts.${post.slug}.meta`),
        ...(CARD_FULL[post.slug]?.[loc] ? { card: CARD_FULL[post.slug][loc] } : CARD_ART[post.slug] ? { art: CARD_ART[post.slug] } : {}),
      };
    }

    for (const cs of caseStudies) {
      pages[ogKey(localizePath(loc, `/case-studies/${cs.slug}`))] = {
        title: t(`caseStudyDetail.studies.${cs.slug}.title`),
        description: t(`caseStudyDetail.studies.${cs.slug}.meta`),
        ...(CARD_FULL[cs.slug]?.[loc] ? { card: CARD_FULL[cs.slug][loc] } : CARD_ART[cs.slug] ? { art: CARD_ART[cs.slug] } : {}),
      };
    }

    // Service cards use the localized meta copy (falls back to catalogue EN when
    // a dictionary key is missing — t() returns the key string on a miss).
    for (const s of services) {
      const ns = s.ns;
      const metaTitle = ns ? t(`${ns}.meta.title`) : '';
      const heroSubtitle = ns ? t(`${ns}.hero.subtitle`) : '';
      pages[ogKey(localizePath(loc, `/services/${s.slug}`))] = {
        title: metaTitle && metaTitle !== `${ns}.meta.title` ? metaTitle : t(`services.items.${s.slug}.name`),
        description: heroSubtitle && heroSubtitle !== `${ns}.hero.subtitle` ? heroSubtitle : t(`services.items.${s.slug}.tagline`),
      };
    }
  }

  // Single-locale local landing pages (one card each, matching their standalone routes).
  pages[ogKey(localizePath('au-en', '/ai-consultancy-sydney'))] = {
    title: 'AI Consultancy in Sydney',
    description: 'Production-grade AI for Sydney businesses — senior-led delivery, one accountable engineer.',
  };
  pages[ogKey(localizePath('fr-fr', '/conseil-en-ia-paris'))] = {
    title: 'Conseil en IA à Paris',
    description: 'Une IA concrète et prête pour la production, pour les PME et ETI parisiennes.',
  };

  return pages;
}

export const ogPages = buildPages();

/** True when a per-page OG card is generated for this localized path. */
export const hasOgCard = (localizedPath: string): boolean => ogKey(localizedPath) in ogPages;
