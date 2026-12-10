import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_UI } from '../src/content.mjs?v=hero-media-1';
import { loadSite } from '../src/load.mjs';

const baseUrl = 'https://example.test/app/';
const profile = { template: true, name: null, nickname: 'Alias', role: 'Designer', intro: 'Hello', about: ['About'], skills: [], links: [] };
const projects = [{ slug: 'first', template: false, title: 'First', classification: 'fictional-concept', summary: 'Summary', overview: ['Overview'], interaction: ['Interaction'], rationale: ['Rationale'] }];
const ui = Object.fromEntries(Object.keys(DEFAULT_UI).map((key) => [key, `translated ${key}`]));
const data = { 'profile.json': profile, 'projects.json': projects, 'ui.en.json': ui };

function responseFor(url, overrides = {}) {
  const file = new URL(url).pathname.split('/').at(-1);
  return { ok: true, json: async () => data[file], ...overrides };
}

test('loads and validates each resource from URLs beneath baseUrl', async () => {
  const requested = [];
  const result = await loadSite(async (url) => {
    requested.push(url.href);
    return responseFor(url);
  }, baseUrl);

  assert.deepEqual(requested, [
    'https://example.test/app/content/profile.json',
    'https://example.test/app/content/projects.json',
    'https://example.test/app/content/ui.en.json?v=hero-media-1',
  ]);
  assert.deepEqual(result, { profile, projects: [{ ...projects[0], contributions: [], media: [], gameUrl: null }], ui });
});

test('falls back independently when a request rejects or is non-OK', async () => {
  const result = await loadSite(async (url) => {
    if (url.pathname.endsWith('profile.json')) throw new Error('offline');
    if (url.pathname.endsWith('projects.json')) return responseFor(url, { ok: false });
    return responseFor(url);
  }, baseUrl);

  assert.deepEqual(result, { profile: null, projects: null, ui });
});

test('falls back independently for invalid JSON and invalid content', async () => {
  const result = await loadSite(async (url) => {
    if (url.pathname.endsWith('profile.json')) return responseFor(url, { json: async () => { throw new SyntaxError('invalid JSON'); } });
    if (url.pathname.endsWith('projects.json')) return responseFor(url, { json: async () => [{ slug: 'Invalid slug', template: false, title: 'Bad', overview: ['Overview'] }] });
    return responseFor(url, { json: async () => ({ unexpected: 'key' }) });
  }, baseUrl);

  assert.deepEqual(result, { profile: null, projects: null, ui: DEFAULT_UI });
});

test('loads translated UI locale metadata, omits legacy metadata, and independently falls back for invalid metadata', async () => {
  const translated = { ...ui, locale: 'fr-ca', dir: 'rtl' };
  const valid = await loadSite(async (url) => responseFor(url, { json: async () => url.pathname.endsWith('ui.en.json') ? translated : data[new URL(url).pathname.split('/').at(-1)] }), baseUrl);
  assert.deepEqual(valid.ui, { ...ui, locale: 'fr-CA', dir: 'rtl' });

  const legacy = await loadSite(async (url) => responseFor(url), baseUrl);
  assert.deepEqual(legacy.ui, ui);
  assert.equal(Object.hasOwn(legacy.ui, 'locale'), false);
  assert.equal(Object.hasOwn(legacy.ui, 'dir'), false);

  const invalid = await loadSite(async (url) => responseFor(url, { json: async () => url.pathname.endsWith('ui.en.json') ? { ...ui, locale: 'not a tag' } : data[new URL(url).pathname.split('/').at(-1)] }), baseUrl);
  assert.equal(invalid.ui, DEFAULT_UI);
  assert.deepEqual(invalid.profile, profile);
  assert.deepEqual(invalid.projects, [{ ...projects[0], contributions: [], media: [], gameUrl: null }]);
});

test('Italian loads translated profile, projects and UI, falling back independently to English', async () => {
  const italianProfile = { ...profile, intro: 'Ciao', links: [{ label: 'Telefono', url: 'tel:+393286796227' }] };
  const italianProjects = [{ ...projects[0], summary: 'Esempio fittizio' }];
  const italianUi = { ...ui, locale: 'it', dir: 'ltr' };
  const translations = { 'profile.it.json': italianProfile, 'projects.it.json': italianProjects, 'ui.it.json': italianUi };
  const requested = [];
  const result = await loadSite(async url => {
    requested.push(url.pathname);
    return { ok: true, json: async () => translations[url.pathname.split('/').at(-1)] ?? data[url.pathname.split('/').at(-1)] };
  }, baseUrl, 'it');
  assert.deepEqual(result, { profile: italianProfile, projects: [{ ...italianProjects[0], contributions: [], media: [], gameUrl: null }], ui: italianUi });
  assert.ok(requested.every(path => path.startsWith('/app/content/')));
  assert.equal(requested.length, 6);

  const fallback = await loadSite(async url => {
    if (url.pathname.endsWith('profile.it.json')) throw new Error('offline');
    if (url.pathname.endsWith('projects.it.json')) return { ok: true, json: async () => [{ unexpected: true }] };
    if (url.pathname.endsWith('ui.it.json')) return { ok: false };
    return responseFor(url);
  }, baseUrl, 'it');
  assert.deepEqual(fallback, { profile, projects: [{ ...projects[0], contributions: [], media: [], gameUrl: null }], ui });
});
