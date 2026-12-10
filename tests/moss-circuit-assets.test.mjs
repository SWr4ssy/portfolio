import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = ['cover.svg', 'system.svg', 'motif.svg'];
const allowed = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'title', 'desc']);
const attributes = new Set(['xmlns', 'width', 'height', 'viewBox', 'role', 'aria-labelledby', 'id', 'x', 'y', 'cx', 'cy', 'rx', 'ry', 'r', 'd', 'points', 'transform', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']);

test('Moss Circuit artwork uses the required dimensions and passive SVG geometry', async () => {
  for (const asset of assets) {
    const source = await readFile(path.join(root, 'assets/projects/moss-circuit', asset), 'utf8');
    const opening = source.match(/<svg\b([^>]*)>/)?.[1];
    assert.ok(opening, `${asset} has an SVG root`);
    assert.match(opening, /\bwidth="1200"/);
    assert.match(opening, /\bheight="800"/);
    assert.match(opening, /\bviewBox="0 0 1200 800"/);
    assert.match(source, /<title\b/);
    assert.match(source, /<desc\b/);
    for (const [, tag, attrs] of source.matchAll(/<\/?([\w:-]+)\b([^>]*)>/g)) {
      assert.ok(allowed.has(tag), `${asset} contains disallowed SVG element <${tag}>`);
      for (const [, attribute] of attrs.matchAll(/([\w:-]+)\s*=/g))
        assert.ok(attributes.has(attribute), `${asset} contains disallowed attribute ${attribute}`);
    }
    assert.doesNotMatch(source, /url\s*\(/i);
  }
});
