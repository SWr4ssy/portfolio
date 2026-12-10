import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('content and deployment documentation describe released-game links and deferred embeds', async () => {
  const [content, deployment] = await Promise.all([
    read('../content/README.md'),
    read('../docs/deployment.md'),
  ]);
  assert.match(deployment, /deployment is not yet performed/i);
  assert.match(deployment, /https:\/\/swr4ssy\.itch\.io\/how-it-hends/);
  assert.match(deployment, /https:\/\/luca-oropallo\.itch\.io\/star-race/);
  assert.match(deployment, /https:\/\/lucabrunetti\.itch\.io\/xenolith/);
  assert.match(deployment, /No inline game embeds are currently provided/i);
  assert.match(deployment, /individual project contributions are approved content/i);
});

test('Unity hosting guidance is explicitly future-only, with no current playable claim', async () => {
  const [unity, html] = await Promise.all([
    read('../docs/unity-webgl.md'),
    read('../project.html'),
  ]);
  assert.match(unity, /future hosting guidance only/i);
  assert.match(unity, /future hosting guidance only/i);
  assert.match(unity, /No inline embed is currently provided/i);
  assert.doesNotMatch(unity, /The portfolio's URL validation permits only safe HTTPS URLs/);
  assert.match(html, /JavaScript is required to load/);
  assert.match(html, /requires JavaScript/);
});
