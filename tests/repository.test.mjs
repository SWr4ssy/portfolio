import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assetUrl, contactUrl, httpsUrl, pageUrl } from '../src/urls.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (name) => readFile(path.join(root, name), 'utf8');
const rootUrl = pathToFileURL(root + path.sep);

test('static repository contract and references', async () => {
  const htmlFiles = (await readdir(root)).filter(file => file.endsWith('.html')).sort();
  assert.deepEqual(htmlFiles, ['about.html', 'index.html', 'project.html', 'work.html']);
  for (const file of [...htmlFiles, 'src/main.mjs', 'styles/tokens.css', 'styles/portfolio.css', 'content/profile.json', 'content/projects.json', 'content/ui.en.json']) {
    await access(path.join(root, file));
  }
  await assert.rejects(access(path.join(root, 'package.json')));
  await assert.rejects(access(path.join(root, 'node_modules')));
  for (const file of htmlFiles) {
    const html = await read(file);
    for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      assert.doesNotMatch(ref, /^(?:https?:)?\/\//i, `external reference in ${file}: ${ref}`);
      if (!ref.startsWith('#')) {
        const resource = new URL(ref, new URL(file, rootUrl));
        assert.equal(resource.protocol, 'file:', `non-local reference in ${file}: ${ref}`);
        const resourcePath = fileURLToPath(resource);
        const relativePath = path.relative(root, resourcePath);
        assert.ok(relativePath && !relativePath.startsWith(`..${path.sep}`) && relativePath !== '..' && !path.isAbsolute(relativePath), `reference escapes repository in ${file}: ${ref}`);
        await access(resourcePath);
      }
    }
    assert.doesNotMatch(html, /<script\b[^>]*\bsrc=["']https?:/i);
    assert.doesNotMatch(html, /<iframe\b/i);
  }
  const production = await readdir(path.join(root, 'src'));
  for (const file of production.filter(name => name.endsWith('.mjs'))) {
    const source = await read(`src/${file}`);
    assert.doesNotMatch(source, /\binnerHTML\b/, `innerHTML in src/${file}`);
    for (const match of source.matchAll(/\bfrom\s+['"]([^'"]+)['"]|\bimport\s*\(['"]([^'"]+)['"]\)/g))
      assert.ok((match[1] || match[2]).startsWith('.'), `non-local module dependency in src/${file}`);
    assert.doesNotMatch(source, /\bfetch\s*\(\s*[`'"]https?:\/\//i, `external runtime request in src/${file}`);
  }
  const css = `${await read('styles/tokens.css')}\n${await read('styles/portfolio.css')}`;
  assert.doesNotMatch(css, /@import\s+url|fonts\.googleapis|fonts\.gstatic/i);
  assert.doesNotMatch(css, /url\(["']?https?:\/\//i);
  const profile = JSON.parse(await read('content/profile.json'));
  const projects = JSON.parse(await read('content/projects.json'));
  assert.equal(profile.name, 'Alessandro Ferrari');
  assert.equal(profile.nickname, 'Swr4ssy');
  assert.equal(profile.template, false);
  assert.match(profile.intro, /AIV/);
  assert.match(profile.about.join(' '), /learning C#/);
  assert.deepEqual(profile.skills, ['Game design', 'Level design', 'C# (learning)']);
  assert.deepEqual(profile.links.map(({url}) => url), ['mailto:alessandro.ferrari.gdu@gmail.com', 'tel:+393286796227']);
  assert.equal(projects.length, 3);
  const approvedUrls = {
    'how-it-ends': 'https://swr4ssy.itch.io/how-it-hends',
    'star-race': 'https://luca-oropallo.itch.io/star-race',
    xenolith: 'https://lucabrunetti.itch.io/xenolith',
  };
  for (const project of projects) {
    assert.equal(project.template, false);
    assert.equal(project.classification, 'released-game');
    assert.equal(project.gameUrl, approvedUrls[project.slug]);
    assert.ok(project.contributions.length && !/pending/i.test(project.contributions.join()));
    assert.ok(project.media.length > 0, `${project.slug} has an approved screenshot`);
    assert.equal(project.media.filter(media => media.kind === 'image').length, 1);
    for (const media of project.media) {
      assert.equal(assetUrl(media.src, media.kind), media.src);
      if (media.kind === 'image') {
        assert.ok(media.alt.trim());
        assert.ok(media.caption.trim());
      } else {
        assert.equal(project.slug, 'how-it-ends');
        assert.equal(media.audio, 'none');
        assert.equal(media.width, 640);
        assert.equal(media.height, 360);
        assert.equal(Object.hasOwn(media, 'captions'), false);
        assert.equal(Object.hasOwn(media, 'transcript'), false);
      }
      await access(path.join(root, media.src));
    }
  }
  assert.deepEqual(projects.map(project => project.slug).sort(), ['how-it-ends', 'star-race', 'xenolith']);
  assert.equal(httpsUrl('https://example.com/path'), 'https://example.com/path');
  for (const unsafe of [null, 'http://example.com', 'https://user:pass@example.com', 'https://example.com:444', 'https://example.com\\@evil.test', 'https://example.com\n']) {
    assert.equal(httpsUrl(unsafe), null, `unsafe HTTPS URL: ${unsafe}`);
  }
  assert.equal(contactUrl('mailto:alex+work@example-domain.com'), 'mailto:alex+work@example-domain.com');
  for (const unsafe of ['mailto:a@example', 'tel:123', 'https://example.com:444']) assert.equal(contactUrl(unsafe), null);
  assert.equal(pageUrl('project', 'moss-circuit', 'https://example.com/'), 'https://example.com/project.html?slug=moss-circuit');
  for (const slug of ['../secret', 'Upper', 'a--b']) assert.throws(() => pageUrl('project', slug, 'https://example.com/'));
  for (const unsafe of ['https://example.com/image.png', '/assets/image.png', 'assets/../image.png', 'assets/image.png?x=1']) {
    assert.equal(assetUrl(unsafe, 'image'), null, `unsafe asset path: ${unsafe}`);
  }
});
