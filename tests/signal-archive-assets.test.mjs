import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const assets = ['cover.svg', 'system.svg', 'motif.svg'];
const directory = new URL('../assets/projects/signal-archive/', import.meta.url);

for (const asset of assets) {
  test(`${asset} is a dimensioned, passive SVG`, async () => {
    const svg = await readFile(new URL(asset, directory), 'utf8');

    assert.match(svg, /^<svg\b[^>]*\bwidth="1200"[^>]*\bheight="800"[^>]*\bviewBox="0 0 1200 800"/);
    assert.match(svg, /<title>[^<]+<\/title>/);
    assert.match(svg, /<desc>[^<]+<\/desc>/);
    assert.doesNotMatch(svg, /<(?:script|style|image|foreignObject|filter|linearGradient|radialGradient|text|use|a|iframe|audio|video)\b/i);
    assert.doesNotMatch(svg, /\b(?:href|xlink:href|on[a-z]+)\s*=|url\s*\(|<\?xml|<!DOCTYPE/i);
    assert.match(svg, /^<svg[\s\S]*<\/svg>\s*$/);
  });
}
