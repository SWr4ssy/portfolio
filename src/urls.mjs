const HTTPS_PREFIX = 'https://';
const MAILTO_PATTERN = /^mailto:[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const TEL_PATTERN = /^tel:\+?[0-9]{6,15}$/;
const ASSET_PATTERN = /^assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|avif|gif|mp4|webm|vtt)$/;
const PROJECT_SVG_PATTERN = /^assets\/projects\/[a-z0-9]+(?:-[a-z0-9]+)*\/[A-Za-z0-9_-]+\.svg$/;
const PROJECT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const GAME_PAGE_URLS = new Set([
  'https://swr4ssy.itch.io/how-it-hends',
  'https://luca-oropallo.itch.io/star-race',
  'https://lucabrunetti.itch.io/xenolith',
]);

export function gamePageUrl(value) {
  return typeof value === 'string' && GAME_PAGE_URLS.has(value) ? value : null;
}

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm']);
const CAPTIONS_EXTENSIONS = new Set(['vtt']);

export function httpsUrl(value) {
  if (typeof value !== 'string' || value !== value.trim()) return null;
  if (/[\s\x00-\x1f\x7f\\]/.test(value) || !value.startsWith(HTTPS_PREFIX)) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) return null;
  if (url.port && url.port !== '443') return null;
  return url.href;
}

export function contactUrl(value) {
  if (typeof value === 'string' && MAILTO_PATTERN.test(value)) return value;
  if (typeof value === 'string' && TEL_PATTERN.test(value)) return value;
  return httpsUrl(value);
}

export function pageUrl(kind, slug, baseUrl, locale = 'it') {
  const pages = {
    home: 'index.html',
    work: 'work.html',
    about: 'about.html',
    project: 'project.html',
  };
  const page = pages[kind];
  if (!page) throw new Error(`Invalid page kind: ${kind}`);
  if (kind === 'project' && (typeof slug !== 'string' || !PROJECT_SLUG_PATTERN.test(slug))) {
    throw new Error(`Invalid project slug: ${slug}`);
  }
  if (locale !== 'en' && locale !== 'it') throw new Error(`Invalid locale: ${locale}`);

  const url = new URL(page, baseUrl);
  if (kind === 'project') url.searchParams.set('slug', slug);
  if (locale === 'en') url.searchParams.set('lang', locale);
  return url.href;
}

export function assetUrl(value, kind) {
  if (typeof value !== 'string') return null;
  if (kind === 'image' && value.endsWith('.svg')) return PROJECT_SVG_PATTERN.test(value) ? value : null;
  const match = ASSET_PATTERN.exec(value);
  if (!match) return null;

  const allowedExtensions = {
    image: IMAGE_EXTENSIONS,
    video: VIDEO_EXTENSIONS,
    captions: CAPTIONS_EXTENSIONS,
  }[kind];
  if (!allowedExtensions || !allowedExtensions.has(match[1])) return null;
  return value;
}
