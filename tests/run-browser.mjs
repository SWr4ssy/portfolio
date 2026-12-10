import { mkdtemp, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const harnesses = ['media', 'pages', 'styles', 'bootstrap', 'integration', 'hero'];
const timeoutMs = 30_000;

export function assertHarnessResult(html) {
  if (typeof html !== 'string') throw new Error('Browser returned no HTML');
  const pres = [...html.matchAll(/<pre\b([^>]*)>([\s\S]*?)<\/pre\s*>/gi)];
  const pre = pres.find(match => /(?:^|\s)id\s*=\s*(?:"results"|'results'|results(?:\s|$))/i.test(match[1]));
  if (!pre) {
    throw new Error('Missing visible #results element');
  }
  if (/(?:^|\s)(?:hidden)(?:\s|=|$)/i.test(pre[1]) || /\bstyle\s*=\s*(['"])[^'"]*display\s*:\s*none/i.test(pre[1])) {
    throw new Error('#results element is not visible');
  }
  const text = pre[2]
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, value) => {
      if (value[0] === '#') return String.fromCodePoint(value[1].toLowerCase() === 'x' ? Number.parseInt(value.slice(2), 16) : Number(value.slice(1)));
      return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' })[value.toLowerCase()];
    });
  if (!/^\s*PASS\b/.test(text)) throw new Error(`#results does not start with PASS: ${text.trim() || '(empty)'}`);
  if (/\b(?:FAIL|Running)\b/i.test(text)) throw new Error(`#results contains failure or unfinished output: ${text.trim()}`);
  return text;
}

export function runBrowser(binary, url, timeout = timeoutMs, profile = join(tmpdir(), 'browser-run-test'), args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(binary, args ?? [
      '--headless', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=12000',
      '--dump-dom', `--user-data-dir=${profile}`, url,
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish(new Error(`Browser timed out after ${timeout}ms`));
    }, timeout);
    function finish(error, result) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      error ? reject(error) : resolvePromise(result);
    }
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.once('error', error => finish(new Error(`Unable to start browser: ${error.message}`)));
    child.once('close', code => {
      if (code !== 0) return finish(new Error(`Browser exited with code ${code}${stderr ? `: ${stderr.trim()}` : ''}`));
      finish(null, stdout);
    });
  });
}

async function main() {
  const base = process.argv[2];
  if (!base) throw new Error('Usage: node tests/run-browser.mjs <base-url>');
  let root;
  try { root = new URL(base); } catch { throw new Error(`Invalid base URL: ${base}`); }
  if (!['http:', 'https:'].includes(root.protocol)) throw new Error('Base URL must use HTTP or HTTPS');
  const browser = process.env.CHROME_BIN || '/usr/bin/google-chrome';
  const profile = await mkdtemp(join('/tmp/opencode', 'browser-run-'));
  try {
    for (const name of harnesses) {
      const url = new URL(`tests/browser/${name}.html`, root);
      try {
        const html = await runBrowser(browser, url.href, timeoutMs, join(profile, name));
        assertHarnessResult(html);
        process.stdout.write(`PASS ${name}\n`);
      } catch (error) {
        throw new Error(`${name}: ${error.message}`);
      }
    }
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
}
