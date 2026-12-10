import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT_UI, validateProfile, validateProjects, validateUi } from '../src/content.mjs';

const validProfile = { template: false, name: 'Alex', nickname: 'Al', role: 'Designer', intro: 'Hello.', about: ['About me.'], skills: ['JS'], links: [{ label: 'Email', url: 'mailto:alex@example.com' }] };
const validProject = { slug: 'my-project', template: false, title: 'Project', classification: 'fictional-concept', summary: 'A concept.', overview: ['Premise.'], interaction: ['Explore the world.'], rationale: ['Encourages discovery.'] };
const rejects = (fn) => assert.throws(fn, Error);

test('DEFAULT_UI matches UI file exactly and is frozen; valid UI normalizes to a new object', async () => {
  assert.deepEqual(DEFAULT_UI, JSON.parse(await readFile(new URL('../content/ui.en.json', import.meta.url), 'utf8')));
  assert.equal(Object.isFrozen(DEFAULT_UI), true);
  const input = { ...DEFAULT_UI };
  const output = validateUi(input);
  assert.deepEqual(output, input);
  assert.notEqual(output, input);
  assert.throws(() => { DEFAULT_UI.siteTitle = 'changed'; }, TypeError);
  rejects(() => validateUi({ ...input, extra: 'x' }));
  const missing = { ...input }; delete missing.skip;
  rejects(() => validateUi(missing));
  rejects(() => validateUi({ ...input, skip: ' ' }));
  assert.deepEqual(validateUi({ ...input, locale: 'fr-ca', dir: 'rtl' }), { ...input, locale: 'fr-CA', dir: 'rtl' });
  assert.deepEqual(validateUi(input), input);
  for (const metadata of [{ locale: 'not a tag' }, { locale: 4 }, { dir: 'auto' }, { dir: null }, { language: 'fr-CA' }]) rejects(() => validateUi({ ...input, ...metadata }));
});

test('profile validation enforces shape, values and contact URL policy without mutating input', () => {
  const input = structuredClone(validProfile);
  const output = validateProfile(input);
  assert.deepEqual(output, input);
  assert.notEqual(output, input);
  assert.notEqual(output.about, input.about);
  for (const bad of [
     { ...validProfile, extra: true }, { ...validProfile, name: '' }, { ...validProfile, nickname: ' ' }, { ...validProfile, role: '' }, { ...validProfile, intro: ' ' },
    { ...validProfile, about: [] }, { ...validProfile, skills: ['JS', 'JS'] },
    { ...validProfile, links: [{ label: 'Site', url: 'http://example.com' }] },
    { ...validProfile, links: [{ label: 'Email', url: 'mailto:a@example' }] },
  ]) rejects(() => validateProfile(bad));
  assert.deepEqual(validateProfile({ ...validProfile, name: null, skills: [], links: [] }).skills, []);
});

test('projects default optional fields, validate media and enforce duplicate slugs', () => {
  const input = [validProject];
  const result = validateProjects(input);
  assert.deepEqual(result, [{ ...validProject, contributions: [], media: [], gameUrl: null }]);
  assert.notEqual(result, input);
  const full = validateProjects([{ ...validProject, gameUrl: null, media: [
    { kind: 'image', src: 'assets/photo.jpg', alt: '', width: 640, height: 480, caption: 'Photo' },
    { kind: 'video', src: 'assets/movie.mp4', title: 'Demo', width: 640, height: 480, audio: 'meaningful', transcript: 'Words.' , captions: 'assets/captions/en.vtt', captionsLanguage: 'en-us' },
  ] }]);
  assert.equal(full[0].gameUrl, null);
  assert.equal(full[0].media[1].captionsLanguage, 'en-US');
  assert.deepEqual(validateProjects([{ ...validProject, media: [{ kind: 'video', src: 'assets/movie.mp4', title: 'Silent', width: 1, height: 1, audio: 'none' }] }])[0].media[0].audio, 'none');
  for (const bad of [
     [{ ...validProject, slug: 'Bad slug' }], [{ ...validProject, overview: [] }],
     [{ ...validProject, classification: 'released' }], [{ ...validProject, summary: ' ' }],
     [{ ...validProject, interaction: [] }], [{ ...validProject, interaction: ['  '] }],
     [{ ...validProject, rationale: [] }], [{ ...validProject, rationale: ['  '] }],
     [validProject, validProject], [{ ...validProject, gameUrl: 'http://example.com' }], [{ ...validProject, gameUrl: 'https://example.com' }],
    [{ ...validProject, media: [{ kind: 'image', src: 'assets/movie.mp4', alt: '', width: 1, height: 1 }] }],
    [{ ...validProject, media: [{ kind: 'video', src: 'assets/movie.mp4', title: 'Demo', width: 1, height: 1, audio: 'meaningful' }] }],
    [{ ...validProject, media: [{ kind: 'video', src: 'assets/movie.mp4', title: 'Demo', width: 1, height: 1, audio: 'meaningful', transcript: 'Words.' }] }],
    [{ ...validProject, media: [{ kind: 'video', src: 'assets/movie.mp4', title: 'Demo', width: 1, height: 1, audio: 'meaningful', captions: 'assets/captions/en.vtt' }] }],
    [{ ...validProject, media: [{ kind: 'video', src: 'assets/movie.mp4', title: 'Demo', width: 1, height: 1, audio: 'none', captionsLanguage: 'en' }] }],
    [{ ...validProject, media: [{ kind: 'video', src: 'assets/movie.mp4', title: 'Demo', width: 1, height: 1, audio: 'none', captions: 'assets/captions/en.vtt', captionsLanguage: 'bad tag' }] }],
    [{ ...validProject, media: [{ kind: 'video', src: 'assets/movie.mp4', title: 'Demo', width: 1, height: 1, audio: 'none', captions: 'assets/captions/bad.mp4' }] }],
    [{ ...validProject, media: [{ kind: 'image', src: 'assets/photo.jpg', alt: '', width: 0, height: 1 }] }],
  ]) rejects(() => validateProjects(bad));
});

test('project contributions default empty, validate nonblank strings and do not mutate input', () => {
  const input = [{ ...validProject, contributions: ['Illustrative system design'] }];
  const output = validateProjects(input);
  assert.deepEqual(output[0].contributions, ['Illustrative system design']);
  assert.notEqual(output[0].contributions, input[0].contributions);
  assert.deepEqual(validateProjects([{ ...validProject, contributions: [] }])[0].contributions, []);
  assert.deepEqual(validateProjects([validProject])[0].contributions, []);
  rejects(() => validateProjects([{ ...validProject, contributions: ['  '] }]));
  rejects(() => validateProjects([{ ...validProject, contributions: [1] }]));
  assert.deepEqual(input[0].contributions, ['Illustrative system design']);
});

test('released games permit optional design arrays and require an approved page URL', () => {
  const released = { ...validProject, classification: 'released-game', gameUrl: 'https://luca-oropallo.itch.io/star-race' };
  delete released.interaction;
  delete released.rationale;
  assert.deepEqual(validateProjects([released])[0], { ...released, interaction: [], rationale: [], contributions: [], media: [] });
  rejects(() => validateProjects([{ ...released, gameUrl: null }]));
  rejects(() => validateProjects([{ ...released, gameUrl: 'https://example.com' }]));
  rejects(() => validateProjects([{ ...validProject, classification: 'fictional-concept', gameUrl: 'https://luca-oropallo.itch.io/star-race' }]));
  rejects(() => validateProjects([{ ...validProject, interaction: undefined }]));
});
