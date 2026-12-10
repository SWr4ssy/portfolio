import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT_UI, validateProfile, validateProjects } from '../src/content.mjs';

const readJson = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const urls = ['https://swr4ssy.itch.io/how-it-hends', 'https://luca-oropallo.itch.io/star-race', 'https://lucabrunetti.itch.io/xenolith'];

test('English profile contains the approved personal identity and contact details', async () => {
  const profile = await readJson('../content/profile.json');
  assert.deepEqual(validateProfile(profile), profile);
  assert.equal(profile.template, false);
  assert.equal(profile.name, 'Alessandro Ferrari');
  assert.equal(profile.nickname, 'Swr4ssy');
  assert.equal(profile.role, 'Game & Level Designer');
  assert.match(profile.intro, /AIV/);
  assert.match(profile.about.join(' '), /currently learning C#|currently learning/i);
  assert.deepEqual(profile.skills, ['Game design', 'Level design', 'C# (learning)']);
  assert.deepEqual(profile.links, [
    { label: 'alessandro.ferrari.gdu@gmail.com', url: 'mailto:alessandro.ferrari.gdu@gmail.com' },
    { label: '3286796227', url: 'tel:+393286796227' },
  ]);
});

test('released game projects use the approved facts, destinations, and screenshots', async () => {
  const projects = await readJson('../content/projects.json');
  const normalized = validateProjects(projects);
  assert.deepEqual(normalized.map((p) => p.slug), ['how-it-ends', 'star-race', 'xenolith']);
  assert.deepEqual(projects.map((p) => p.gameUrl), urls);
  for (const [index, project] of projects.entries()) {
    assert.equal(project.template, false);
    assert.equal(project.classification, 'released-game');
    assert.deepEqual(normalized[index].interaction, []);
    assert.deepEqual(normalized[index].rationale, []);
    assert.doesNotMatch(project.contributions[0], /pending/i);
    assert.equal(project.media.length, project.slug === 'how-it-ends' ? 2 : 1);
    const media = project.media[0];
    assert.equal(media.kind, 'image');
    assert.ok(media.alt.trim());
    assert.ok(media.caption.trim());
    assert.equal(media.width > 0, true);
    assert.equal(media.height > 0, true);
    await access(new URL(`../${media.src}`, import.meta.url));
    assert.equal(Object.hasOwn(project, 'embed'), false);
    assert.equal(Object.hasOwn(project, 'embedUrl'), false);
  }
  const video = projects[0].media[1];
  assert.deepEqual(video, { kind: 'video', src: 'assets/projects/how-it-ends/gameplay-full.mp4', title: 'How it Ends — full gameplay (audio temporarily omitted)', width: 640, height: 360, audio: 'none' });
  await access(new URL(`../${video.src}`, import.meta.url));
  assert.ok(projects.slice(1).every((project) => project.media.length === 1));
  assert.match(projects[0].overview.join(' '), /first-person psychological horror|ten-minute/i);
  assert.match(projects[1].overview.join(' '), /Unity|HTML5|WASD|timed laps/i);
  assert.match(projects[2].overview.join(' '), /Windows|underwater|photography|seven-day/i);
});

test('localized profiles and project records are complete and UI strings match the defaults', async () => {
  const [enProfile, itProfile, enProjects, itProjects, enUi, itUi] = await Promise.all([
    readJson('../content/profile.json'), readJson('../content/profile.it.json'),
    readJson('../content/projects.json'), readJson('../content/projects.it.json'),
    readJson('../content/ui.en.json'), readJson('../content/ui.it.json'),
  ]);
  assert.deepEqual(validateProfile(itProfile), itProfile);
  for (const profile of [enProfile, itProfile]) {
    assert.equal(profile.template, false);
    assert.equal(profile.name, 'Alessandro Ferrari');
    assert.deepEqual(profile.skills, ['Game design', 'Level design', profile === enProfile ? 'C# (learning)' : 'C# (in apprendimento)']);
    assert.deepEqual(profile.links, [
      { label: 'alessandro.ferrari.gdu@gmail.com', url: 'mailto:alessandro.ferrari.gdu@gmail.com' },
      { label: '3286796227', url: 'tel:+393286796227' },
    ]);
  }
  assert.deepEqual(validateProjects(itProjects).map((p) => p.slug), enProjects.map((p) => p.slug));
  itProjects.forEach((project, index) => {
    assert.equal(project.gameUrl, enProjects[index].gameUrl);
    assert.equal(project.media[0].src, enProjects[index].media[0].src);
    assert.notEqual(project.summary, enProjects[index].summary);
    assert.ok(project.media[0].alt.length && project.media[0].caption.length);
  });
  assert.deepEqual(itProjects[0].media[1], {
    ...enProjects[0].media[1],
    title: 'How it Ends — gameplay completo (audio temporaneamente omesso)',
  });
  assert.ok(itProjects.slice(1).every((project) => project.media.length === 1));
  assert.deepEqual(enUi, DEFAULT_UI);
  assert.deepEqual(Object.keys(itUi).filter((key) => !['locale', 'dir'].includes(key)).sort(), Object.keys(DEFAULT_UI).sort());
  assert.equal(itUi.locale, 'it');
  assert.match(enUi.contributionsDisclosure, /fictional/i);
  assert.doesNotMatch(enUi.releasedDisclosure, /authorship/i);
});
