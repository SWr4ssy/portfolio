import assert from 'node:assert/strict';
import test from 'node:test';
import { legacyRedirect, parseHash, parseLocation } from '../src/routes.mjs';

test('recognizes home and section hashes', () => {
  for (const hash of ['', '#', '#/', '#about', '#skills', '#projects', '#contact']) {
    assert.deepEqual(parseHash(hash), { kind: 'home' }, hash);
  }
});

test('matches named pages only at the deployment root or prefix', () => {
  const cases = [
    ['/', '/', { kind: 'home' }],
    ['/index.html', '/', { kind: 'home' }],
    ['/portfolio/', '/portfolio/', { kind: 'home' }],
    ['/portfolio/index.html', '/portfolio/', { kind: 'home' }],
    ['/work.html', '/', { kind: 'work' }],
    ['/portfolio/work.html', '/portfolio/', { kind: 'work' }],
    ['/portfolio/about.html', '/portfolio/', { kind: 'about' }],
    ['/about.html/extra', '/', { kind: 'notFound' }],
    ['/elsewhere/work.html', '/portfolio/', { kind: 'notFound' }],
  ];
  for (const [pathname, baseUrl, expected] of cases) {
    assert.deepEqual(parseLocation({ pathname, search: '', hash: '' }, baseUrl), expected);
  }
});

test('parses exactly one valid project slug and ignores other query parameters', () => {
  for (const [search, expected] of [
    ['?slug=first-project', { kind: 'project', slug: 'first-project' }],
    ['?other=x&slug=unknown-project', { kind: 'project', slug: 'unknown-project' }],
    ['', { kind: 'notFound' }], ['?slug=', { kind: 'notFound' }],
    ['?slug=a&slug=b', { kind: 'notFound' }], ['?slug=%ZZ', { kind: 'notFound' }],
    ['?slug=Bad', { kind: 'notFound' }], ['?slug=a--b', { kind: 'notFound' }],
  ]) {
    assert.deepEqual(parseLocation({ pathname: '/project.html', search, hash: '' }, '/'), expected, search);
    assert.deepEqual(parseLocation({ pathname: '/site/project.html', search, hash: '' }, '/site/'), expected, search);
  }
});

test('redirects only supported legacy hashes from home, at root and prefix', () => {
  const cases = [
    ['#/project/a-b', 'project.html?slug=a-b'], ['#projects', 'work.html'],
    ['#about', 'about.html#about'], ['#skills', 'about.html#skills'], ['#contact', 'about.html#contact'],
  ];
  for (const [hash, path] of cases) {
    assert.equal(legacyRedirect({ pathname: '/', search: '', hash }, 'https://example.test/'), `https://example.test/${path}`);
    assert.equal(legacyRedirect({ pathname: '/site/', search: '', hash }, 'https://example.test/site/'), `https://example.test/site/${path}`);
  }
  assert.equal(legacyRedirect({ pathname: '/site/', search: '?lang=it', hash: '#/project/a-b' }, 'https://example.test/site/'), 'https://example.test/site/project.html?slug=a-b&lang=it');
  assert.equal(legacyRedirect({ pathname: '/', search: '?lang=it', hash: '#contact' }, 'https://example.test/'), 'https://example.test/about.html?lang=it#contact');
  for (const hash of ['#main-content', '#', '#/', '#/project/%61', '#/project/bad--slug']) {
    assert.equal(legacyRedirect({ pathname: '/', search: '', hash }, 'https://example.test/'), null, hash);
  }
  assert.equal(legacyRedirect({ pathname: '/work.html', search: '', hash: '#projects' }, 'https://example.test/'), null);
});

test('recognizes project hashes with valid slugs', () => {
  for (const slug of ['a', 'project1', 'first-project', 'a1-b2']) {
    assert.deepEqual(parseHash(`#/project/${slug}`), { kind: 'project', slug });
  }
});

test('rejects query-bearing, extra-segment, encoded, and malformed hashes', () => {
  for (const hash of [
    '#/project/example?query=1',
    '#/project/example/extra',
    '#/project/%65xample',
    '#/project/-example',
    '#/project/example-',
    '#/project/example--project',
    '#/project/Example',
    '#about?query=1',
    '#/unknown',
    '#//',
    null,
  ]) {
    assert.deepEqual(parseHash(hash), { kind: 'notFound' }, String(hash));
  }
});
