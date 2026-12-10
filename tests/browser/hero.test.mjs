import { createHeroMedia, mountHeroMedia, suspendHeroMedia } from '../../src/hero-media.mjs';
import { DEFAULT_UI } from '../../src/content.mjs';

const results = document.querySelector('#results');
const base = new URL('../../', import.meta.url).href;
const eq = (a, b, message) => { if (a !== b) throw new Error(`${message}: ${a} != ${b}`); };
const preference = { matches: true, listeners: new Set(), addEventListener(_, fn) { this.listeners.add(fn); }, removeEventListener(_, fn) { this.listeners.delete(fn); }, set(value) { this.matches = value; this.listeners.forEach(fn => fn()); } };
const original = { matchMedia: window.matchMedia, play: HTMLMediaElement.prototype.play, pause: HTMLMediaElement.prototype.pause, load: HTMLMediaElement.prototype.load };
let plays = 0;
let pending = [];
window.matchMedia = () => preference;
HTMLMediaElement.prototype.play = function () { plays++; Object.defineProperty(this, 'paused', { configurable: true, value: false }); this.dispatchEvent(new Event('playing')); return new Promise((resolve, reject) => pending.push({ video: this, resolve, reject })); };
HTMLMediaElement.prototype.pause = function () { if (!this.paused) { Object.defineProperty(this, 'paused', { configurable: true, value: true }); this.dispatchEvent(new Event('pause')); } };
HTMLMediaElement.prototype.load = function () {};
const settle = async (index, method = 'resolve') => { pending[index][method](); await Promise.resolve(); await Promise.resolve(); };

try {
  const made = createHeroMedia(document, { ...DEFAULT_UI }, base), { element } = made;
  const video = element.querySelector('video');
  document.body.append(element);
  made.mount(); eq(plays, 0, 'reduced motion starts static');
  preference.set(false); eq(plays, 1, 'preference change attempts playback');
  preference.set(true); element.querySelector('button').click(); eq(plays, 2, 'manual playback overrides reduced motion');
  await settle(0); eq(video.paused, false, 'stale automatic fulfillment does not pause newer manual playback');
  await settle(1); eq(video.paused, false, 'manual fulfillment stays playing in reduced motion');
  element.querySelector('button').click(); preference.set(false); eq(plays, 2, 'explicit manual pause persists on preference change');

  preference.set(true); // preference is reduced again
  element.querySelector('button').click(); eq(plays, 3, 'manual playback starts after explicit pause');
  const src = video.getAttribute('src');
  suspendHeroMedia(element); eq(video.paused, true, 'suspension pauses'); eq(video.getAttribute('src'), src, 'suspension retains source');
  eq(preference.listeners.size, 0, 'suspension detaches preference listener');
  mountHeroMedia(element); eq(plays, 3, 'resume does not autoplay in reduced motion');
  element.querySelector('button').click(); eq(plays, 4, 'resumed control is live');
  await settle(2); eq(video.paused, false, 'stale pre-suspension fulfillment does not pause resumed manual playback');
  await settle(3); eq(video.paused, false, 'resumed manual fulfillment stays playing');
  suspendHeroMedia(element); mountHeroMedia(element); eq(plays, 4, 'repeated suspend/resume stays static under reduced motion');
  element.querySelector('button').click(); eq(plays, 5, 'control remains live after repeated lifecycle cycle');
  made.dispose(); eq(video.hasAttribute('src'), false, 'dispose releases source');
  await settle(4); eq(video.paused, true, 'dispose invalidates pending playback');
  const reverse = createHeroMedia(document, { ...DEFAULT_UI }, base); document.body.append(reverse.element);
  preference.set(false); reverse.mount(); eq(plays, 6, 'new mount starts automatic playback');
  preference.set(true); reverse.element.querySelector('button').click(); eq(plays, 7, 'manual override starts a second pending attempt');
  await settle(6); eq(reverse.element.querySelector('video').paused, false, 'manual attempt can fulfill before stale automatic attempt');
  await settle(5); eq(reverse.element.querySelector('video').paused, false, 'later stale automatic fulfillment does not pause manual playback');
  reverse.dispose();
  results.textContent = 'PASS hero deferred playback, suspension/resume, and disposal';
} catch (error) { results.textContent = `FAIL ${error.message}`; throw error; }
finally { window.matchMedia = original.matchMedia; HTMLMediaElement.prototype.play = original.play; HTMLMediaElement.prototype.pause = original.pause; HTMLMediaElement.prototype.load = original.load; }
