import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('design tokens expose exactly the specified root custom properties', async () => {
  const css = await readFile(new URL('../styles/tokens.css', import.meta.url), 'utf8');
  const root = css.match(/:root\s*\{([^}]*)\}/);

  assert.ok(root, 'tokens.css must define :root');
  assert.equal(css.replace(root[0], '').trim(), '', 'tokens.css must contain only :root');

  const declarations = [...root[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)];
  const actual = Object.fromEntries(declarations.map(([, name, value]) => [name, value.trim()]));
  assert.equal(declarations.length, Object.keys(actual).length, 'custom properties must be unique');
  assert.deepEqual(actual, {
    '--color-canvas': '#020407',
    '--color-ink': '#e7f0ff',
    '--color-muted': '#a9bcd7',
    '--color-navy': '#050d1c',
    '--color-art-surface': '#0b1c35',
    '--color-accent': '#2255a0',
    '--color-surface': '#091526',
    '--color-dark': '#08172e',
    '--color-on-dark': '#e7f0ff',
    '--color-rule': '#263c5a',
    '--color-link': '#8cbcff',
    '--color-focus': '#8cbcff',
    '--color-error': '#ff8c99',
    '--font-body': 'system-ui, sans-serif',
    '--font-display': 'ui-monospace, monospace',
    '--space-1': '0.5rem',
    '--space-2': '1rem',
    '--space-3': '1.5rem',
    '--space-4': '2rem',
    '--space-section': 'clamp(2.5rem, 6vw, 5rem)',
    '--radius-media': '1.375rem',
    '--content-max': '100%',
    '--text-max': '65ch',
  });
});
