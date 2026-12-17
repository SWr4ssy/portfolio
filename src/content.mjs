import { assetUrl, contactUrl, gamePageUrl } from './urls.mjs';

export const DEFAULT_UI = Object.freeze({
  siteTitle: 'Alessandro Ferrari · Swr4ssy',
  languageLabel: 'Language',
  templateBadge: 'Personal copy pending',
  navHome: 'Home',
  navWork: 'Work',
  homeRole: 'Professional title pending',
  exploreWork: 'Explore Work',
  featuredWork: 'Selected games',
  workTitle: 'Work',
  workIntro: 'Selected game projects.',
  aboutTitle: 'About',
  aboutLink: 'About',
  nicknameLabel: 'Also known as',
  bioPending: 'Biography placeholder — approved personal copy pending.',
  skillsPending: 'Skills placeholder — approved details pending.',
  contactPending: 'Contact links pending.',
  conceptDisclosure: 'Fictional concept study — site-created illustration, not a released/playable game.',
  cardDisclosure: 'Fictional, site-created concept—not a released game.',
  premise: 'Premise',
  interaction: 'Proposed player interaction and system',
  rationale: 'Design rationale',
  reload: 'Reload this page',
  homeBandTitle: 'Selected games',
  homeBandBody: 'Explore selected game projects.',
  skip: 'Skip to main content',
  navAbout: 'About',
  navSkills: 'Skills',
  navProjects: 'Projects',
  navContact: 'Contact',
  about: 'About',
  skills: 'Skills',
  projects: 'Projects',
  contact: 'Contact',
  loading: 'Loading portfolio content…',
  profileError: 'Profile content could not be loaded.',
  projectsError: 'Projects could not be loaded.',
  skillsEmpty: 'No skills have been added yet.',
  projectsEmpty: 'No projects have been added yet.',
  contactEmpty: 'Contact links pending.',
  openProject: 'View project',
  back: 'Back to Work',
  overview: 'Overview',
  contributions: 'My contributions',
  contributionsDisclosure: 'This is a fictional site-created description.',
  media: 'Project media',
  noMedia: 'No project media is available.',
  mediaLoading: 'Loading media…',
  mediaError: 'This media could not be loaded.',
  transcript: 'Transcript',
  captions: 'Captions',
  game: 'Play the game',
  gameExternal: 'Open game on its external website',
  gameNotice: 'Opens an external website. Build availability and device compatibility are not verified.',
  releasedDisclosure: 'Information about the released game.',
  contributionsPending: 'Contribution details are being prepared.',
  playOnItch: 'Play on itch.io',
  downloadOnItch: 'Download on itch.io',
  aboutPreviewTitle: 'About',
  aboutPreviewBody: 'Game and level designer with an AIV diploma, currently learning C#.',
  notFound: 'Project not found',
  notFoundBody: 'This address does not match an available project.',
  noScript: 'JavaScript is required to load portfolio content.',
  heroPlay: 'Play background video',
  heroPause: 'Pause background video',
  heroEyebrow: 'Portfolio',
  contactMe: 'Get in touch',
  allProjects: 'All projects',
  viewProject: 'View project',
  myRole: 'My role',
  projectFacts: 'Project facts',
  nextProject: 'Next project',
  disciplinesTitle: 'What I do',
  disciplinesIntro: 'The areas I have worked on across team and jam projects.',
  educationTitle: 'Education',
  ctaTitle: 'Looking for a designer for your next game?',
  ctaBody: 'I am open to collaborations, internships and junior positions in game and level design.',
  writeMe: 'Send an email',
  callMe: 'Call',
  footerNote: 'Game & Level Design portfolio',
  gallery: 'Gallery & gameplay',
  workCount: 'released games',
  gamesTitle: 'Released games',
  levelsTitle: 'Level design in Unreal',
  levelsIntro: 'Levels and environment studies built in Unreal Engine.',
  levelBadge: 'Level design',
  heroReel: 'selected works',
  devlogTitle: 'Devlog',
  devlogIntro: 'Every step forward, newest first.',
  devlogRead: 'Read the devlog',
  devlogLatest: 'Latest update',
  devlogCount: 'updates',
  devlogEntry: 'Update',
  inDevelopmentTitle: 'Work in progress',
  inDevelopmentIntro: 'The game I am working on right now, documented step by step.',
  navDevlog: 'Devlog',
});

function record(value, label, required, optional = []) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  const keys = new Set([...required, ...optional]);
  for (const key of Object.keys(value)) if (!keys.has(key)) throw new Error(`${label} has unknown key: ${key}`);
  for (const key of required) if (!Object.hasOwn(value, key)) throw new Error(`${label} is missing key: ${key}`);
  return value;
}

function nonblank(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) throw new Error(`${label} must be a nonblank string`);
  return value;
}

function stringArray(value, label, nonempty = false) {
  if (!Array.isArray(value) || (nonempty && value.length === 0)) throw new Error(`${label} must be ${nonempty ? 'a nonempty' : 'an'} array`);
  return value.map((item, index) => nonblank(item, `${label}[${index}]`));
}

function dimensions(value, label) {
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${label} must be a positive integer`);
  return value;
}

function languageTag(value, label) {
  nonblank(value, label);
  try {
    return Intl.getCanonicalLocales(value)[0];
  } catch {
    throw new Error(`${label} must be a valid language tag`);
  }
}

function pairs(value, label, keys) {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array`);
  return value.map((item, index) => {
    record(item, `${label}[${index}]`, keys);
    const result = {};
    for (const key of keys) result[key] = nonblank(item[key], `${label}[${index}].${key}`);
    return result;
  });
}

function validateMedia(value, label) {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array`);
  return value.map((item, index) => {
    const path = `${label}[${index}]`;
    if (item?.kind === 'image') {
      record(item, path, ['kind', 'src', 'alt', 'width', 'height'], ['caption']);
      if (assetUrl(item.src, 'image') === null) throw new Error(`${path}.src must be a valid image asset URL`);
      if (typeof item.alt !== 'string') throw new Error(`${path}.alt must be a string`);
      const result = { kind: item.kind, src: item.src, alt: item.alt, width: dimensions(item.width, `${path}.width`), height: dimensions(item.height, `${path}.height`) };
      if (Object.hasOwn(item, 'caption')) result.caption = nonblank(item.caption, `${path}.caption`);
      return result;
    }
    if (item?.kind === 'video') {
      record(item, path, ['kind', 'src', 'title', 'width', 'height', 'audio'], ['transcript', 'captions', 'captionsLanguage']);
      if (assetUrl(item.src, 'video') === null) throw new Error(`${path}.src must be a valid video asset URL`);
      nonblank(item.title, `${path}.title`);
      dimensions(item.width, `${path}.width`);
      dimensions(item.height, `${path}.height`);
      if (item.audio !== 'none' && item.audio !== 'meaningful') throw new Error(`${path}.audio must be none or meaningful`);
      const result = { kind: item.kind, src: item.src, title: item.title, width: item.width, height: item.height, audio: item.audio };
      if (Object.hasOwn(item, 'transcript')) result.transcript = nonblank(item.transcript, `${path}.transcript`);
      if (Object.hasOwn(item, 'captions')) {
        if (assetUrl(item.captions, 'captions') === null) throw new Error(`${path}.captions must be a valid captions asset URL`);
        result.captions = item.captions;
      }
      if (Object.hasOwn(item, 'captionsLanguage')) {
        if (!Object.hasOwn(result, 'captions')) throw new Error(`${path}.captionsLanguage requires captions`);
        result.captionsLanguage = languageTag(item.captionsLanguage, `${path}.captionsLanguage`);
      }
      if (item.audio === 'meaningful' && (!Object.hasOwn(result, 'transcript') || !Object.hasOwn(result, 'captions'))) throw new Error(`${path}.transcript and captions are required for meaningful audio`);
      return result;
    }
    throw new Error(`${path}.kind must be image or video`);
  });
}

export function validateProfile(value) {
  record(value, 'profile', ['template', 'name', 'nickname', 'role', 'intro', 'about', 'skills', 'links'], ['highlights', 'disciplines', 'education']);
  if (typeof value.template !== 'boolean') throw new Error('profile.template must be a boolean');
  if (value.name !== null) nonblank(value.name, 'profile.name');
  nonblank(value.nickname, 'profile.nickname');
  nonblank(value.role, 'profile.role');
  nonblank(value.intro, 'profile.intro');
  const about = stringArray(value.about, 'profile.about', true);
  const skills = stringArray(value.skills, 'profile.skills');
  if (new Set(skills).size !== skills.length) throw new Error('profile.skills must be unique');
  if (!Array.isArray(value.links)) throw new Error('profile.links must be an array');
  const links = value.links.map((link, index) => {
    const path = `profile.links[${index}]`;
    record(link, path, ['label', 'url']);
    nonblank(link.label, `${path}.label`);
    if (contactUrl(link.url) === null) throw new Error(`${path}.url must be a valid contact URL`);
    return { label: link.label, url: link.url };
  });
  const highlights = Object.hasOwn(value, 'highlights') ? pairs(value.highlights, 'profile.highlights', ['value', 'label']) : [];
  const disciplines = Object.hasOwn(value, 'disciplines') ? pairs(value.disciplines, 'profile.disciplines', ['title', 'body']) : [];
  const education = Object.hasOwn(value, 'education') ? pairs(value.education, 'profile.education', ['title', 'place', 'detail']) : [];
  return { template: value.template, name: value.name, nickname: value.nickname, role: value.role, intro: value.intro, about, skills, links, highlights, disciplines, education };
}

function validateSpoiler(value, label) {
  record(value, label, ['title', 'warning', 'media'], ['body']);
  return {
    title: nonblank(value.title, `${label}.title`),
    warning: nonblank(value.warning, `${label}.warning`),
    body: Object.hasOwn(value, 'body') ? stringArray(value.body, `${label}.body`, true) : [],
    media: validateMedia(value.media, `${label}.media`),
  };
}

function validateDevlog(value, label) {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array`);
  return value.map((entry, index) => {
    const path = `${label}[${index}]`;
    record(entry, path, ['date', 'title', 'body'], ['media', 'spoiler']);
    if (typeof entry.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || Number.isNaN(Date.parse(`${entry.date}T12:00:00Z`))) throw new Error(`${path}.date must be YYYY-MM-DD`);
    return {
      date: entry.date,
      title: nonblank(entry.title, `${path}.title`),
      body: stringArray(entry.body, `${path}.body`, true),
      media: Object.hasOwn(entry, 'media') ? validateMedia(entry.media, `${path}.media`) : [],
      spoiler: Object.hasOwn(entry, 'spoiler') ? validateSpoiler(entry.spoiler, `${path}.spoiler`) : null,
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

export function validateProjects(value) {
  if (!Array.isArray(value)) throw new Error('projects must be an array');
  const slugs = new Set();
  return value.map((project, index) => {
    const path = `projects[${index}]`;
    record(project, path, ['slug', 'template', 'title', 'classification', 'summary', 'overview'], ['interaction', 'rationale', 'contributions', 'media', 'gameUrl', 'role', 'tags', 'facts', 'preview', 'status', 'devlog']);
    if (typeof project.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug)) throw new Error(`${path}.slug is invalid`);
    if (slugs.has(project.slug)) throw new Error(`duplicate project slug: ${project.slug}`);
    slugs.add(project.slug);
    if (typeof project.template !== 'boolean') throw new Error(`${path}.template must be a boolean`);
    nonblank(project.title, `${path}.title`);
    if (!['fictional-concept', 'released-game', 'level-design', 'in-development'].includes(project.classification)) throw new Error(`${path}.classification is invalid`);
    nonblank(project.summary, `${path}.summary`);
    const overview = stringArray(project.overview, `${path}.overview`, true);
    const fictional = project.classification === 'fictional-concept';
    if (fictional && (!Object.hasOwn(project, 'interaction') || !Object.hasOwn(project, 'rationale'))) throw new Error(`${path}.interaction and rationale are required for fictional concepts`);
    if (project.classification === 'released-game' && (!Object.hasOwn(project, 'gameUrl') || project.gameUrl === null || gamePageUrl(project.gameUrl) === null)) throw new Error(`${path}.gameUrl must be an approved game page URL`);
    const interaction = Object.hasOwn(project, 'interaction') ? stringArray(project.interaction, `${path}.interaction`, fictional) : [];
    const rationale = Object.hasOwn(project, 'rationale') ? stringArray(project.rationale, `${path}.rationale`, fictional) : [];
    const contributions = Object.hasOwn(project, 'contributions') ? stringArray(project.contributions, `${path}.contributions`) : [];
    const media = Object.hasOwn(project, 'media') ? validateMedia(project.media, `${path}.media`) : [];
    let gameUrl = null;
    if (Object.hasOwn(project, 'gameUrl') && project.gameUrl !== null) {
      if (fictional || gamePageUrl(project.gameUrl) === null) throw new Error(`${path}.gameUrl is invalid for this classification`);
      gameUrl = project.gameUrl;
    }
    const role = Object.hasOwn(project, 'role') ? nonblank(project.role, `${path}.role`) : null;
    const tags = Object.hasOwn(project, 'tags') ? stringArray(project.tags, `${path}.tags`) : [];
    const facts = Object.hasOwn(project, 'facts') ? pairs(project.facts, `${path}.facts`, ['label', 'value']) : [];
    let preview = null;
    if (Object.hasOwn(project, 'preview')) {
      if (assetUrl(project.preview, 'video') === null) throw new Error(`${path}.preview must be a valid video asset URL`);
      preview = project.preview;
    }
    const status = Object.hasOwn(project, 'status') ? nonblank(project.status, `${path}.status`) : null;
    const devlog = Object.hasOwn(project, 'devlog') ? validateDevlog(project.devlog, `${path}.devlog`) : [];
    return { slug: project.slug, template: project.template, title: project.title, classification: project.classification, summary: project.summary, overview, interaction, rationale, contributions, media, gameUrl, role, tags, facts, preview, status, devlog };
  });
}

export function validateUi(value) {
  record(value, 'ui', Object.keys(DEFAULT_UI), ['locale', 'dir']);
  const result = {};
  for (const key of Object.keys(DEFAULT_UI)) result[key] = nonblank(value[key], `ui.${key}`);
  if (Object.hasOwn(value, 'locale')) result.locale = languageTag(value.locale, 'ui.locale');
  if (Object.hasOwn(value, 'dir')) {
    if (value.dir !== 'ltr' && value.dir !== 'rtl') throw new Error('ui.dir must be ltr or rtl');
    result.dir = value.dir;
  }
  return result;
}
