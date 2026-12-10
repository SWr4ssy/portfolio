import { createMedia } from '../../src/media.mjs';

const results = document.querySelector('#results');
const ui = { mediaLoading: 'Loading media', mediaError: 'Media failed', captions: 'Captions', transcript: 'Transcript' };
const baseUrl = new URL('../../', location.href).href;
const prefixedBaseUrl = new URL('/Portfolio_Ale/', location.origin).href;
const tests = [];
function test(name, fn) { tests.push([name, fn]); }
function equal(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

test('image dimensions, alt, caption literal, and load/error states', () => {
  const figure = createMedia(document, { kind: 'image', src: 'assets/photo.jpg', alt: 'Alt text', width: 640, height: 480, caption: '<b>literal</b>' }, ui, baseUrl);
  equal(figure.className, 'media-frame', 'figure class');
  const viewport = figure.querySelector('.media-viewport');
  equal(viewport.style.aspectRatio, '640 / 480', 'aspect ratio');
  equal(viewport.children.length, 2, 'viewport contains media and status only');
  const image = figure.querySelector('img');
  equal(image.alt, 'Alt text', 'alt');
  equal(image.src, new URL('assets/photo.jpg', baseUrl).href, 'image URL resolves against supplied base URL');
  equal(figure.querySelector('figcaption').textContent, '<b>literal</b>', 'caption is literal text');
  equal(figure.querySelector('.media-status').textContent, ui.mediaLoading, 'initial loading status');
  image.dispatchEvent(new Event('load'));
  equal(figure.querySelector('.media-status'), null, 'loading status removed on load');

  const failed = createMedia(document, { kind: 'image', src: 'assets/fail.jpg', alt: '<b>A meaningful fallback</b>', width: 1, height: 1 }, ui, baseUrl);
  document.body.append(failed);
  const failedImage = failed.querySelector('img');
  failedImage.dispatchEvent(new Event('error'));
  equal(failedImage.hidden, true, 'failed image hidden');
  equal(failed.querySelector('.media-status').textContent, `${ui.mediaError} <b>A meaningful fallback</b>`, 'error status includes meaningful alternative text as literal text');
  equal(failed.querySelector('.media-status').querySelector('b'), null, 'alternative text is rendered as text, not markup');
  failedImage.dispatchEvent(new Event('load'));
  equal(failed.querySelector('.media-status').textContent, `${ui.mediaError} <b>A meaningful fallback</b>`, 'late load does not remove error status');
  equal(getComputedStyle(failedImage).display, 'none', 'hidden failed image is not displayed');
  const lateError = createMedia(document, { kind: 'image', src: 'assets/late-fail.jpg', alt: '', width: 1, height: 1 }, ui, baseUrl);
  lateError.querySelector('img').dispatchEvent(new Event('load'));
  lateError.querySelector('img').dispatchEvent(new Event('error'));
  equal(lateError.querySelector('.media-status').textContent, ui.mediaError, 'error after load restores status');
  failed.remove();
});

test('video controls, accessible title, transcript, captions, and events', () => {
  const figure = createMedia(document, { kind: 'video', src: 'assets/demo.mp4', title: 'Demo', width: 16, height: 9, audio: 'meaningful', transcript: 'Spoken words', captions: 'assets/demo.vtt', captionsLanguage: 'fr-CA' }, ui, baseUrl);
  const video = figure.querySelector('video');
  equal(figure.querySelector('.media-viewport').style.aspectRatio, '16 / 9', 'aspect ratio');
  equal(video.getAttribute('aria-label'), 'Demo', 'video title');
  equal(video.controls, true, 'controls enabled');
  equal(video.hasAttribute('playsinline'), true, 'inline playback enabled');
  equal(video.muted, false, 'video audio is not suppressed');
  equal(video.loop, false, 'loop disabled');
  equal(video.hasAttribute('autoplay'), false, 'autoplay disabled');
  equal(video.preload, 'metadata', 'metadata preload avoids eager full download');
  equal(video.src, new URL('assets/demo.mp4', baseUrl).href, 'video URL resolves against supplied base URL');
  equal(figure.querySelector('track').kind, 'captions', 'track kind');
  equal(figure.querySelector('track').src, new URL('assets/demo.vtt', baseUrl).href, 'caption URL resolves against supplied base URL');
  equal(figure.querySelector('track').srclang, 'fr-CA', 'track language independent of UI locale');
  equal(figure.querySelector('track').label, ui.captions, 'track label');
  equal(figure.querySelector('[aria-label="Transcript"]').textContent, 'Spoken words', 'transcript');
  equal(figure.querySelector('.media-status').textContent, '', 'initial video status is empty before requesting media');
  video.dispatchEvent(new Event('loadstart'));
  equal(figure.querySelector('.media-status').textContent, ui.mediaLoading, 'loading status shown when request starts');
  video.dispatchEvent(new Event('waiting'));
  equal(figure.querySelector('.media-status').textContent, ui.mediaLoading, 'loading status shown while waiting');
  video.dispatchEvent(new Event('loadeddata'));
  equal(figure.querySelector('.media-status'), null, 'loading status removed on data');
  video.dispatchEvent(new Event('waiting'));
  equal(figure.querySelector('.media-status').textContent, ui.mediaLoading, 'waiting restores loading status');
  assert(figure.querySelector('.media-viewport').contains(figure.querySelector('.media-status')), 'waiting status is attached to the viewport');
  video.dispatchEvent(new Event('canplay'));
  equal(figure.querySelector('.media-status'), null, 'canplay clears loading status');

  const idle = createMedia(document, { kind: 'video', src: 'assets/idle.mp4', title: 'Idle', width: 16, height: 9, audio: 'none' }, ui, baseUrl);
  const idleVideo = idle.querySelector('video');
  idleVideo.dispatchEvent(new Event('loadstart'));
  equal(idle.querySelector('.media-status').textContent, ui.mediaLoading, 'loadstart shows loading');
  idleVideo.dispatchEvent(new Event('suspend'));
  equal(idle.querySelector('.media-status'), null, 'paused suspend clears idle loading status');

  const persistent = createMedia(document, { kind: 'video', src: 'assets/error.mp4', title: 'Error', width: 16, height: 9, audio: 'none' }, ui, baseUrl);
  const persistentVideo = persistent.querySelector('video');
  persistentVideo.dispatchEvent(new Event('waiting'));
  persistentVideo.dispatchEvent(new Event('error'));
  for (const event of ['loadstart', 'waiting', 'loadeddata', 'canplay', 'playing', 'suspend']) persistentVideo.dispatchEvent(new Event(event));
  equal(persistent.querySelector('.media-status').textContent, ui.mediaError, 'video error status persists after subsequent events');
  assert(persistent.querySelector('.media-viewport').contains(persistent.querySelector('.media-status')), 'error status remains attached');
  equal(persistentVideo.hidden, true, 'video remains hidden after subsequent events');

  const failed = createMedia(document, { kind: 'video', src: 'assets/fail.mp4', title: 'Failed', width: 1, height: 1, audio: 'none' }, ui, baseUrl);
  document.body.append(failed);
  const failedVideo = failed.querySelector('video');
  failedVideo.dispatchEvent(new Event('error'));
  equal(failedVideo.hidden, true, 'failed video hidden');
  equal(failed.querySelector('.media-status').textContent, ui.mediaError, 'error status');
  failedVideo.dispatchEvent(new Event('loadeddata'));
  equal(failed.querySelector('.media-status').textContent, ui.mediaError, 'late video data does not remove error status');
  equal(getComputedStyle(failedVideo).display, 'none', 'hidden failed video is not displayed');
  const lateError = createMedia(document, { kind: 'video', src: 'assets/late-fail.mp4', title: 'Late failure', width: 16, height: 9, audio: 'none' }, ui, baseUrl);
  lateError.querySelector('video').dispatchEvent(new Event('loadeddata'));
  lateError.querySelector('video').dispatchEvent(new Event('error'));
  equal(lateError.querySelector('.media-status').textContent, ui.mediaError, 'video error after loaded data restores status');
  failed.remove();
});

test('caption and transcript stay outside the constrained media viewport', () => {
  const figure = createMedia(document, { kind: 'video', src: 'assets/long.mp4', title: 'Long content', width: 16, height: 9, audio: 'meaningful', transcript: 'Very long transcript '.repeat(80), captions: 'assets/long.vtt', caption: 'A long caption '.repeat(30) }, ui, baseUrl);
  document.body.append(figure);
  const viewport = figure.querySelector('.media-viewport');
  const transcript = figure.querySelector('[aria-label="Transcript"]');
  const caption = figure.querySelector('figcaption');
  assert(viewport.contains(figure.querySelector('video')) && viewport.contains(figure.querySelector('.media-status')), 'viewport contains video and status');
  assert(!viewport.contains(transcript) && !viewport.contains(caption), 'transcript and caption are outside viewport');
  assert(figure.getBoundingClientRect().height > viewport.getBoundingClientRect().height, 'long content contributes to figure height');
  document.body.dir = 'rtl';
  for (const width of [320, 1280]) {
    document.documentElement.style.inlineSize = `${width}px`;
    assert(figure.getBoundingClientRect().width <= width, `figure fits ${width}px viewport`);
    assert(figure.getBoundingClientRect().height >= viewport.getBoundingClientRect().height, `content fits normal flow at ${width}px`);
  }
  document.body.dir = '';
  document.documentElement.style.inlineSize = '';
  figure.remove();
});

test('real missing image and video requests show visible errors', async () => {
  for (const item of [
    { kind: 'image', src: 'assets/intentionally-missing.jpg', alt: '', width: 4, height: 3 },
    { kind: 'video', src: 'assets/intentionally-missing.mp4', title: 'Missing video', width: 16, height: 9, audio: 'none' },
  ]) {
    const figure = createMedia(document, item, ui, baseUrl);
    document.body.append(figure);
    const media = figure.querySelector(item.kind === 'image' ? 'img' : 'video');
    if (item.kind === 'video') {
      equal(figure.querySelector('.media-status').textContent, '', 'video has no misleading status before load');
      media.load();
    }
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`${item.kind} missing request timed out`)), 5000);
      media.addEventListener('error', () => { clearTimeout(timer); resolve(); }, { once: true });
      media.addEventListener(item.kind === 'image' ? 'load' : 'loadeddata', () => { clearTimeout(timer); reject(new Error(`unexpected ${item.kind} load`)); }, { once: true });
    });
    equal(figure.querySelector('.media-status').textContent, ui.mediaError, `${item.kind} request error shown`);
    equal(getComputedStyle(media).display, 'none', `${item.kind} error media hidden by CSS`);
    assert(figure.getBoundingClientRect().height > 0, `${item.kind} error retains visible viewport`);
    figure.remove();
  }
});

test('asset URLs resolve against root and prefixed base URLs', () => {
  for (const base of [baseUrl, prefixedBaseUrl]) {
    const figure = createMedia(document, { kind: 'video', src: 'assets/demo.mp4', title: 'Demo', width: 16, height: 9, audio: 'none', captions: 'assets/demo.vtt' }, ui, base);
    equal(figure.querySelector('video').src, new URL('assets/demo.mp4', base).href, `video URL with base ${base}`);
    equal(figure.querySelector('track').src, new URL('assets/demo.vtt', base).href, `caption URL with base ${base}`);
  }
});

try {
  for (const [name, fn] of tests) {
    await fn();
    results.textContent += `\nPASS ${name}`;
  }
  results.textContent = results.textContent.replace('Running…', 'PASS');
} catch (error) {
  results.textContent = results.textContent.replace('Running…', 'FAIL') + `\nFAIL ${error.message}`;
  throw error;
}
