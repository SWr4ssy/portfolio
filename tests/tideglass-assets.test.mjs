import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = ['cover.svg', 'system.svg', 'motif.svg'];
const allowedTags = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'title', 'desc']);

test('Tideglass illustrations use the shared canvas and passive SVG geometry only', async () => {
  assert.equal(assets.length, 3);
  for (const name of assets) {
    const source = await readFile(path.join(root, 'assets/projects/tideglass', name), 'utf8');
    const rootTag = source.match(/<svg\b([^>]*)>/i)?.[1];
    assert.ok(rootTag, `${name}: missing svg root`);
    assert.match(rootTag, /\bwidth="1200"/);
    assert.match(rootTag, /\bheight="800"/);
    assert.match(rootTag, /\bviewBox="0 0 1200 800"/);
    assert.match(source, /<title>[^<]+<\/title>/);
    assert.match(source, /<desc>[^<]+<\/desc>/);

    for (const [, tag] of source.matchAll(/<\/?([\w:-]+)\b[^>]*>/g))
      assert.ok(allowedTags.has(tag.toLowerCase()), `${name}: forbidden SVG tag <${tag}>`);
    assert.doesNotMatch(source, /\b(?:script|style|image|filter|linearGradient|radialGradient|foreignObject)\b/i, `${name}: forbidden syntax`);
    assert.doesNotMatch(source, /\b(?:href|xlink:href|on[a-z]+)\s*=/i, `${name}: external reference or event attribute`);
    assert.doesNotMatch(source, /url\s*\(|@import|(?<!xmlns=")https?:\/\//i, `${name}: external resource or CSS`);
    assert.doesNotMatch(source, /<(?!\/?(?:svg|g|path|rect|circle|ellipse|line|polyline|polygon|title|desc)\b)[^>]+>/i, `${name}: unsupported element`);
  }
});
