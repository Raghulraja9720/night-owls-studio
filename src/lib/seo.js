/**
 * Centralized SEO, Canonical, Open Graph, and JSON-LD Configuration
 * for The Syvorah Ventures.
 */
export const PRODUCTION_SITE_URL = 'https://syvorah-ventures.vercel.app';
export const BRAND_NAME = 'The Syvorah Ventures';
export const DEFAULT_OG_IMAGE = `${PRODUCTION_SITE_URL}/assets/logo/syvorah-og-cover.png`;
export const BRAND_LOGO_URL = `${PRODUCTION_SITE_URL}/assets/logo/syvorah-logo.png`;
export const DEFAULT_INSTAGRAM_URL = 'https://www.instagram.com/the_syvorah_ventures?jplx=MXU0b2hoa25vemIxaA%3D%3D&utm_source=qr';

export const VERIFIED_CONTACT = {
  email: 'contact.nightowls.team@gmail.com',
  telephone: '+91-85318-07705',
  instagram: DEFAULT_INSTAGRAM_URL
};

/**
 * Resolves the active Instagram profile URL, migrating empty or legacy
 * night_owls_studios DB values to The Syvorah Ventures official profile.
 */
export function resolveInstagramUrl(configuredUrl) {
  const trimmed = configuredUrl ? String(configuredUrl).trim() : '';
  if (!trimmed || /night_owls_studios/i.test(trimmed)) {
    return DEFAULT_INSTAGRAM_URL;
  }
  return trimmed;
}

/**
 * Extracts a clean @handle from an Instagram URL without query parameters.
 */
export function getInstagramHandle(url) {
  const target = url || DEFAULT_INSTAGRAM_URL;
  try {
    const parsed = new URL(target);
    const slug = parsed.pathname.split('/').filter(Boolean).pop();
    return slug ? `@${slug}` : '@the_syvorah_ventures';
  } catch {
    const clean = String(target).split(/[?#]/)[0].split('/').filter(Boolean).pop();
    return clean ? `@${clean}` : '@the_syvorah_ventures';
  }
}

export const ROUTE_SEO = {
  home: {
    path: '/',
    title: 'The Syvorah Ventures | Web Development & Digital Marketing',
    description:
      'The Syvorah Ventures helps businesses grow online with professional website development, digital marketing, lead generation, creative design and branding services.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    type: 'website',
    breadcrumbName: 'Home'
  },
  about: {
    path: '/about',
    title: 'About The Syvorah Ventures | Web Engineering & Digital Collective',
    description:
      'Learn how The Syvorah Ventures builds high-performing websites, SEO strategies, Meta Ads campaigns, and creative branding for startups and growing businesses.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    type: 'website',
    breadcrumbName: 'About'
  },
  services: {
    path: '/services',
    title: 'Website Development, Digital Marketing & Creative Design | The Syvorah Ventures',
    description:
      'Explore responsive website development, custom web applications, UI/UX design, SEO services, Meta Ads lead generation, and creative design by The Syvorah Ventures.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    type: 'website',
    breadcrumbName: 'Services'
  },
  work: {
    path: '/work',
    title: 'Sample Work & Portfolio | Websites & Meta Ads — The Syvorah Ventures',
    description:
      'Browse websites, web applications, 3D interior showcases, and high-converting Meta Ads video creatives built by The Syvorah Ventures.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    type: 'website',
    breadcrumbName: 'Work'
  },
  team: {
    path: '/team',
    title: 'Leadership & Core Team | The Syvorah Ventures',
    description:
      'Meet the developers, UI/UX designers, Meta Ads specialists, SEO analysts, and video editors at The Syvorah Ventures.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    type: 'website',
    breadcrumbName: 'Team'
  },
  contact: {
    path: '/contact',
    title: 'Contact & Book Free Consultation | The Syvorah Ventures',
    description:
      'Contact The Syvorah Ventures for custom website development, Meta Ads, SEO, or branding consultation. Direct WhatsApp, phone, and enquiry support.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    type: 'website',
    breadcrumbName: 'Contact'
  },
  'not-found': {
    path: '/404',
    title: 'Page Not Found | The Syvorah Ventures',
    description: 'The requested page could not be found on The Syvorah Ventures.',
    robots: 'noindex, follow',
    type: 'website',
    breadcrumbName: 'Not Found'
  },
  admin: {
    path: '/admin',
    title: 'Admin CMS | The Syvorah Ventures',
    description: 'Private administration portal for The Syvorah Ventures.',
    robots: 'noindex, nofollow, noarchive',
    type: 'website',
    breadcrumbName: 'Admin'
  }
};

function upsertMetaTag(selector, attributes) {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attributes).forEach(([key, val]) => {
    el.setAttribute(key, val);
  });
}

function upsertCanonical(href) {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function updateRouteJsonLd(schemaObj) {
  if (typeof document === 'undefined') return;
  const scriptId = 'syvorah-route-jsonld';
  let script = document.getElementById(scriptId);
  if (!schemaObj) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schemaObj);
}

function isPreviewDeployment() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host.endsWith('.vercel.app') && host !== 'syvorah-ventures.vercel.app';
}

function toAbsoluteUrl(maybeRelative) {
  if (!maybeRelative) return DEFAULT_OG_IMAGE;
  if (maybeRelative.startsWith('http://') || maybeRelative.startsWith('https://')) {
    return maybeRelative;
  }
  const normalizedPath = maybeRelative.startsWith('/') ? maybeRelative : `/${maybeRelative}`;
  return `${PRODUCTION_SITE_URL}${normalizedPath}`;
}

/**
 * Updates document title, meta description, robots, canonical URL, Open Graph,
 * Twitter Card metadata, and route-level JSON-LD for public SPA routes.
 */
export function applyPageSeo(pageKey) {
  if (typeof document === 'undefined') return;
  const meta = ROUTE_SEO[pageKey] || ROUTE_SEO.home;
  const canonicalUrl = pageKey === 'not-found' || pageKey === 'admin' ? '' : `${PRODUCTION_SITE_URL}${meta.path}`;
  const robotsValue = isPreviewDeployment() ? 'noindex, nofollow' : meta.robots;

  document.title = meta.title;
  upsertMetaTag('meta[name="description"]', { name: 'description', content: meta.description });
  upsertMetaTag('meta[name="robots"]', { name: 'robots', content: robotsValue });
  upsertCanonical(canonicalUrl);

  const shareUrl = canonicalUrl || PRODUCTION_SITE_URL;
  upsertMetaTag('meta[property="og:title"]', { property: 'og:title', content: meta.title });
  upsertMetaTag('meta[property="og:description"]', { property: 'og:description', content: meta.description });
  upsertMetaTag('meta[property="og:url"]', { property: 'og:url', content: shareUrl });
  upsertMetaTag('meta[property="og:type"]', { property: 'og:type', content: meta.type });
  upsertMetaTag('meta[property="og:site_name"]', { property: 'og:site_name', content: BRAND_NAME });
  upsertMetaTag('meta[property="og:image"]', { property: 'og:image', content: DEFAULT_OG_IMAGE });

  upsertMetaTag('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
  upsertMetaTag('meta[name="twitter:title"]', { name: 'twitter:title', content: meta.title });
  upsertMetaTag('meta[name="twitter:description"]', { name: 'twitter:description', content: meta.description });
  upsertMetaTag('meta[name="twitter:image"]', { name: 'twitter:image', content: DEFAULT_OG_IMAGE });

  if (pageKey === 'not-found' || pageKey === 'admin') {
    updateRouteJsonLd(null);
    return;
  }

  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      isPartOf: { '@id': `${PRODUCTION_SITE_URL}/#website` },
      publisher: { '@id': `${PRODUCTION_SITE_URL}/#organization` },
      inLanguage: 'en-IN'
    }
  ];

  if (pageKey !== 'home') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${PRODUCTION_SITE_URL}/`
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: meta.breadcrumbName,
          item: canonicalUrl
        }
      ]
    });
  }

  if (pageKey === 'services') {
    graph.push({
      '@type': 'ItemList',
      name: 'Digital Services by The Syvorah Ventures',
      itemListElement: [
        'Website & Web App Development',
        'UI/UX Design',
        'Responsive Website Development',
        'Digital Marketing & Lead Generation',
        'Meta Ads Management',
        'SEO Optimization',
        'Creative Design & Video Editing'
      ].map((serviceName, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'Service',
          name: serviceName,
          provider: { '@id': `${PRODUCTION_SITE_URL}/#organization` }
        }
      }))
    });
  }

  updateRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': graph
  });
}

/**
 * Updates metadata and CreativeWork + BreadcrumbList schema dynamically for a project case study.
 */
export function applyCaseStudySeo(project) {
  if (typeof document === 'undefined' || !project) return;
  const slugPart = project.slug || project.id;
  const canonicalUrl = `${PRODUCTION_SITE_URL}/work/${slugPart}`;
  const title = project.seo_title
    ? `${project.seo_title} | ${BRAND_NAME}`
    : `${project.title} — Case Study | ${BRAND_NAME}`;
  const description =
    project.seo_description ||
    project.full_description ||
    project.short_description ||
    `${project.title} digital engineering case study by ${BRAND_NAME}.`;
  const trimmedDesc = description.length > 160 ? `${description.slice(0, 157)}...` : description;
  const shareImage = toAbsoluteUrl(project.cover_image);
  const robotsValue = isPreviewDeployment()
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  document.title = title;
  upsertMetaTag('meta[name="description"]', { name: 'description', content: trimmedDesc });
  upsertMetaTag('meta[name="robots"]', { name: 'robots', content: robotsValue });
  upsertCanonical(canonicalUrl);

  upsertMetaTag('meta[property="og:title"]', { property: 'og:title', content: title });
  upsertMetaTag('meta[property="og:description"]', { property: 'og:description', content: trimmedDesc });
  upsertMetaTag('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
  upsertMetaTag('meta[property="og:type"]', { property: 'og:type', content: 'article' });
  upsertMetaTag('meta[property="og:site_name"]', { property: 'og:site_name', content: BRAND_NAME });
  upsertMetaTag('meta[property="og:image"]', { property: 'og:image', content: shareImage });

  upsertMetaTag('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
  upsertMetaTag('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
  upsertMetaTag('meta[name="twitter:description"]', { name: 'twitter:description', content: trimmedDesc });
  upsertMetaTag('meta[name="twitter:image"]', { name: 'twitter:image', content: shareImage });

  updateRouteJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${canonicalUrl}#work`,
        url: canonicalUrl,
        name: project.title,
        description: trimmedDesc,
        image: shareImage,
        creator: { '@id': `${PRODUCTION_SITE_URL}/#organization` },
        ...(project.live_url ? { sameAs: [project.live_url] } : {})
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${PRODUCTION_SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Work', item: `${PRODUCTION_SITE_URL}/work` },
          { '@type': 'ListItem', position: 3, name: project.title, item: canonicalUrl }
        ]
      }
    ]
  });
}

/**
 * Enforces noindex/nofollow protection on all Admin routes.
 */
export function applyAdminSeo() {
  applyPageSeo('admin');
}
