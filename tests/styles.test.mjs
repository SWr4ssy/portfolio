import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const css = await readFile(new URL('../styles/portfolio.css', import.meta.url), 'utf8');

test('portfolio stylesheet covers responsive layout and accessibility hooks', () => {
  for (const pattern of [
    /box-sizing:\s*border-box/,
    /font-family:\s*var\(--font-body\)/,
    /font-size:\s*clamp\(2\.5rem,\s*6vw,\s*6rem\)/,
    /\.site-nav\s*\{[^}]*flex-wrap:\s*wrap/s,
    /\.site-nav a\s*\{[^}]*min-block-size:\s*2\.75rem/s,
    /\.hero-copy\s*>\s*a,\s*\.dark-band\s*>\s*a\s*\{[^}]*min-block-size:\s*2\.75rem/s,
    /\.concept-disclosure\s*\{[^}]*font-size:\s*1rem;[^}]*font-weight:\s*700/s,
    /\.project-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s,
    /\.home-hero\s*\{[^}]*position:\s*relative;[^}]*overflow:\s*hidden/s,
    /\.hero-media::after\s*\{[^}]*background:\s*rgb\(23\s+42\s+58\s*\/\s*88%\)/s,
    /\.hero-media__toggle\s*\{[^}]*min-inline-size:\s*2\.75rem;[^}]*min-block-size:\s*2\.75rem/s,
    /\.dark-band\s*\{[^}]*background:\s*var\(--color-dark\)/s,
    /\.about-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s,
    /\.project-card\.lead\s*\{[^}]*padding-block/s,
    /@media\s*\(min-width:\s*48rem\)[\s\S]*?\.project-card\.lead\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s,
    /grid-template-columns:\s*minmax\(0,\s*1\.15fr\)\s+minmax\(18rem,\s*0\.85fr\)/,
    /@media\s*\(min-width:\s*48rem\)/,
    /@media\s*\(min-width:\s*64rem\)/,
    /\.media-viewport img,\s*\.media-viewport video\s*\{[^}]*object-fit:\s*contain/s,
    /\.media-viewport img\[hidden\],\s*\.media-viewport video\[hidden\]\s*\{[^}]*display:\s*none/s,
    /\.media-status\s*\{[^}]*position:\s*absolute;[^}]*pointer-events:\s*none/s,
    /:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--color-focus\);[^}]*outline-offset:\s*3px/s,
    /@media\s*\(forced-colors:\s*active\)/,
  ]) assert.match(css, pattern);
});

test('stylesheet avoids remote assets, decoration effects and non-logical layout ordering', () => {
  assert.doesNotMatch(css, /@import|url\s*\(|https?:\/\/|linear-gradient|radial-gradient|box-shadow|transition\s*:|animation\s*:|(?:^|[;\s])order\s*:/im);
  assert.doesNotMatch(css, /\b(left|right)\s*:/i);
});
