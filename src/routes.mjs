const SECTION_HASHES = new Set([
  '#about',
  '#skills',
  '#projects',
  '#contact',
]);

const PROJECT_HASH = /^#\/project\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

export function parseHash(hash) {
  if (hash === '' || hash === '#' || hash === '#/' || SECTION_HASHES.has(hash)) {
    return { kind: 'home' };
  }

  const projectMatch = typeof hash === 'string' && hash.match(PROJECT_HASH);
  if (projectMatch) {
    return { kind: 'project', slug: projectMatch[1] };
  }

  return { kind: 'notFound' };
}

const PROJECT_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function deploymentPath(baseUrl) {
  const path = new URL(baseUrl, 'http://localhost').pathname;
  return path.endsWith('/') ? path : `${path}/`;
}

function parseQuery(search) {
  const values = new Map();
  try {
    for (const part of (search || '').replace(/^\?/, '').split('&')) {
      if (part === '') continue;
      const split = part.indexOf('=');
      const key = decodeURIComponent((split < 0 ? part : part.slice(0, split)).replace(/\+/g, ' '));
      const value = decodeURIComponent((split < 0 ? '' : part.slice(split + 1)).replace(/\+/g, ' '));
      values.set(key, [...(values.get(key) || []), value]);
    }
  } catch {
    return null;
  }
  return values;
}

export function parseLocation(locationLike, baseUrl) {
  const prefix = deploymentPath(baseUrl);
  let pathname = locationLike?.pathname;
  if (typeof pathname !== 'string') return { kind: 'notFound' };
  if (pathname === prefix.slice(0, -1)) pathname += '/';
  if (pathname === prefix || pathname === `${prefix}index.html`) return { kind: 'home' };
  if (!pathname.startsWith(prefix)) return { kind: 'notFound' };

  const page = pathname.slice(prefix.length);
  if (page === 'work.html') return { kind: 'work' };
  if (page === 'about.html') return { kind: 'about' };
  if (page !== 'project.html') return { kind: 'notFound' };

  const query = parseQuery(locationLike.search);
  const slugs = query?.get('slug');
  if (!slugs || slugs.length !== 1 || !PROJECT_SLUG.test(slugs[0])) return { kind: 'notFound' };
  return { kind: 'project', slug: slugs[0] };
}

export function legacyRedirect(locationLike, baseUrl) {
  if (parseLocation(locationLike, baseUrl).kind !== 'home') return null;
  const hash = locationLike.hash || '';
  const base = new URL(baseUrl, 'http://localhost');
  const prefix = deploymentPath(baseUrl);
  let destination;
  const project = hash.match(PROJECT_HASH);
  if (project) {
    destination = new URL(`${prefix}project.html`, base);
    destination.searchParams.set('slug', project[1]);
  } else if (hash === '#projects') {
    destination = new URL(`${prefix}work.html`, base);
  } else if (['#about', '#skills', '#contact'].includes(hash)) {
    destination = new URL(`${prefix}about.html`, base);
    destination.hash = hash;
  } else {
    return null;
  }
  if (new URLSearchParams(locationLike.search).get('lang') === 'en') destination.searchParams.set('lang', 'en');
  return destination.href;
}
