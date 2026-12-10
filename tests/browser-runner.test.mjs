import assert from 'node:assert/strict';
import test from 'node:test';
import { assertHarnessResult } from './run-browser.mjs';

test('accepts a PASS result and decodes serialized HTML text', () => {
  assert.match(assertHarnessResult('<pre id="results">PASS&#10;PASS test &amp; done</pre>'), /^PASS\nPASS test & done$/);
});

test('rejects FAIL, missing results, and unfinished output', () => {
  assert.throws(() => assertHarnessResult('<pre id="results">PASS\nFAIL broken</pre>'), /contains failure/);
  assert.throws(() => assertHarnessResult('<main>PASS</main>'), /Missing visible #results/);
  assert.throws(() => assertHarnessResult('<pre id="results">Running…</pre>'), /does not start with PASS/);
});

test('rejects results that are not visible or start with failure', () => {
  assert.throws(() => assertHarnessResult('<pre id="results" hidden>PASS</pre>'), /not visible/);
  assert.throws(() => assertHarnessResult('<pre id="results">FAIL broken</pre>'), /does not start with PASS/);
});

test('reports browser timeouts as errors', async () => {
  const { runBrowser } = await import('./run-browser.mjs');
  await assert.rejects(runBrowser('/bin/sleep', '1', 10, undefined, ['1']), /timed out after 10ms/);
});
