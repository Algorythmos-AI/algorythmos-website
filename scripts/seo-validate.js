#!/usr/bin/env node

/**
 * SEO Validation Script for Algorythmos (Astro 6 — static output)
 * ===============================================================
 * The site is now a static Astro build, so this validates the REAL HTML in
 * dist/ (run `npm run build` first). For each representative page it asserts:
 *   - exactly one <title>
 *   - a <meta name="description">
 *   - exactly one <link rel="canonical"> on https://algorythmos.com with the
 *     correct per-locale prefix
 *   - 3 hreflang alternates (en-AU, fr-FR, x-default)
 *   - og:title / og:description / og:url / og:image
 *     (og:image = brand card /Algorythmos.png, or a per-page /og/*.png)
 *   - twitter:card
 *   - at least one application/ld+json block that JSON-parses
 *
 * It also asserts dist/robots.txt (referencing the sitemap), dist/sitemap-index.xml,
 * and dist/llms.txt exist.
 *
 * Color output. Exits 1 on any failure.
 *
 * Run: npm run seo:check   (after `npm run build`)
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'fs';
import { join, dirname, relative, sep } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');

const EXPECTED_DOMAIN = 'https://algorythmos.com';
const EXPECTED_OG_IMAGE = 'https://algorythmos.com/Algorythmos.png';
const SITE_ORIGIN = new URL(EXPECTED_DOMAIN).origin;
/**
 * True only for an absolute URL on the canonical origin (scheme + host + port).
 * A prefix test would also accept https://algorythmos.com.evil.example.
 */
const onSite = (v) => {
  try {
    return new URL(v).origin === SITE_ORIGIN;
  } catch {
    return false;
  }
};

// ANSI colors
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  section: (msg) =>
    console.log(`\n${colors.cyan}${'='.repeat(60)}\n${msg}\n${'='.repeat(60)}${colors.reset}`),
};

let errors = 0;
let warnings = 0;

// ---------------------------------------------------------------------------
// Pages to validate. `path` is the canonical URL path (post-prefix); `file` is
// the built HTML on disk. One blog slug is included as the dynamic-route smoke.
// ---------------------------------------------------------------------------
// Only /au-en and /fr-fr are built; legacy root URLs 308 to /au-en (vercel.json).
const PAGES = [
  { label: 'AU (au-en)', file: join('au-en', 'index.html'), canonicalPath: '/au-en' },
  { label: 'FR (fr-fr)', file: join('fr-fr', 'index.html'), canonicalPath: '/fr-fr' },
  {
    label: 'Service: mlops-cicd (au-en)',
    file: join('au-en', 'services', 'mlops-cicd', 'index.html'),
    canonicalPath: '/au-en/services/mlops-cicd',
  },
  {
    label: 'Blog post: agentic-ai (fr-fr)',
    file: join('fr-fr', 'blog', 'agentic-ai', 'index.html'),
    canonicalPath: '/fr-fr/blog/agentic-ai',
  },
];
/** Locale trees that are indexed (self-canonical); everything else canonicalises to /au-en. */
const HREFLANG_COUNT = 3; // en-AU, fr-FR, x-default

// ---------------------------------------------------------------------------
// Extraction helpers
// ---------------------------------------------------------------------------
function extractAll(regex, html) {
  const out = [];
  let m;
  while ((m = regex.exec(html)) !== null) out.push(m);
  return out;
}

function extractMetaContent(html, name, attribute = 'name') {
  // Tolerant of attribute order: find the tag first, then pull `content`.
  const tagRe = new RegExp(`<meta\\b[^>]*\\b${attribute}=["']${escapeRe(name)}["'][^>]*>`, 'gi');
  return extractAll(tagRe, html)
    .map((m) => {
      const c = m[0].match(/\bcontent=["']([^"']*)["']/i);
      return c ? c[1] : null;
    })
    .filter((v) => v !== null);
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractTitles(html) {
  return extractAll(/<title[^>]*>([\s\S]*?)<\/title>/gi, html).map((m) => m[1].trim());
}

function extractCanonicals(html) {
  // canonical link, attribute-order tolerant
  return extractAll(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, html)
    .map((m) => {
      const h = m[0].match(/\bhref=["']([^"']*)["']/i);
      return h ? h[1] : null;
    })
    .filter(Boolean);
}

function extractHreflangs(html) {
  return extractAll(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi, html)
    .map((m) => {
      const hl = m[0].match(/\bhreflang=["']([^"']*)["']/i);
      return hl ? hl[1] : null;
    })
    .filter(Boolean);
}

function extractJsonLd(html) {
  const blocks = extractAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
    html
  );
  return blocks.map((m) => m[1].trim());
}

// ---------------------------------------------------------------------------
// Per-page validation
// ---------------------------------------------------------------------------
function validatePage(page) {
  log.section(`📄 ${page.label}  (${page.file})`);

  const abs = join(DIST, page.file);
  if (!existsSync(abs)) {
    log.error(`Built file missing: dist/${page.file} — did you run \`npm run build\`?`);
    errors++;
    return;
  }
  const html = readFileSync(abs, 'utf-8');

  // 1. exactly one <title>
  const titles = extractTitles(html);
  if (titles.length === 1 && titles[0].length > 0) {
    log.success(`Exactly one <title>: "${titles[0].slice(0, 70)}"`);
  } else if (titles.length === 0) {
    log.error('No <title> found');
    errors++;
  } else {
    log.error(`Expected exactly one <title>, found ${titles.length}`);
    errors++;
  }

  // 2. meta description present
  const descs = extractMetaContent(html, 'description');
  if (descs.length >= 1 && descs[0].length > 0) {
    log.success(`<meta name="description"> present (${descs[0].length} chars)`);
    if (descs.length > 1) {
      log.error(`Multiple description tags found (${descs.length})`);
      errors++;
    }
  } else {
    log.error('Missing <meta name="description">');
    errors++;
  }

  // 3. exactly one canonical, correct domain + per-locale prefix
  const canonicals = extractCanonicals(html);
  if (canonicals.length !== 1) {
    log.error(`Expected exactly one <link rel="canonical">, found ${canonicals.length}`);
    errors++;
  } else {
    const canonical = canonicals[0];
    const expected = `${EXPECTED_DOMAIN}${page.canonicalPath}`;
    const expectedAlt = expected.endsWith('/') ? expected.slice(0, -1) : `${expected}/`;
    if (!onSite(canonical)) {
      log.error(`Canonical not on ${EXPECTED_DOMAIN}: ${canonical}`);
      errors++;
    } else if (canonical === expected || canonical === expectedAlt) {
      log.success(`Canonical: ${canonical}`);
    } else {
      log.error(`Canonical prefix mismatch — expected "${expected}", got "${canonical}"`);
      errors++;
    }
  }

  // 4. hreflang alternates: en-AU + fr-FR + x-default
  const hreflangs = extractHreflangs(html);
  const hasXDefault = hreflangs.includes('x-default');
  if (hreflangs.length === HREFLANG_COUNT && hasXDefault) {
    log.success(`${HREFLANG_COUNT} hreflang alternates incl. x-default: [${hreflangs.join(', ')}]`);
  } else {
    log.error(
      `Expected ${HREFLANG_COUNT} hreflang alternates incl. x-default, got ${hreflangs.length}: [${hreflangs.join(', ')}]`
    );
    errors++;
  }

  // 5. OpenGraph tags
  const ogChecks = ['og:title', 'og:description', 'og:url', 'og:image'];
  for (const tag of ogChecks) {
    const vals = extractMetaContent(html, tag, 'property');
    if (vals.length === 0) {
      log.error(`Missing ${tag}`);
      errors++;
      continue;
    }
    const content = vals[0];
    if (tag === 'og:url' && !onSite(content)) {
      log.error(`${tag} not on ${EXPECTED_DOMAIN}: ${content}`);
      errors++;
    } else if (
      tag === 'og:image' &&
      content !== EXPECTED_OG_IMAGE &&
      !(content.startsWith(`${EXPECTED_DOMAIN}/og/`) && content.endsWith('.png'))
    ) {
      // Brand pages use the static card; content pages use per-page /og/*.png cards.
      log.error(`${tag} must be the brand card or a per-page /og/*.png, got "${content}"`);
      errors++;
    } else {
      log.success(`${tag}: ${content.slice(0, 70)}${content.length > 70 ? '…' : ''}`);
    }
  }

  // 6. twitter:card
  const twCard = extractMetaContent(html, 'twitter:card');
  if (twCard.length >= 1) {
    log.success(`twitter:card: ${twCard[0]}`);
  } else {
    log.error('Missing twitter:card');
    errors++;
  }

  // 7. at least one ld+json that parses
  const ldBlocks = extractJsonLd(html);
  if (ldBlocks.length === 0) {
    log.error('No application/ld+json block found');
    errors++;
  } else {
    let parsedOk = 0;
    for (const block of ldBlocks) {
      try {
        const parsed = JSON.parse(block);
        parsedOk++;
        // A top-level block without @context has no schema.org meaning.
        const items = Array.isArray(parsed) ? parsed : [parsed];
        if (items.some((n) => !n || typeof n !== 'object' || !n['@context'])) {
          log.error('JSON-LD block without @context (type: ' + items.map((n) => n && n['@type']).join(', ') + ')');
          errors++;
        }
      } catch (err) {
        log.error(`Invalid JSON-LD: ${err.message}`);
        errors++;
      }
    }
    if (parsedOk > 0) {
      log.success(`${parsedOk}/${ldBlocks.length} JSON-LD block(s) parse cleanly`);
    }
  }

  // 8. every content <img> has alt; decorative allowed iff alt="" AND aria-hidden="true"
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  let badImg = 0;
  let contentImg = 0;
  for (const tag of imgs) {
    const altM = tag.match(/\balt\s*=\s*"([^"]*)"/i);
    const hidden = /\baria-hidden\s*=\s*"true"/i.test(tag);
    if (!altM) {
      log.error(`<img> missing alt: ${tag.slice(0, 90)}`);
      errors++;
      badImg++;
    } else if (altM[1].trim() === '' && !hidden) {
      log.error(`<img> empty alt without aria-hidden: ${tag.slice(0, 90)}`);
      errors++;
      badImg++;
    } else if (altM[1].trim() !== '') {
      contentImg++;
    }
  }
  if (imgs.length > 0 && badImg === 0) {
    log.success(`${imgs.length} <img> OK (${contentImg} descriptive, ${imgs.length - contentImg} decorative)`);
  }
}

// ---------------------------------------------------------------------------
// Structured-data / NAP consistency — regional pages must carry a connected
// graph: exactly one Organization node, a ProfessionalService whose email
// matches the single source of truth (src/data/business.ts), city-level
// areaServed, and a parentOrganization link back to #organization.
// ---------------------------------------------------------------------------
function businessEmail() {
  const src = readFileSync(join(ROOT, 'src', 'data', 'business.ts'), 'utf-8');
  const m = src.match(/^\s*email:\s*'([^']+)'/m);
  return m ? m[1] : null;
}

/** Ordered profile URLs from the `profiles: [...]` block in business.ts. */
function businessProfiles() {
  const src = readFileSync(join(ROOT, 'src', 'data', 'business.ts'), 'utf-8');
  const block = src.match(/profiles:\s*\[([\s\S]*?)\]/);
  if (!block) return [];
  return [...block[1].matchAll(/url:\s*'([^']+)'/g)].map((m) => m[1]);
}

/**
 * Slugs from a registry module's source (read as text, like businessProfiles):
 * the source of truth, so a page that failed to build shows up as missing
 * instead of silently dropping out of the check.
 */
function registrySlugs(file) {
  const src = readFileSync(join(ROOT, 'src', 'data', file), 'utf-8');
  return [...src.matchAll(/\bslug:\s*'([^']+)'/g)].map((m) => m[1]);
}

function collectLdNodes(html) {
  const nodes = [];
  for (const block of extractJsonLd(html)) {
    try {
      const parsed = JSON.parse(block);
      const list = parsed['@graph'] ?? [parsed];
      for (const n of Array.isArray(list) ? list : [list]) nodes.push(n);
    } catch {
      /* reported by the per-page validator */
    }
  }
  return nodes;
}

function validateStructuredData() {
  log.section('🏢 Structured data / NAP consistency');
  const email = businessEmail();
  if (!email) {
    log.error('Could not read canonical email from src/data/business.ts');
    errors++;
    return;
  }

  // AU publishes the registered office (locality = suburb + street); FR stays city-level.
  const REGIONAL = [
    { file: join('au-en', 'index.html'), city: 'Surry Hills', street: true },
    { file: join('fr-fr', 'index.html'), city: 'Paris', street: false },
    { file: join('au-en', 'ai-consultancy-sydney', 'index.html'), city: 'Surry Hills', street: true },
    { file: join('fr-fr', 'conseil-en-ia-paris', 'index.html'), city: 'Paris', street: false },
  ];

  for (const { file, city, street } of REGIONAL) {
    const abs = join(DIST, file);
    if (!existsSync(abs)) {
      log.error(`Missing regional page: dist/${file}`);
      errors++;
      continue;
    }
    const nodes = collectLdNodes(readFileSync(abs, 'utf-8'));
    const orgs = nodes.filter((n) => n['@type'] === 'Organization');
    const services = nodes.filter((n) => n['@type'] === 'ProfessionalService');
    let ok = true;

    if (orgs.length !== 1) {
      log.error(`dist/${file}: expected exactly one Organization node, found ${orgs.length}`);
      errors++;
      ok = false;
    } else if (orgs[0].email !== email) {
      log.error(`dist/${file}: Organization email "${orgs[0].email}" ≠ business.ts "${email}"`);
      errors++;
      ok = false;
    }

    if (services.length !== 1) {
      log.error(`dist/${file}: expected exactly one ProfessionalService node, found ${services.length}`);
      errors++;
      ok = false;
    } else {
      const svc = services[0];
      if (svc.email !== email) {
        log.error(`dist/${file}: ProfessionalService email "${svc.email}" ≠ business.ts "${email}"`);
        errors++;
        ok = false;
      }
      if (svc.address?.addressLocality !== city) {
        log.error(`dist/${file}: ProfessionalService addressLocality "${svc.address?.addressLocality}" ≠ "${city}"`);
        errors++;
        ok = false;
      }
      if (street && !(svc.address?.streetAddress && svc.address?.postalCode)) {
        log.error(`dist/${file}: ProfessionalService must publish streetAddress + postalCode for ${city}`);
        errors++;
        ok = false;
      }
      if (!street && svc.address?.streetAddress) {
        log.error(`dist/${file}: ProfessionalService for ${city} must stay city-level (no streetAddress)`);
        errors++;
        ok = false;
      }
      if (!svc.parentOrganization?.['@id']?.includes('#organization')) {
        log.error(`dist/${file}: ProfessionalService not linked to #organization`);
        errors++;
        ok = false;
      }
    }
    if (ok) log.success(`dist/${file}: Organization + ProfessionalService (${city}) consistent with business.ts`);
  }
}

// ---------------------------------------------------------------------------
// Full-site sweep — every built HTML page gets the core invariants:
//   - exactly one non-empty <title> / meta description / canonical on the domain
//   - unique title + canonical across the whole site (duplicate = locale merge bug)
//   - og:image points at a file that actually exists in dist/
//   - og:locale matches the URL locale prefix
//   - hreflang: exactly 3 (en-AU, fr-FR, x-default) incl. self on indexed trees, OR none (standalone)
//   - every sitemap URL is its own canonical; root (`en`) pages canonicalise to /au-en and are not listed
// ---------------------------------------------------------------------------
const OG_LOCALE_BY_PREFIX = { 'au-en': 'en_AU', 'fr-fr': 'fr_FR' };

function* walkHtml(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) yield* walkHtml(p);
    else if (entry.endsWith('.html')) yield p;
  }
}

function validateAllPages() {
  log.section('🌐 Full-site sweep (every built page)');

  const seenTitles = new Map();
  const seenCanonicals = new Map();
  const canonicalByPage = new Map(); // url path -> canonical
  let pageCount = 0;
  let sweepErrors = errors;

  for (const abs of walkHtml(DIST)) {
    const rel = relative(DIST, abs).split(sep).join('/');
    if (rel === '404.html') continue; // error page: not indexable content
    pageCount++;
    const html = readFileSync(abs, 'utf-8');
    const where = `dist/${rel}`;

    // title / description
    const titles = extractTitles(html);
    if (titles.length !== 1 || !titles[0]) {
      log.error(`${where}: expected exactly one non-empty <title>, found ${titles.length}`);
      errors++;
    } else {
      // Uniqueness is scoped per locale tree: hreflang alternates legitimately
      // share a title across en/au-en (same language). Two pages in the SAME
      // locale with one title = a real duplicate-content bug.
      const localeKey = OG_LOCALE_BY_PREFIX[rel.split('/')[0]] ?? 'en';
      const titleKey = `${localeKey}::${titles[0]}`;
      const prev = seenTitles.get(titleKey);
      if (prev) {
        log.error(`${where}: duplicate <title> also used by ${prev}: "${titles[0].slice(0, 60)}"`);
        errors++;
      }
      seenTitles.set(titleKey, where);
    }
    const descs = extractMetaContent(html, 'description');
    if (descs.length !== 1 || !descs[0]) {
      log.error(`${where}: expected exactly one non-empty meta description, found ${descs.length}`);
      errors++;
    }

    // canonical
    const canonicals = extractCanonicals(html);
    const isRootTree = !/^(au-en|fr-fr)\//.test(rel) && !/^(au-en|fr-fr)$/.test(rel.replace(/\/index\.html$/, ''));
    if (canonicals.length !== 1 || !onSite(canonicals[0])) {
      log.error(`${where}: expected one canonical on ${EXPECTED_DOMAIN}, got [${canonicals.join(', ')}]`);
      errors++;
    } else {
      const canonical = canonicals[0];
      const urlPathRaw = '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '');
      const urlPath = urlPathRaw === '/' ? '/' : urlPathRaw.replace(/\/$/, '');
      const standalone = /\/(ai-consultancy-sydney|conseil-en-ia-paris)$/.test(urlPath);
      if (isRootTree && !standalone) {
        // The unprefixed tree is no longer built; any root HTML page is a regression.
        log.error(`${where}: unexpected root-tree page (only /au-en and /fr-fr are built)`);
        errors++;
      } else {
        const prev = seenCanonicals.get(canonical);
        if (prev) {
          log.error(`${where}: duplicate canonical also used by ${prev}: ${canonical}`);
          errors++;
        }
        seenCanonicals.set(canonical, where);
      }
      canonicalByPage.set(urlPath, canonical);
    }

    // og:image must resolve to a real file in dist
    const ogImages = extractMetaContent(html, 'og:image', 'property');
    if (ogImages.length >= 1 && onSite(ogImages[0])) {
      const imgRel = decodeURIComponent(new URL(ogImages[0]).pathname);
      if (!existsSync(join(DIST, imgRel))) {
        log.error(`${where}: og:image file missing in dist: ${imgRel}`);
        errors++;
      }
    }

    // og:locale must match the URL locale prefix
    const prefix = rel.split('/')[0];
    const expectedOgLocale = OG_LOCALE_BY_PREFIX[prefix];
    const ogLocales = extractMetaContent(html, 'og:locale', 'property');
    if (expectedOgLocale && ogLocales[0] !== expectedOgLocale) {
      log.error(`${where}: og:locale "${ogLocales[0]}" ≠ expected "${expectedOgLocale}"`);
      errors++;
    }

    // every <img> declares intrinsic dimensions (CLS guard)
    for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
      if (!/\bwidth\s*=/.test(tag) || !/\bheight\s*=/.test(tag)) {
        log.error(`${where}: <img> missing width/height (CLS): ${tag.slice(0, 90)}`);
        errors++;
      }
    }

    // hreflang: en-AU + fr-FR + x-default (+ self for the indexed trees), or none (standalone pages)
    const hreflangs = extractHreflangs(html);
    if (hreflangs.length > 0) {
      if (hreflangs.length !== HREFLANG_COUNT || !hreflangs.includes('x-default')) {
        log.error(`${where}: hreflang set must be ${HREFLANG_COUNT} incl. x-default or empty, got [${hreflangs.join(', ')}]`);
        errors++;
      } else if (expectedOgLocale) {
        const selfHreflang = expectedOgLocale.replace('_', '-');
        if (!hreflangs.includes(selfHreflang)) {
          log.error(`${where}: hreflang set missing self (${selfHreflang}): [${hreflangs.join(', ')}]`);
          errors++;
        }
      }
    }
  }

  // sitemap URLs must be self-canonical pages
  let sitemapUrls = 0;
  for (const entry of readdirSync(DIST)) {
    if (!/^sitemap.*\.xml$/.test(entry) || entry === 'sitemap-index.xml') continue;
    const xml = readFileSync(join(DIST, entry), 'utf-8');
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const url = m[1];
      if (!onSite(url)) {
        log.error(`sitemap ${entry}: <loc> not on ${EXPECTED_DOMAIN}: ${url}`);
        errors++;
        continue;
      }
      sitemapUrls++;
      const urlPath = new URL(url).pathname.replace(/\/$/, '') || '/';
      const canonical = canonicalByPage.get(urlPath);
      if (!canonical) {
        log.error(`sitemap ${entry}: URL has no built page: ${url}`);
        errors++;
      } else if (canonical.replace(/\/$/, '') !== url.replace(/\/$/, '')) {
        log.error(`sitemap ${entry}: URL ${url} canonicalizes elsewhere (${canonical})`);
        errors++;
      }
    }
  }

  if (errors === sweepErrors) {
    log.success(`${pageCount} pages swept, ${sitemapUrls} sitemap URLs verified self-canonical — all invariants hold`);
  } else {
    log.error(`Full-site sweep found ${errors - sweepErrors} issue(s) across ${pageCount} pages`);
  }
}

// ---------------------------------------------------------------------------
// Static-file assertions
// ---------------------------------------------------------------------------
function validateStaticFiles() {
  log.section('📦 Static SEO files');

  // robots.txt exists and references the sitemap
  const robotsPath = join(DIST, 'robots.txt');
  if (!existsSync(robotsPath)) {
    log.error('dist/robots.txt is missing');
    errors++;
  } else {
    const robots = readFileSync(robotsPath, 'utf-8');
    log.success('dist/robots.txt exists');
    if (/Sitemap:\s*\S+/i.test(robots)) {
      log.success('robots.txt references a Sitemap');
    } else {
      log.error('robots.txt has no Sitemap directive');
      errors++;
    }
  }

  // sitemap-index.xml exists
  if (existsSync(join(DIST, 'sitemap-index.xml'))) {
    log.success('dist/sitemap-index.xml exists');
  } else {
    log.error('dist/sitemap-index.xml is missing');
    errors++;
  }

  // llms.txt exists
  if (existsSync(join(DIST, 'llms.txt'))) {
    log.success('dist/llms.txt exists');
  } else {
    log.error('dist/llms.txt is missing');
    errors++;
  }

  // security.txt (RFC 9116): present, with a contact, and not about to expire
  const secTxt = join(DIST, '.well-known', 'security.txt');
  if (!existsSync(secTxt)) {
    log.error('dist/.well-known/security.txt is missing');
    errors++;
  } else {
    const txt = readFileSync(secTxt, 'utf-8');
    const expires = Date.parse((txt.match(/^Expires:\s*(\S+)/m) || [])[1] || '');
    const daysLeft = (expires - Date.now()) / 86_400_000;
    if (!/^Contact:\s*\S+/m.test(txt)) {
      log.error('security.txt has no Contact line');
      errors++;
    } else if (!Number.isFinite(daysLeft) || daysLeft < 30) {
      const left = Number.isFinite(daysLeft) ? `${Math.floor(daysLeft)} days` : 'no valid date';
      log.error(`security.txt Expires is missing or under 30 days away (${left}) — renew it`);
      errors++;
    } else {
      log.success(`security.txt present; expires in ${Math.floor(daysLeft)} days`);
    }
  }
}

// ---------------------------------------------------------------------------
// SEO feature guardrails — regression tests for the hardening work:
//   - FAQPage on every service page (both locales), both local landings, and
//     every case study that carries an FAQ
//   - Organization sameAs === business.ts profiles, each surfaced as a footer href
//   - per-locale RSS feeds exist, well-formed, ≥1 item
//   - every /blog/<slug> sitemap URL carries a parseable <lastmod>
// ---------------------------------------------------------------------------
function validateSeoFeatures() {
  log.section('🧩 SEO feature guardrails');
  const before = errors;

  // 1. FAQPage coverage
  const SERVICE_SLUGS = registrySlugs('services.ts');
  if (SERVICE_SLUGS.length === 0) {
    log.error('Could not read service slugs from src/data/services.ts');
    errors++;
  }
  const PREFIXES = ['au-en', 'fr-fr'];
  const faqPages = [];
  for (const slug of SERVICE_SLUGS) {
    for (const pre of PREFIXES) faqPages.push(join(...[pre, 'services', slug, 'index.html'].filter(Boolean)));
  }
  faqPages.push(join('au-en', 'ai-consultancy-sydney', 'index.html'));
  faqPages.push(join('fr-fr', 'conseil-en-ia-paris', 'index.html'));
  // Every case study whose dictionary carries an FAQ must emit FAQPage.
  const enDict = JSON.parse(readFileSync(join(ROOT, 'src', 'i18n', 'ui', 'en.global.json'), 'utf-8'));
  for (const slug of registrySlugs('caseStudies.ts')) {
    if (!enDict[`caseStudyDetail.studies.${slug}.faqs.0.question`]) continue;
    for (const pre of PREFIXES) faqPages.push(join(pre, 'case-studies', slug, 'index.html'));
  }

  let faqOk = 0;
  for (const rel of faqPages) {
    const abs = join(DIST, rel);
    if (!existsSync(abs)) {
      log.error(`FAQPage check: missing page dist/${rel}`);
      errors++;
      continue;
    }
    const faq = collectLdNodes(readFileSync(abs, 'utf-8')).find((n) => n['@type'] === 'FAQPage');
    if (!faq || !Array.isArray(faq.mainEntity) || faq.mainEntity.length === 0) {
      log.error(`dist/${rel}: expected a FAQPage node with ≥1 question`);
      errors++;
    } else {
      faqOk++;
    }
  }
  if (faqOk === faqPages.length) log.success(`FAQPage present on all ${faqOk} service, landing and case-study pages`);

  // 2. sameAs ⇄ business.ts profiles, and footer reciprocity
  const profiles = businessProfiles();
  const homeAbs = join(DIST, 'au-en', 'index.html');
  if (profiles.length && existsSync(homeAbs)) {
    const homeHtml = readFileSync(homeAbs, 'utf-8');
    const org = collectLdNodes(homeHtml).find((n) => n['@type'] === 'Organization');
    const sameAs = Array.isArray(org?.sameAs) ? org.sameAs : [];
    const missingInSchema = profiles.filter((u) => !sameAs.includes(u));
    const extraInSchema = sameAs.filter((u) => !profiles.includes(u));
    if (missingInSchema.length || extraInSchema.length) {
      log.error(`Organization sameAs ≠ business.ts profiles (missing: ${missingInSchema.join(', ') || 'none'}; extra: ${extraInSchema.join(', ') || 'none'})`);
      errors++;
    } else {
      log.success(`Organization sameAs mirrors all ${profiles.length} business.ts profiles`);
    }
    const notLinked = profiles.filter((u) => !homeHtml.includes(`href="${u}"`));
    if (notLinked.length) {
      log.error(`Profiles in sameAs but not linked in the footer: ${notLinked.join(', ')}`);
      errors++;
    } else {
      log.success('Every profile is reciprocally linked in the footer');
    }
  } else {
    log.error('Could not read profiles from business.ts or dist/au-en/index.html');
    errors++;
  }

  // 3. RSS feeds
  const feeds = ['rss.xml', join('fr-fr', 'rss.xml')];
  for (const rel of feeds) {
    const abs = join(DIST, rel);
    if (!existsSync(abs)) {
      log.error(`Missing RSS feed: dist/${rel}`);
      errors++;
      continue;
    }
    const xml = readFileSync(abs, 'utf-8');
    const open = (xml.match(/<item>/g) || []).length;
    const close = (xml.match(/<\/item>/g) || []).length;
    if (!xml.includes('<rss') || open === 0 || open !== close) {
      log.error(`dist/${rel}: malformed RSS (has <rss>: ${xml.includes('<rss')}, <item> open/close: ${open}/${close})`);
      errors++;
    } else {
      log.success(`dist/${rel}: valid RSS with ${open} item(s)`);
    }
  }

  // 4. Blog sitemap URLs carry a parseable lastmod
  let blogUrls = 0;
  let blogMissingLastmod = 0;
  for (const entry of readdirSync(DIST)) {
    if (!/^sitemap.*\.xml$/.test(entry) || entry === 'sitemap-index.xml') continue;
    const xml = readFileSync(join(DIST, entry), 'utf-8');
    for (const block of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const body = block[1];
      if (!/<loc>[^<]*\/blog\/[a-z0-9-]+<\/loc>/.test(body)) continue;
      blogUrls++;
      const lm = body.match(/<lastmod>([^<]+)<\/lastmod>/);
      if (!lm || Number.isNaN(Date.parse(lm[1]))) blogMissingLastmod++;
    }
  }
  if (blogUrls === 0) {
    log.error('No /blog/<slug> URLs found in the sitemap');
    errors++;
  } else if (blogMissingLastmod > 0) {
    log.error(`${blogMissingLastmod}/${blogUrls} blog sitemap URLs lack a parseable <lastmod>`);
    errors++;
  } else {
    log.success(`All ${blogUrls} blog sitemap URLs carry a valid <lastmod>`);
  }

  if (errors === before) log.success('All SEO feature guardrails hold');
}

// ---------------------------------------------------------------------------
// Rendered meta lengths (FATAL): what search engines actually see, per page.
//   <title> ≤ 60 and meta description 70–160, counted in code points after
//   decoding HTML entities. The i18n gate only sees dictionary keys; titles
//   composed from a headline plus the brand suffix are only visible here.
// ---------------------------------------------------------------------------
const META_TITLE_MAX = 60;
const META_DESC_MIN = 70;
const META_DESC_MAX = 160;

function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' })[e]);
}

function validateMetaLengths() {
  log.section('📏 Rendered meta lengths (every indexable page)');
  const before = errors;
  let pages = 0;
  for (const file of walkHtml(DIST)) {
    const html = readFileSync(file, 'utf8');
    if (/<meta name="robots" content="noindex/.test(html)) continue;
    pages++;
    const where = relative(DIST, file);
    const title = decodeEntities((html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').trim();
    const desc = decodeEntities((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '').trim();
    const tLen = [...title].length;
    const dLen = [...desc].length;
    if (tLen > META_TITLE_MAX) {
      log.error(`${where}: <title> is ${tLen} chars (max ${META_TITLE_MAX}) — "${title}"`);
      errors++;
    }
    if (dLen < META_DESC_MIN || dLen > META_DESC_MAX) {
      log.error(`${where}: description is ${dLen} chars (want ${META_DESC_MIN}–${META_DESC_MAX})`);
      errors++;
    }
  }
  if (errors === before) log.success(`All ${pages} indexable pages have titles ≤ ${META_TITLE_MAX} and descriptions ${META_DESC_MIN}–${META_DESC_MAX} chars`);
}

// ---------------------------------------------------------------------------
// Build-output guards: defects that no source check can see
//   - CSS: Lightning CSS keeps only the -webkit- line when a rule lists
//     `backdrop-filter` then `-webkit-backdrop-filter`, silently dropping the
//     blur in Chromium and Firefox. Every selector that has the prefixed
//     property must also carry the unprefixed one — in the same rule, or in a
//     rule of its own (the prefixed line lives in an `@supports not` block so
//     the minifier cannot merge the pair away; see global.css).
//   - HTML: JSX drops the space between a closing inline tag and the next
//     expression on a new line ("Enterprise-grade</mark>rigour").
// ---------------------------------------------------------------------------
function* walkExt(dir, ext) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) yield* walkExt(p, ext);
    else if (entry.endsWith(ext)) yield p;
  }
}

function validateBuildOutput() {
  log.section('🧱 Build-output guards (CSS + HTML)');
  const before = errors;

  let blocks = 0;
  const UNPREFIXED = /(^|;|\s)backdrop-filter\s*:/;
  for (const file of walkExt(DIST, '.css')) {
    const css = readFileSync(file, 'utf8');
    const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)];
    const unprefixed = new Set();
    for (const m of rules) {
      if (UNPREFIXED.test(m[2])) for (const sel of m[1].split(',')) unprefixed.add(sel.trim());
    }
    for (const m of rules) {
      const body = m[2];
      if (!body.includes('-webkit-backdrop-filter')) continue;
      blocks++;
      if (!UNPREFIXED.test(body) && !m[1].split(',').every((sel) => unprefixed.has(sel.trim()))) {
        log.error(`${relative(ROOT, file)}: "${m[1].trim().slice(0, 60)}" has -webkit-backdrop-filter without backdrop-filter`);
        errors++;
      }
    }
  }
  if (errors === before) log.success(`backdrop-filter pairing holds (${blocks} prefixed rule block(s))`);

  const joinBefore = errors;
  const JOIN = /<\/(mark|strong|em|a|b|i|code)>(?=[A-Za-zÀ-ÖØ-öø-ÿ])/g;
  for (const file of walkHtml(DIST)) {
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(JOIN)) {
      const ctx = html.slice(Math.max(0, m.index - 30), m.index + 20).replace(/\s+/g, ' ');
      log.error(`${relative(DIST, file)}: word joined after </${m[1]}> … ${ctx}`);
      errors++;
    }
  }
  if (errors === joinBefore) log.success('No words joined after closing inline tags');
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function main() {
  console.log(`
${colors.cyan}╔════════════════════════════════════════════════════════════╗
║                                                            ║
║      🎯 ALGORYTHMOS SEO VALIDATION (dist/) 🎯              ║
║                                                            ║
║      Validates the built static HTML output                ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝${colors.reset}
  `);

  if (!existsSync(DIST)) {
    log.error('No dist/ directory found. Run `npm run build` first.');
    process.exit(1);
  }

  for (const page of PAGES) validatePage(page);
  validateAllPages();
  validateStructuredData();
  validateStaticFiles();
  validateSeoFeatures();
  validateMetaLengths();
  validateBuildOutput();

  log.section('📊 VALIDATION SUMMARY');
  console.log(`
  Total Errors:   ${colors.red}${errors}${colors.reset}
  Total Warnings: ${colors.yellow}${warnings}${colors.reset}
  `);

  if (errors === 0) {
    log.success('🎉 ALL SEO CHECKS PASSED on dist/.');
    process.exit(0);
  }
  log.error(`❌ FAILED with ${errors} error(s).`);
  process.exit(1);
}

main();
