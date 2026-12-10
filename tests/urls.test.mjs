import test from 'node:test';
import assert from 'node:assert/strict';
import { assetUrl, contactUrl, gamePageUrl, httpsUrl, pageUrl } from '../src/urls.mjs';

test('gamePageUrl accepts only the exact approved itch.io game pages', () => {
  for (const url of ['https://swr4ssy.itch.io/how-it-hends', 'https://luca-oropallo.itch.io/star-race', 'https://lucabrunetti.itch.io/xenolith']) assert.equal(gamePageUrl(url), url);
  for (const url of ['https://swr4ssy.itch.io/how-it-hends/', 'https://swr4ssy.itch.io/how-it-hends?x=1', 'https://swr4ssy.itch.io/how-it-hends#x', 'https://user@swr4ssy.itch.io/how-it-hends', 'https://swr4ssy.itch.io:443/how-it-hends', 'https://swr4ssy.itch.io/%68ow-it-hends', 'https://swr4ssy.itch.io/other', null, 1]) assert.equal(gamePageUrl(url), null);
});

test('pageUrl builds absolute page links at root and under a prefix', () => {
  assert.equal(pageUrl('home', null, 'https://example.com/'), 'https://example.com/index.html');
  assert.equal(pageUrl('work', null, 'https://example.com/portfolio/'), 'https://example.com/portfolio/work.html');
  assert.equal(pageUrl('about', null, 'https://example.com/'), 'https://example.com/about.html');
  assert.equal(pageUrl('project', 'my-project', 'https://example.com/portfolio/'), 'https://example.com/portfolio/project.html?slug=my-project');
  assert.equal(pageUrl('project', 'my-project', 'https://example.com/portfolio/', 'it'), 'https://example.com/portfolio/project.html?slug=my-project&lang=it');
  assert.equal(pageUrl('about', null, 'https://example.com/portfolio/', 'it'), 'https://example.com/portfolio/about.html?lang=it');
});

test('pageUrl rejects invalid project slugs and page kinds', () => {
  for (const slug of [null, '', 'Upper', 'a--b', '../a', 'a_b']) {
    assert.throws(() => pageUrl('project', slug, 'https://example.com/'));
  }
  assert.throws(() => pageUrl('unknown', null, 'https://example.com/'));
  assert.throws(() => pageUrl('home', null, 'https://example.com/', 'fr'));
});

test('httpsUrl accepts canonical HTTPS URLs and returns URL href', () => {
  assert.equal(httpsUrl('https://example.com/path'), 'https://example.com/path');
  assert.equal(httpsUrl('https://EXAMPLE.com:443'), 'https://example.com/');
  assert.equal(httpsUrl('https://example.com/a b'), null);
});

test('httpsUrl rejects other protocols, credentials, ports, and unsafe input', () => {
  for (const value of [
    null, 42, ' http://example.com', 'http://example.com', 'HTTPS://example.com',
    'https://user@example.com', 'https://user:pass@example.com',
    'https://example.com:444', 'https://example.com/path with space',
    'https://example.com\\@evil.test', 'https://example.com\n',
  ]) {
    assert.equal(httpsUrl(value), null, String(value));
  }
});

test('contactUrl accepts HTTPS, email, and telephone links', () => {
  assert.equal(contactUrl('https://example.com'), 'https://example.com/');
  assert.equal(contactUrl('mailto:alex+work@example-domain.com'), 'mailto:alex+work@example-domain.com');
  assert.equal(contactUrl('tel:+393286796227'), 'tel:+393286796227');
  for (const value of ['mailto:a@example', 'mailto:a@host_name.com', 'mailto:a b@example.com', 'tel:123', 'tel:+39-3286796227', 'tel:3286796227;ext=42']) {
    assert.equal(contactUrl(value), null);
  }
});

test('assetUrl restricts local paths and extensions by media kind', () => {
  for (const [kind, value] of [
    ['image', 'assets/photo.jpg'], ['image', 'assets/people/person_1.webp'],
    ['video', 'assets/video.mp4'], ['video', 'assets/clips/demo.webm'],
    ['captions', 'assets/captions/en.vtt'],
    ['image', 'assets/projects/demo/icon.svg'],
  ]) assert.equal(assetUrl(value, kind), value);

  for (const [kind, value] of [
    ['image', 'assets/movie.mp4'], ['video', 'assets/image.png'],
    ['captions', 'assets/movie.webm'], ['image', 'assets/icon.svg'],
    ['image', 'https://example.com/photo.jpg'], ['image', '/assets/photo.jpg'],
    ['image', 'assets/../photo.jpg'], ['image', 'assets/%2e%2e/photo.jpg'],
    ['image', 'assets/photo.jpg?size=2'], ['image', 'assets/photo.jpg#preview'],
    ['image', 'assets/projects/demo/nested/icon.svg'],
    ['image', 'assets/projects/Demo/icon.svg'],
    ['image', 'assets/projects/demo/icon-name_2.svg?x=1'],
    ['image', 'assets//photo.jpg'], ['image', 'assets/photo.jpg/'],
    ['other', 'assets/photo.jpg'],
  ]) assert.equal(assetUrl(value, kind), null, `${kind}: ${value}`);
});
