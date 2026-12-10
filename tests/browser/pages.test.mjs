import { createPage } from '../../src/pages.mjs';
import { DEFAULT_UI } from '../../src/content.mjs';

const results = document.querySelector('#results');
const ui = { ...DEFAULT_UI };
const tests = [];
function test(name, fn) { tests.push([name, fn]); }
function equal(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
const baseUrl = new URL('../../', import.meta.url).href;
const [englishUi, italianUi] = await Promise.all(['en', 'it'].map(async locale =>
  fetch(new URL(`../../content/ui.${locale}.json`, import.meta.url)).then(response => response.json())));
const profile = { template: false, name: 'A Person', nickname: 'Person', role: 'Designer', intro: 'Intro', about: ['About'], skills: [], links: [] };
const project = {
  slug: 'fixture', template: true, title: '<img src=x onerror=alert(1)>', classification: 'fictional-concept', summary: '<script>literal</script>',
  overview: ['Overview'], interaction: ['Interaction'], rationale: ['Rationale'],
  media: [{ kind: 'image', src: 'assets/fixture.png', alt: 'Fixture image', width: 10, height: 10 }],
};

test('shared shell has page navigation, skip link, main focus target, and pending contact', () => {
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [], ui }, { kind: 'work' }, baseUrl));
  equal(host.querySelector('.skip-link').getAttribute('href'), '#main-content', 'skip link');
  equal(host.querySelector('.site-nav').getAttribute('aria-label'), ui.siteTitle, 'nav label');
  equal(host.querySelector('.site-nav a').href, new URL('index.html', baseUrl).href, 'home identity link');
  equal(host.querySelector('.site-nav a[href$="work.html"]').getAttribute('aria-current'), 'page', 'active work link');
  equal(host.querySelectorAll('.site-nav a').length, 4, 'contact navigation is present');
  equal(host.querySelector('.site-nav a[href$="about.html#contact"]').textContent, ui.contact, 'contact link targets About contact section');
  equal(host.querySelectorAll('.language-nav img').length, 2, 'both flag icons render');
  equal(host.querySelector('.language-nav a[lang="en"]').getAttribute('aria-label'), 'English', 'English flag has an accessible name');
  equal(host.querySelector('.language-nav a[lang="it"]').getAttribute('aria-label'), 'Italiano', 'Italian flag has an accessible name');
  equal(host.querySelector('.language-nav a[lang="it"] img').src, new URL('assets/flags/it.svg', baseUrl).href, 'Italian flag uses a local asset');
  equal(host.querySelector('.language-nav a[lang="en"]').getAttribute('aria-current'), 'true', 'current language is identified');
  equal(host.querySelector('main').id, 'main-content', 'main id');
  equal(host.querySelector('main').getAttribute('tabindex'), '-1', 'main focusability');
  equal(host.querySelector('footer p').textContent, ui.contactPending, 'pending contact state');
});

test('project cards use normalized content, safe text, an image, and an always-visible disclosure', () => {
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [project], ui }, { kind: 'home' }, baseUrl));
  const card = host.querySelector('.project-card');
  equal(card.querySelector('img').src, new URL(project.media[0].src, baseUrl).href, 'cover image URL');
  equal(card.querySelector('img').alt, project.media[0].alt, 'cover image alt');
  equal(card.querySelectorAll('h3 a').length, 1, 'one title link');
  equal(card.querySelector('h3 a').href, new URL('project.html?slug=fixture', baseUrl).href, 'detail URL');
  equal(card.querySelector('h3').textContent, project.title, 'hostile title remains literal');
  equal(card.querySelector('img[src="x"]'), null, 'hostile text creates no element');
  equal(card.querySelector('p').textContent, project.summary, 'summary literal');
  equal(card.querySelector('.concept-disclosure').textContent, ui.cardDisclosure, 'disclosure');
  equal(card.querySelector('.template-badge').textContent, ui.templateBadge, 'independent template badge');
});

test('Home and Work cover failures replace only the image with a literal accessible fallback', () => {
  const hostileAlt = '<img src=x onerror=alert(1)>';
  const coverProject = { ...project, media: [{ ...project.media[0], alt: hostileAlt }] };
  for (const kind of ['home', 'work']) {
    const host = document.createElement('div');
    host.append(createPage(document, { profile, projects: [coverProject], ui }, { kind }, baseUrl));
    const card = host.querySelector('.project-card');
    const image = card.querySelector('img');
    image.dispatchEvent(new Event('error'));
    const fallback = card.querySelector('div');
    equal(fallback.textContent, `${ui.mediaError} ${hostileAlt}`, `${kind} fallback text`);
    equal(fallback.querySelector('img'), null, `${kind} hostile alt remains literal`);
    equal(card.querySelector('img'), null, `${kind} failed image removed`);
    equal(card.querySelector('h3 a').textContent, coverProject.title, `${kind} title remains`);
    equal(card.querySelector('h3 a').href, new URL('project.html?slug=fixture', baseUrl).href, `${kind} link remains`);
    equal(card.querySelector('p').textContent, coverProject.summary, `${kind} summary remains`);
    equal(card.querySelector('.concept-disclosure').textContent, ui.cardDisclosure, `${kind} disclosure remains`);
    image.dispatchEvent(new Event('error'));
    equal(card.querySelectorAll('div').length, 1, `${kind} repeated error does not duplicate fallback`);
  }
});

test('empty-alt cover fallback omits alternative text and successful cover remains unchanged', () => {
  const emptyAlt = { ...project, media: [{ ...project.media[0], alt: '' }] };
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [emptyAlt], ui }, { kind: 'work' }, baseUrl));
  const card = host.querySelector('.project-card');
  const failed = card.querySelector('img');
  failed.dispatchEvent(new Event('error'));
  equal(card.querySelector('div').textContent, ui.mediaError, 'empty-alt fallback copy');

  const successHost = document.createElement('div');
  successHost.append(createPage(document, { profile, projects: [project], ui }, { kind: 'home' }, baseUrl));
  const successful = successHost.querySelector('.project-card');
  const successfulImage = successful.querySelector('img');
  successfulImage.dispatchEvent(new Event('load'));
  equal(successful.querySelector('img'), successfulImage, 'successful image remains');
  equal(successful.querySelector('div'), null, 'successful image has no fallback');
});

test('About decorative motif errors remove the image without adding spoken fallback', () => {
  const motifProject = { ...project, media: [{ ...project.media[0], src: 'assets/projects/fixture/motif.svg', alt: '' }] };
  for (const kind of ['about']) {
    const host = document.createElement('div');
    host.append(createPage(document, { profile, projects: [motifProject], ui }, { kind }, baseUrl));
    const art = host.querySelector(kind === 'home' ? '.hero-art' : '.about-art');
    const image = art.querySelector('img');
    image.dispatchEvent(new Event('error'));
    equal(art.querySelector('img'), null, `${kind} motif removed`);
    equal(art.textContent, '', `${kind} has no spoken error`);
    equal(host.querySelector('main h1').textContent.length > 0, true, `${kind} surrounding text remains`);
    image.dispatchEvent(new Event('error'));
    equal(art.children.length, 0, `${kind} repeated error has no duplicate fallback`);
  }
});

test('project-detail navigation marks Work active', () => {
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [project], ui }, { kind: 'project', slug: project.slug }, baseUrl));
  equal(host.querySelector('.site-nav a[aria-current="page"]').href, new URL('work.html', baseUrl).href, 'detail active navigation');
});

test('project detail presents concept disclosures, all content sections, and captioned media', () => {
  const detailProject = {
    ...project,
    title: '<script>hostile title</script>',
    overview: ['<img src=x> premise one', 'Premise two'],
    interaction: ['Interaction details'],
    rationale: ['Rationale details'],
    media: [
      { kind: 'image', src: 'assets/one.png', alt: 'First image', width: 10, height: 10, caption: 'First caption' },
      { kind: 'image', src: 'assets/two.png', alt: 'Second image', width: 20, height: 10, caption: 'Second caption' },
    ],
    gameUrl: null,
  };
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [detailProject], ui }, { kind: 'project', slug: detailProject.slug }, baseUrl));
  equal(host.querySelectorAll('main h1').length, 1, 'one detail heading');
  equal(host.querySelector('main h1').textContent, detailProject.title, 'hostile title remains literal');
  equal(host.querySelector('main h1 script'), null, 'hostile title creates no markup');
  equal(host.querySelector('.project-detail > .concept-disclosure').textContent, ui.conceptDisclosure, 'concept disclosure near top');
  equal(host.querySelector('.project-detail > .project-disclosure').textContent, ui.cardDisclosure, 'site-created disclosure');
  equal(host.querySelector('.project-detail > .template-badge').textContent, ui.templateBadge, 'independent template badge');
  equal(host.querySelector('.project-detail > a').href, new URL('work.html', baseUrl).href, 'top Back to Work');
  equal(host.querySelectorAll('.project-detail > a[href$="work.html"]').length, 1, 'top Back to Work remains separate');
  equal(host.querySelector('.project-detail > .project-actions a[href$="work.html"]').href, new URL('work.html', baseUrl).href, 'bottom Back to Work');
  for (const [id, heading, text] of [
    ['overview', ui.premise, detailProject.overview[0]],
    ['interaction', ui.interaction, detailProject.interaction[0]],
    ['rationale', ui.rationale, detailProject.rationale[0]],
  ]) {
    equal(host.querySelector(`#${id} h2`).textContent, heading, `${id} heading`);
    equal(host.querySelector(`#${id} p`).textContent, text, `${id} text`);
  }
  equal(host.querySelectorAll('#media figure').length, 2, 'all media figures');
  equal([...host.querySelectorAll('#media img')].map(image => image.alt).join(','), 'First image,Second image', 'media alt text');
  equal([...host.querySelectorAll('#media figcaption')].map(caption => caption.textContent).join(','), 'First caption,Second caption', 'media captions');
  equal(host.querySelector('#game'), null, 'no fake playable affordance');
});

test('project detail renders inline audio-omitted gameplay without hiding the rest of the page', () => {
  const titles = {
    en: 'How it Ends — full gameplay (audio temporarily omitted)',
    it: 'How it Ends — gameplay completo (audio temporaneamente omesso)',
  };
  const detailProject = {
    ...project, slug: 'how-it-ends', classification: 'released-game', template: false,
    media: [
      { kind: 'image', src: 'assets/cover.png', alt: 'Cover', width: 640, height: 360, caption: 'Cover caption' },
      { kind: 'video', src: 'assets/projects/how-it-ends/gameplay-full.mp4', title: titles.en, width: 640, height: 360, audio: 'none' },
    ],
  };
  for (const locale of ['en', 'it']) {
    const host = document.createElement('div');
    const localizedProject = { ...detailProject, media: [...detailProject.media.slice(0, 1), { ...detailProject.media[1], title: titles[locale] }] };
    host.append(createPage(document, { profile, projects: [localizedProject], ui: locale === 'en' ? englishUi : italianUi }, { kind: 'project', slug: detailProject.slug }, baseUrl, locale));
    const video = host.querySelector('#media video');
    equal(host.querySelectorAll('#media figure').length, 2, `${locale} both media entries render`);
    const title = titles[locale];
    equal(video.getAttribute('aria-label'), title, `${locale} accessible label`);
    equal(video.controls, true, `${locale} native controls`);
    equal(video.hasAttribute('playsinline'), true, `${locale} inline playback`);
    equal(video.autoplay, false, `${locale} no autoplay`);
    equal(video.preload, 'metadata', `${locale} metadata preload avoids eager full download`);
    video.dispatchEvent(new Event('error'));
    equal(video.hidden, true, `${locale} failed video hidden`);
    equal(video.closest('figure').querySelector('.media-status').textContent, (locale === 'en' ? englishUi : italianUi).mediaError, `${locale} localized failure status`);
    equal(host.querySelector('main h1').textContent, detailProject.title, `${locale} project remains available`);
    equal(host.querySelector('#overview p').textContent, project.overview[0], `${locale} overview remains available`);
    equal(host.querySelector('#media img').alt, 'Cover', `${locale} cover remains available`);
  }
});

test('fictional cards and details do not claim release in either locale', () => {
  for (const [locale, cardDisclosure, conceptDisclosure] of [
    ['en', 'Fictional, site-created concept—not a released game.', 'Fictional concept study — site-created illustration, not a released/playable game.'],
    ['it', 'Concept fittizio creato per il sito, non un gioco pubblicato.', 'Studio concettuale fittizio — illustrazione creata per questo sito, non un gioco pubblicato o giocabile.'],
  ]) {
    const localizedUi = { ...ui, cardDisclosure, conceptDisclosure };
    const cardHost = document.createElement('div');
    cardHost.append(createPage(document, { profile, projects: [project], ui: localizedUi }, { kind: 'work' }, baseUrl, locale));
    equal(cardHost.querySelector('.concept-disclosure').textContent, cardDisclosure, `${locale} card disclosure`);
    equal(/released game project|progetto videoludico pubblicato/i.test(cardHost.textContent), false, `${locale} card avoids released claim`);

    const detailHost = document.createElement('div');
    detailHost.append(createPage(document, { profile, projects: [project], ui: localizedUi }, { kind: 'project', slug: project.slug }, baseUrl, locale));
    equal(detailHost.querySelector('.project-detail > .project-disclosure').textContent, cardDisclosure, `${locale} detail disclosure`);
    equal(/released game project|progetto videoludico pubblicato/i.test(detailHost.textContent), false, `${locale} detail avoids released claim`);
    equal(detailHost.querySelector('.project-detail > .concept-disclosure').textContent, conceptDisclosure, `${locale} detail concept disclosure`);
  }
});

test('project contributions follow classification, stay literal, and precede media', () => {
  const hostile = '<img src=x onerror=alert(1)>';
  const fixtureUi = { ...ui, contributions: 'Fixture contributions', contributionsDisclosure: 'Fixture fictional notice', contributionsPending: 'Fixture pending' };
  const withContributions = {
    ...project,
    contributions: [hostile, 'Systems concept direction'],
    media: [],
  };
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [withContributions], ui: fixtureUi }, { kind: 'project', slug: project.slug }, baseUrl));
  const contributions = host.querySelector('#contributions');
  equal(contributions.querySelector('h2').textContent, fixtureUi.contributions, 'contributions heading');
  equal(contributions.querySelectorAll('p').length, 3, 'disclosure and one paragraph per contribution');
  equal(contributions.querySelector('p').textContent, fixtureUi.contributionsDisclosure, 'fictional contribution disclaimer');
  equal([...contributions.querySelectorAll('p')].slice(1).map(item => item.textContent).join('|'), withContributions.contributions.join('|'), 'entries stay literal and ordered');
  equal(contributions.querySelector('img'), null, 'hostile text creates no markup');
  equal(host.querySelector('.project-detail > .concept-disclosure').textContent, ui.conceptDisclosure, 'full concept disclosure retained');
  equal(host.querySelector('.project-detail > .project-disclosure').textContent, ui.cardDisclosure, 'full project disclosure retained');
  equal(contributions.compareDocumentPosition(host.querySelector('#media')) & Node.DOCUMENT_POSITION_FOLLOWING, Node.DOCUMENT_POSITION_FOLLOWING, 'contributions precede media');
  equal(host.querySelector('#rationale').compareDocumentPosition(contributions) & Node.DOCUMENT_POSITION_FOLLOWING, Node.DOCUMENT_POSITION_FOLLOWING, 'rationale precedes contributions');

  for (const values of [undefined, []]) {
    const absent = document.createElement('div');
    const candidate = { ...project, contributions: values };
    absent.append(createPage(document, { profile, projects: [candidate], ui: fixtureUi }, { kind: 'project', slug: project.slug }, baseUrl));
    equal(absent.querySelector('#contributions'), null, `omit fictional section for ${values === undefined ? 'missing' : 'empty'} contributions`);
  }
  for (const values of [undefined, [], ['Released contribution']]) {
    const candidate = { ...withContributions, classification: 'released-game', contributions: values };
    const releasedHost = document.createElement('div');
    releasedHost.append(createPage(document, { profile, projects: [candidate], ui: fixtureUi }, { kind: 'project', slug: project.slug }, baseUrl));
    const section = releasedHost.querySelector('#contributions');
    equal(section?.querySelector('h2').textContent, fixtureUi.contributions, 'released contributions heading');
    if (values?.length) {
      equal(section.querySelectorAll('p').length, values.length, 'released entries have no disclaimer');
      equal(section.querySelector('p').textContent, values[0], 'released contribution remains literal');
      equal(section.querySelector('.project-disclosure'), null, 'released contributions have no fictional notice');
    } else {
      equal(section.querySelectorAll('p').length, 1, 'released pending has one paragraph');
      equal(section.querySelector('p').textContent, fixtureUi.contributionsPending, 'released pending copy');
    }
    equal(section.compareDocumentPosition(releasedHost.querySelector('#media')) & Node.DOCUMENT_POSITION_FOLLOWING, Node.DOCUMENT_POSITION_FOLLOWING, 'released contributions precede media');
  }
});

test('direct renderer fixture with a game URL still renders no game affordance', () => {
  const gameProject = { ...project, gameUrl: 'https://example.com/unverified-build' };
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [gameProject], ui }, { kind: 'project', slug: gameProject.slug }, baseUrl));
  equal(host.querySelector('#game'), null, 'no game section');
  equal(host.querySelector('a[href="https://example.com/unverified-build"]'), null, 'no external game link');
  equal(host.querySelector('iframe'), null, 'no playable embed');
});

test('released-game details use neutral disclosure, omit concept sections, and link to the approved external game page', () => {
  const released = { ...project, slug: 'star-race', classification: 'released-game', template: false, gameUrl: 'https://example.itch.io/star-race', interaction: [], rationale: [], contributions: [], media: [] };
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [released], ui }, { kind: 'project', slug: released.slug }, baseUrl));
  equal(host.querySelector('.project-detail > .project-disclosure').textContent, ui.releasedDisclosure, 'neutral released disclosure');
  equal(host.querySelector('.concept-disclosure'), null, 'no fictional concept disclosure');
  equal(host.querySelector('#interaction'), null, 'empty interaction omitted');
  equal(host.querySelector('#rationale'), null, 'empty rationale omitted');
   equal(host.querySelector('#contributions p').textContent, ui.contributionsPending, 'released empty contributions show pending state');
  const game = host.querySelector('.project-detail a[href="https://example.itch.io/star-race"]');
  const actions = host.querySelector('.project-detail > .project-actions');
  equal(actions.querySelectorAll('a').length, 2, 'game and bottom Back to Work share action group');
  equal(actions.querySelector('a'), game, 'game link comes first in action group');
  equal(actions.querySelector('a:last-child').href, new URL('work.html', baseUrl).href, 'bottom Back to Work remains linked');
  equal(game.textContent, ui.playOnItch, 'Star Race play label');
  equal(game.target, '_blank', 'external game opens separately');
  equal(game.rel, 'noopener noreferrer', 'external game is isolated');
  equal(host.querySelector('iframe'), null, 'no embedded gameplay');
});

test('project detail without media shows the no-media state', () => {
  const noMedia = { ...project, media: [], template: false };
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects: [noMedia], ui }, { kind: 'project', slug: noMedia.slug }, baseUrl));
  equal(host.querySelector('#media p').textContent, ui.noMedia, 'no-media copy');
  equal(host.querySelector('.template-badge'), null, 'badge omitted when not a template');
});

test('project load failure retries its URL, while missing slugs and invalid routes go Back to Work', () => {
  const failed = document.createElement('div');
  failed.append(createPage(document, { profile, projects: null, ui }, { kind: 'project', slug: 'fixture' }, baseUrl));
  equal(failed.querySelector('main h1').textContent, ui.projectsError, 'projects loading error');
  equal(failed.querySelector('main a').href, new URL('project.html?slug=fixture', baseUrl).href, 'retry same project URL');

  const missing = document.createElement('div');
  missing.append(createPage(document, { profile, projects: [], ui }, { kind: 'project', slug: 'unknown' }, baseUrl));
  equal(missing.querySelector('main h1').textContent, ui.notFound, 'unknown project not found');
  equal(missing.querySelector('main a').href, new URL('work.html', baseUrl).href, 'unknown project back link');

  const invalid = document.createElement('div');
  invalid.append(createPage(document, { profile, projects: [], ui }, { kind: 'invalid' }, baseUrl));
  equal(invalid.querySelector('main h1').textContent, ui.notFound, 'invalid route not found');
  equal(invalid.querySelector('main a').href, new URL('work.html', baseUrl).href, 'invalid route back link');
});

test('Work lists every project with visible disclosures and a featured lead card', () => {
  const projects = Array.from({ length: 3 }, (_, index) => ({
    ...project,
    slug: `work-${index}`,
    title: `Work ${index}`,
    summary: `Summary ${index}`,
    media: [{ kind: 'image', src: `assets/work-${index}.png`, alt: `Cover ${index}`, width: 10, height: 10 }],
  }));
  const host = document.createElement('div');
  host.append(createPage(document, { profile, projects, ui }, { kind: 'work' }, baseUrl));
  equal(host.querySelectorAll('main h1').length, 1, 'one page heading');
  equal(host.querySelector('main h1').textContent, ui.workTitle, 'Work heading');
  equal(host.querySelector('main > p').textContent, ui.workIntro, 'fictional work introduction');
  equal(host.querySelector('.site-nav a[href$="work.html"]').getAttribute('aria-current'), 'page', 'Work active');
  equal(host.querySelectorAll('.project-grid .project-card').length, 3, 'all projects rendered');
  const cards = [...host.querySelectorAll('.project-grid .project-card')];
  cards.forEach((card, index) => {
    equal(card.querySelectorAll('h3 a').length, 1, `title link ${index}`);
    equal(card.querySelector('h3 a').href, new URL(`project.html?slug=work-${index}`, baseUrl).href, `detail link ${index}`);
    equal(card.querySelector('img').alt, `Cover ${index}`, `cover image ${index}`);
    equal(card.querySelector('.concept-disclosure').textContent, ui.cardDisclosure, `visible disclosure ${index}`);
  });
  equal(cards[0].classList.contains('lead'), true, 'first card lead class');
  equal(cards[0].classList.contains('featured'), true, 'first card featured class');
  equal(cards[1].classList.contains('lead'), false, 'other cards not lead');
});

test('Work distinguishes empty projects from failed loading and retries work.html', () => {
  const empty = document.createElement('div');
  empty.append(createPage(document, { profile, projects: [], ui }, { kind: 'work' }, baseUrl));
  equal(empty.querySelector('main > p').textContent, ui.workIntro, 'empty-state intro');
  equal(empty.querySelector('main > p:nth-of-type(2)').textContent, ui.projectsEmpty, 'empty projects message');
  equal(empty.querySelector('.project-grid'), null, 'no grid for empty projects');

  const failed = document.createElement('div');
  failed.append(createPage(document, { profile, projects: null, ui }, { kind: 'work' }, baseUrl));
  equal(failed.querySelector('main > p:nth-of-type(2)').textContent, ui.projectsError, 'project failure message');
  equal(failed.querySelector('main a').href, new URL('work.html', baseUrl).href, 'retry current Work page');
});

test('About renders approved identity, biography, skills, contact links, and adjacent concept art', () => {
  const approvedProfile = {
    ...profile,
    template: true,
    name: 'Alessandro Ferrari',
    role: 'Game Designer',
    about: ['Approved biography paragraph one.', 'Approved biography paragraph two.'],
    skills: ['Systems design', 'Prototyping'],
    links: [{ label: 'Email Alessandro', url: 'mailto:alex@example.com' }],
  };
  const projects = [{ ...project, media: [{ kind: 'image', src: 'assets/projects/fixture/motif.svg', alt: 'Concept motif', width: 10, height: 10 }] }];
  const host = document.createElement('div');
  host.append(createPage(document, { profile: approvedProfile, projects, ui }, { kind: 'about' }, baseUrl));
  equal(host.querySelectorAll('main h1').length, 1, 'one About heading');
  equal(host.querySelector('main h1').textContent, `${ui.aboutTitle} ${approvedProfile.name}`, 'identity headline uses approved name');
  equal(host.querySelector('.site-nav a[href$="about.html"]').getAttribute('aria-current'), 'page', 'About active');
  equal(host.querySelector('#about h2').textContent, ui.aboutTitle, 'biography heading');
  equal(host.querySelectorAll('#about > p').length, 3, 'template notice and approved biography');
  equal(host.querySelector('#about .template-badge').textContent, ui.templateBadge, 'visible template badge');
  equal(host.querySelector('#about p').textContent, ui.bioPending, 'template biography disclosure');
  equal(host.querySelector('#skills h2').textContent, ui.skills, 'skills heading');
  equal([...host.querySelectorAll('#skills li')].map(item => item.textContent).join(','), approvedProfile.skills.join(','), 'semantic approved skills list');
  equal(host.querySelectorAll('#contact').length, 1, 'one contact target');
  equal(host.querySelector('#contact').tagName, 'FOOTER', 'contact target is the footer');
  equal(host.querySelector('main .contact-list'), null, 'About main has no duplicate contact links');
  equal(host.querySelectorAll('#contact h2').length, 1, 'one footer contact heading');
  equal(host.querySelector('#contact h2').textContent, ui.contact, 'footer contact heading');
  equal(host.querySelector('#contact a').getAttribute('href'), approvedProfile.links[0].url, 'validated contact link');
  const localized = document.createElement('div');
  localized.append(createPage(document, { profile: approvedProfile, projects, ui }, { kind: 'about' }, baseUrl, 'en', '#contact'));
  equal(localized.querySelector('.language-nav a[lang="it"]').href, new URL('about.html?lang=it#contact', baseUrl).href, 'locale switch preserves footer contact hash');
  equal(host.querySelector('.about-art img').src, new URL(projects[0].media[0].src, baseUrl).href, 'adjacent concept motif');
  equal(host.querySelector('.about-art img').alt, '', 'concept art is decorative, not portrait');
  equal(host.querySelector('.project-card'), null, 'no project case studies in About');
});

test('About empty profile details stay non-clickable and profile failure makes no claims', () => {
  const empty = document.createElement('div');
  empty.append(createPage(document, { profile: { ...profile, skills: [], links: [] }, projects: [], ui }, { kind: 'about' }, baseUrl));
  equal(empty.querySelector('#skills p').textContent, ui.skillsPending, 'pending skills copy');
  equal(empty.querySelector('#contact p').textContent, ui.contactPending, 'pending footer contact copy');
  equal(empty.querySelector('#contact a'), null, 'no dummy contact link');

  const failed = document.createElement('div');
  failed.append(createPage(document, { profile: null, projects: null, ui }, { kind: 'about' }, baseUrl));
  equal(failed.querySelectorAll('main h1').length, 1, 'one failure-state heading');
  equal(failed.querySelector('.about-copy > p').textContent, ui.profileError, 'profile failure message');
  equal(failed.querySelector('.about-copy a').href, new URL('about.html', baseUrl).href, 'retry current About page');
  equal(failed.querySelector('.about-copy').textContent.includes('Game Designer'), false, 'no unverified role claim');
  equal(failed.querySelector('#skills'), null, 'no fabricated profile sections');
  equal(failed.querySelector('#contact').tagName, 'FOOTER', 'contact target stays in footer without profile');
});

test('home shows approved hero media, three featured cards, About link, and band in reading order', () => {
  const projects = Array.from({ length: 4 }, (_, index) => ({
    ...project,
    slug: `fixture-${index}`,
    title: `Fixture ${index}`,
    media: [{ kind: 'image', src: `assets/projects/fixture/motif.svg`, alt: `Motif ${index}`, width: 10, height: 10 }],
  }));
  const host = document.createElement('div');
  host.append(createPage(document, { profile: { ...profile, template: true }, projects, ui }, { kind: 'home' }, baseUrl));
  const hero = host.querySelector('.home-hero');
  equal(hero.querySelector('.hero-copy h1').textContent, profile.name, 'approved name');
  equal(hero.querySelector('.hero-copy').textContent.includes(profile.role), true, 'approved role');
  equal(hero.querySelector('.hero-copy').textContent.includes('Swr4ssy'), false, 'no hardcoded personal identity');
  equal(hero.querySelector('.template-badge').textContent, ui.templateBadge, 'template intro marked');
  equal(hero.querySelector('.hero-copy a').href, new URL('work.html', baseUrl).href, 'hero CTA');
  equal(hero.querySelector('.hero-media') !== null, true, 'hero media element exists');
  equal(hero.querySelector('.hero-media__video').poster, new URL('assets/projects/how-it-ends/cover.png', baseUrl).href, 'poster remains available');
  equal(hero.querySelector('.hero-media__toggle').textContent, ui.heroPlay, 'localized playback control');
  equal(host.querySelectorAll('.featured-work .project-card').length, 3, 'first three cards only');
  equal(host.querySelectorAll('.featured-work .concept-disclosure').length, 3, 'disclosure on each featured card');
  equal(host.querySelector('.featured-work h2').textContent, ui.featuredWork, 'featured heading');
  equal(host.querySelector('.featured-work a[href$="about.html"]').textContent, ui.aboutLink, 'About action');
  equal(host.querySelector('.dark-band h2').textContent, ui.aboutPreviewTitle, 'About preview heading');
  equal(host.querySelector('.dark-band p').textContent, ui.aboutPreviewBody, 'About preview body');
  equal(hero.compareDocumentPosition(host.querySelector('.featured-work')) & Node.DOCUMENT_POSITION_FOLLOWING, Node.DOCUMENT_POSITION_FOLLOWING, 'hero precedes featured section');
});

test('home template renders the profile role instead of the unapproved default title', () => {
  const templateProfile = { ...profile, template: true, role: 'Approved role' };
  const host = document.createElement('div');
  host.append(createPage(document, { profile: templateProfile, projects: [], ui }, { kind: 'home' }, baseUrl));
  equal(host.querySelector('.hero-copy > p').textContent, templateProfile.role, 'approved profile role');
  equal(host.querySelector('.hero-copy').textContent.includes(ui.homeRole), false, 'default role is not shown');
});

test('home empty and failed content states show their messages and retries', () => {
  const empty = document.createElement('div');
  empty.append(createPage(document, { profile, projects: [], ui }, { kind: 'home' }, baseUrl));
  equal(empty.querySelector('.featured-work > p').textContent, ui.projectsEmpty, 'empty projects message');
  equal(empty.querySelector('.hero-media') !== null, true, 'hero media exists without project motif');

  const failed = document.createElement('div');
  failed.append(createPage(document, { profile: null, projects: null, ui }, { kind: 'home' }, baseUrl));
  equal([...failed.querySelectorAll('.hero-copy p')].some(node => node.textContent === ui.profileError), true, 'profile failure message');
  equal([...failed.querySelectorAll('.hero-copy a')].find(node => node.textContent === ui.reload).href, new URL('index.html', baseUrl).href, 'profile retry current page');
  equal(failed.querySelector('.featured-work > p').textContent, ui.projectsError, 'project failure message');
  equal(failed.querySelector('.featured-work a').href, new URL('index.html', baseUrl).href, 'project retry current page');
});

test('home profile failure uses each actual localized pending title without an unverified role claim', () => {
  for (const [locale, localizedUi] of [['en', englishUi], ['it', italianUi]]) {
    const host = document.createElement('div');
    host.append(createPage(document, { profile: null, projects: [], ui: localizedUi }, { kind: 'home' }, baseUrl, locale));
    equal(host.querySelector('.hero-copy > p').textContent, localizedUi.homeRole, `${locale} localized pending title`);
    equal(/game designer/i.test(host.querySelector('.hero-copy').textContent), false, `${locale} no unverified Game Designer claim`);
  }
});

try {
  for (const [name, fn] of tests) {
    fn();
    results.textContent += `\nPASS ${name}`;
  }
  results.textContent = results.textContent.replace('Running…', 'PASS');
} catch (error) {
  results.textContent = results.textContent.replace('Running…', 'FAIL') + `\nFAIL ${error.message}`;
  throw error;
}
