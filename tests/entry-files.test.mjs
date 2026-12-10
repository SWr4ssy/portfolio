import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const entries = [
  ['index.html', 'Alessandro Ferrari · Swr4ssy'],
  ['work.html', 'Work'],
  ['about.html', 'About'],
  ['project.html', 'Project'],
];

test('entry documents provide the required structure and local resources', async () => {
  for (const [file, heading] of entries) {
    const html = await readFile(path.join(root, file), 'utf8');
    assert.match(html, /<html lang="en" dir="ltr">/);
    assert.match(html, /<meta charset="utf-8">/);
    assert.match(html, /<meta name="viewport"/);
    assert.match(html, new RegExp(`<title>[^<]*${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^<]*</title>`));
    assert.match(html, /<link rel="stylesheet" href="styles\/tokens\.css">/);
    assert.match(html, /<link rel="stylesheet" href="styles\/portfolio\.css\?v=hero-media-1">/);
    assert.match(html, /<script type="module" src="src\/main\.mjs\?v=hero-media-1"><\/script>/);
    assert.match(html, /<div id="app">/);
    assert.match(html, /<a class="skip-link" href="#main-content">/);
    assert.match(html, /<header class="site-header">[\s\S]*?<nav class="site-nav"/);
    for (const [label, href] of [['Home', 'index.html'], ['Work', 'work.html'], ['About', 'about.html']]) {
      assert.match(html, new RegExp(`<a href="${href}">${label}<\\/a>`));
      await access(path.join(root, href));
    }
    assert.match(html, /Alessandro Ferrari · Swr4ssy/);
    assert.match(html, /<main id="main-content" class="site-main" tabindex="-1">/);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    assert.match(html, new RegExp(`<h1>${heading}</h1>`));
    assert.match(html, /<p role="status">Loading portfolio content…<\/p>/);
    assert.match(html, /<footer class="site-footer">Contact information<\/footer>/);
    assert.match(html, /<noscript>[\s\S]*?<style>#app \{ display: none; \}<\/style>[\s\S]*?<p>JavaScript is required to load the profile and released game projects\. Enable JavaScript and reload this page\.<\/p>[\s\S]*?<nav aria-label="Portfolio pages \(JavaScript required\)">[\s\S]*?<a href="index\.html">Home introduction — requires JavaScript<\/a>[\s\S]*?<a href="work\.html">Released game projects — requires JavaScript<\/a>[\s\S]*?<a href="about\.html">Profile — requires JavaScript<\/a>[\s\S]*?<\/noscript>/);
    const noscript = html.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? '';
    assert.doesNotMatch(noscript, /You can still visit|without JavaScript|available without JavaScript/i);
  }
});
