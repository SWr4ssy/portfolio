import { createPage } from '../../src/pages.mjs';
import { DEFAULT_UI } from '../../src/content.mjs';

const results = document.querySelector('#results');
const checks = [];
function check(condition, label) {
  if (!condition) throw new Error(label);
  checks.push(`PASS ${label}`);
}
const baseUrl = new URL('../../', import.meta.url);

function waitFor(test, label) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const poll = () => {
      try {
        if (test()) return resolve();
        if (Date.now() - started > 10000) return reject(new Error(`Timed out: ${label}`));
        setTimeout(poll, 50);
      } catch (error) { reject(error); }
    };
    poll();
  });
}

async function loadPage(path) {
  const frame = document.createElement('iframe');
  frame.src = new URL(path, baseUrl).href;
  document.body.append(frame);
  await waitFor(() => frame.contentDocument?.querySelector('.language-nav') && frame.contentDocument?.querySelector('main h1')?.textContent, `render ${path}`);
  return frame;
}

try {
  const home = await loadPage('index.html');
  const homeDoc = home.contentDocument;
  check(homeDoc.querySelector('main h1').textContent === 'Alessandro Ferrari', 'direct home page renders');
  check(homeDoc.querySelector('.site-nav a[href$="index.html"]')?.textContent === 'Alessandro Ferrari · Swr4ssy', 'approved site title renders');
  check(homeDoc.title.includes('Alessandro Ferrari · Swr4ssy'), 'home browser title uses approved branding');
  check(homeDoc.querySelector('.site-nav a[href$="index.html"]'), 'home navigation is present');
  check([...homeDoc.querySelectorAll('.language-nav img')].length === 2 && [...homeDoc.querySelectorAll('.language-nav img')].every(flag => flag.complete && flag.naturalWidth === 32), 'both language flags load');
  check(homeDoc.querySelector('a[href="mailto:alessandro.ferrari.gdu@gmail.com"]'), 'approved email contact renders');
  check(homeDoc.querySelector('a[href="tel:+393286796227"]')?.textContent.includes('3286796227'), 'approved phone contact renders');
  const workLink = homeDoc.querySelector('.home-hero a[href$="work.html"]');
  workLink.click();
  await waitFor(() => home.contentWindow.location.pathname.endsWith('/work.html') && home.contentDocument.querySelector('main h1')?.textContent === DEFAULT_UI.workTitle, 'navigate home to work');
  const workDoc = home.contentDocument;
  check(workDoc.querySelector('.site-nav a[aria-current="page"]')?.href === new URL('work.html', baseUrl).href, 'Work navigation is active after direct link navigation');
  check(workDoc.title.includes('Alessandro Ferrari · Swr4ssy'), 'Work browser title uses approved branding');
  const projects = [
    ['how-it-ends', 'How it Ends', 'https://swr4ssy.itch.io/how-it-hends'],
    ['star-race', 'Star Race', 'https://luca-oropallo.itch.io/star-race'],
    ['xenolith', 'Xenolith', 'https://lucabrunetti.itch.io/xenolith'],
  ];
  check(workDoc.querySelectorAll('.project-card').length === projects.length, 'all three released-game cards render');
  const contributions = {
    'how-it-ends': ['Team management', 'design and level-design documentation', 'C#', 'lighting and environment'],
    'star-race': ['power-up', 'track-obstacle', 'visual development', 'gameplay scene'],
    xenolith: ['Game design documentation', 'level design', 'initial portion'],
  };
  for (const [slug, title, destination] of projects) {
    const card = [...workDoc.querySelectorAll('.project-card')].find(item => item.querySelector('a[href*="project.html"]')?.href.endsWith(`slug=${slug}`));
    check(card?.textContent.includes(title), `${title} card renders`);
    check(card?.querySelector('.concept-disclosure') === null, `${title} is not disclosed as fictional`);
    check(Boolean(card), `${title} project card exists`);
  }
  check(!workDoc.querySelector('iframe'), 'work page has no external game embeds');
  for (const [slug, title, destination] of projects) {
    const frame = await loadPage(`project.html?slug=${slug}`);
    check(frame.contentDocument.querySelector('main h1')?.textContent === title, `${title} detail renders`);
    check(frame.contentDocument.querySelector(`a[href="${destination}"]`), `${title} has its approved external game destination`);
    const section = frame.contentDocument.querySelector('#contributions');
    check(section && contributions[slug].every(text => section.textContent.includes(text)), `${title} detail approved contributions render`);
    check(section && !section.textContent.toLowerCase().includes('pending') && !section.textContent.toLowerCase().includes('fictional'), `${title} contributions have no pending or fictional notice`);
    check(!frame.contentDocument.querySelector('iframe, #game'), `${title} has no playable inline game embed`);
    const videos = [...frame.contentDocument.querySelectorAll('#media video')];
    if (slug === 'how-it-ends') {
      const video = videos[0];
      check(videos.length === 1 && video?.getAttribute('src') === new URL('assets/projects/how-it-ends/gameplay-full.mp4', baseUrl).href, `${title} has its approved gameplay video asset`);
      check(video?.hasAttribute('controls') && video.hasAttribute('playsinline') && video.getAttribute('preload') === 'metadata' && !video.hasAttribute('autoplay') && !video.hasAttribute('loop'), `${title} gameplay video is controlled, inline, metadata-preloaded without eager full download, and does not autoplay or loop`);
    } else {
      check(videos.length === 0, `${title} has no video`);
    }
  }

  const detail = await loadPage('project.html?slug=how-it-ends');
  const detailDoc = detail.contentDocument;
  check(detailDoc.querySelector('main h1').textContent === 'How it Ends', 'direct released-game detail URL renders');
  check(detailDoc.querySelector('.site-nav a[aria-current="page"]')?.href === new URL('work.html', baseUrl).href, 'project detail marks Work active');
  check(detailDoc.querySelector('.concept-disclosure') === null && detailDoc.querySelector('.project-disclosure')?.textContent === DEFAULT_UI.releasedDisclosure, 'released-game detail has no fictional disclosure');
  check(detailDoc.querySelector('a[href="https://swr4ssy.itch.io/how-it-hends"]'), 'detail links to approved external game page');
  const images = [...detailDoc.querySelectorAll('#media img')];
  check(images.length === 1 && images.every(image => image.complete && image.naturalWidth > 0), 'How it Ends screenshot loads successfully');
  check(!detailDoc.querySelector('iframe, #game'), 'detail contains no playable inline game embed');
  const gameplayVideo = detailDoc.querySelector('#media video');
  check(detailDoc.querySelectorAll('#media video').length === 1 && gameplayVideo?.getAttribute('src') === new URL('assets/projects/how-it-ends/gameplay-full.mp4', baseUrl).href, 'How it Ends has exactly one approved gameplay video asset');
    check(gameplayVideo?.getAttribute('aria-label') === 'How it Ends — full gameplay (audio temporarily omitted)' && gameplayVideo.hasAttribute('controls') && gameplayVideo.hasAttribute('playsinline') && gameplayVideo.getAttribute('preload') === 'metadata' && !gameplayVideo.hasAttribute('autoplay') && !gameplayVideo.hasAttribute('loop'), 'How it Ends gameplay video has its label and metadata preload without eager full download or autoplay/loop');

  detailDoc.querySelector('.language-nav a[lang="it"]').click();
  await waitFor(() => detail.contentWindow.location.search.includes('lang=it') && detail.contentDocument.querySelector('#overview h2')?.textContent === 'Premessa', 'switch detail to Italian');
  check(detail.contentDocument.documentElement.lang === 'it', 'Italian project sets document language');
  check(detail.contentDocument.querySelector('.language-nav a[lang="it"][aria-current="true"]'), 'Italian flag indicates selected language');
  check(detail.contentDocument.querySelector('#overview p').textContent.length > 0, 'project description is available in Italian');
  const italianVideo = detail.contentDocument.querySelector('#media video');
  check(detail.contentDocument.querySelectorAll('#media video').length === 1 && italianVideo?.getAttribute('src') === new URL('assets/projects/how-it-ends/gameplay-full.mp4', baseUrl).href, 'Italian detail preserves the gameplay video source');
  check(italianVideo?.getAttribute('aria-label') === 'How it Ends — gameplay completo (audio temporaneamente omesso)', 'Italian detail uses the localized gameplay video label');
  check(detail.contentDocument.querySelector('.site-nav a[href*="work.html"]')?.href.endsWith('work.html?lang=it'), 'project navigation preserves Italian');
  detail.contentDocument.querySelector('.site-nav a[href*="work.html"]').click();
  await waitFor(() => detail.contentWindow.location.pathname.endsWith('/work.html') && detail.contentDocument.querySelector('main h1')?.textContent === 'Progetti', 'Italian Work page');
  check(detail.contentDocument.querySelector('.project-card p')?.textContent.length > 0, 'work summaries are available in Italian');
  detail.contentDocument.querySelector('.language-nav a[lang="en"]').click();
  await waitFor(() => detail.contentDocument.querySelector('main h1')?.textContent === DEFAULT_UI.workTitle && detail.contentDocument.documentElement.lang === 'en', 'switch work back to English');
  check(detail.contentWindow.location.search === '', 'English switch returns to default URL');

  const unknown = await loadPage('project.html?slug=unknown');
  check(unknown.contentDocument.querySelector('main h1').textContent === DEFAULT_UI.notFound, 'unknown project slug shows not-found state');
  const about = await loadPage('about.html');
  const aboutDoc = about.contentDocument;
  await waitFor(() => aboutDoc.querySelector('#about p')?.textContent.includes('AIV'), 'approved About biography');
  check(aboutDoc.querySelector('main h1').textContent === 'About Alessandro Ferrari', 'direct About page renders');
  check(aboutDoc.querySelector('#about').textContent.includes('diploma') && aboutDoc.querySelector('#about').textContent.includes('C#'), 'approved About biography renders');
  check(aboutDoc.querySelector('#skills').textContent.includes('Game design') && aboutDoc.querySelector('#skills').textContent.includes('C#'), 'approved skills render');
  check(aboutDoc.querySelectorAll('#contact').length === 1 && aboutDoc.querySelector('#contact').tagName === 'FOOTER', 'About contact target is the single footer');
  check(aboutDoc.querySelectorAll('main .contact-list').length === 0, 'About main has no duplicate contacts');
  check(aboutDoc.querySelectorAll('#contact h2').length === 1, 'one displayed contact heading');
  check(aboutDoc.querySelectorAll('#contact a').length === 2 && aboutDoc.querySelector('#contact a[href="mailto:alessandro.ferrari.gdu@gmail.com"]'), 'approved email link renders once');
  check(aboutDoc.querySelector('#contact a[href="tel:+393286796227"]')?.textContent.includes('3286796227'), 'approved phone label renders');
  aboutDoc.querySelector('.site-nav a[href$="about.html#contact"]').click();
  await waitFor(() => about.contentWindow.location.hash === '#contact', 'navigate to footer contact');
  const italianAbout = await loadPage('about.html?lang=it');
  await waitFor(() => italianAbout.contentDocument.querySelector('#about p')?.textContent.includes('diplomat'), 'Italian approved About biography');
  check(italianAbout.contentDocument.querySelector('main h1')?.textContent === 'Chi sono Alessandro Ferrari', 'direct Italian About page renders');
  check(italianAbout.contentDocument.querySelectorAll('#contact').length === 1 && italianAbout.contentDocument.querySelector('#contact').tagName === 'FOOTER', 'Italian contact target is the single footer');
  check(italianAbout.contentDocument.querySelectorAll('#contact h2').length === 1 && italianAbout.contentDocument.querySelector('#contact h2')?.textContent === 'Contatti', 'Italian contact heading renders once');
  check(italianAbout.contentDocument.querySelector('#about').textContent.includes('diplomat') && italianAbout.contentDocument.querySelector('#about').textContent.includes('C#'), 'Italian approved biography renders');
  check(italianAbout.contentDocument.querySelector('#skills').textContent.includes('Game design'), 'Italian approved skills render');
  check(italianAbout.contentDocument.querySelectorAll('#contact a').length === 2 && italianAbout.contentDocument.querySelector('#contact a[href="mailto:alessandro.ferrari.gdu@gmail.com"]') && italianAbout.contentDocument.querySelector('#contact a[href="tel:+393286796227"]'), 'Italian approved contacts render once');
  for (const [name, frame] of [['Work', home], ['English About', about], ['Italian About', italianAbout], ['Italian Work', detail]]) {
    const doc = frame.contentDocument;
    const width = doc.documentElement.clientWidth;
    check(doc.querySelector('main').getBoundingClientRect().width === width, `${name} fills the available screen width`);
    check(doc.documentElement.scrollWidth <= width + 1, `${name} has no horizontal overflow`);
  }

  // Isolated renderer fixtures keep state and hostile-text coverage independent of fetched content.
  const hostile = '<img src=x onerror=alert(1)>';
  const site = {
    profile: { template: false, name: hostile, intro: 'Intro', about: ['About'], skills: [], links: [] },
    projects: [
      { slug: 'demo', template: false, title: 'Demo', overview: ['Overview'], interaction: [], rationale: [], media: [], gameUrl: null },
      { slug: 'failed', template: false, title: 'Failed media', overview: ['Overview'], interaction: [], rationale: [], media: [{ kind: 'image', src: 'assets/fail.jpg', alt: 'Failure', width: 2, height: 1 }], gameUrl: null },
    ], ui: DEFAULT_UI,
  };
  const fixture = createPage(document, site, { kind: 'home' }, baseUrl.href);
  check(fixture.querySelector('main h1').textContent === hostile && !fixture.querySelector('main img[src="x"]'), 'authored hostile text remains literal');
  check([...fixture.querySelectorAll('a')].some(link => link.href.endsWith('project.html?slug=demo')), 'fixture links to project detail');
  const detailFixture = createPage(document, site, { kind: 'project', slug: 'demo' }, baseUrl.href);
  check(detailFixture.querySelector('main h1').textContent === 'Demo', 'fixture project detail renders');
  check(detailFixture.querySelector('#media').textContent.includes(DEFAULT_UI.noMedia), 'fixture no-media state renders');
  check([...detailFixture.querySelectorAll('a')].some(link => link.href.endsWith('work.html')), 'fixture detail provides Back to Work navigation');
  const failed = createPage(document, site, { kind: 'project', slug: 'failed' }, baseUrl.href);
  failed.querySelector('#media img').dispatchEvent(new Event('error'));
  check(failed.querySelector('.media-status').textContent.includes(DEFAULT_UI.mediaError), 'fixture failed-media state renders');
  check(createPage(document, site, { kind: 'project', slug: 'missing' }, baseUrl.href).querySelector('main h1').textContent === DEFAULT_UI.notFound, 'fixture invalid slug renders not-found');
  const errors = createPage(document, { profile: null, projects: null, ui: DEFAULT_UI }, { kind: 'home' }, baseUrl.href);
  check(errors.querySelector('.hero-copy').textContent.includes(DEFAULT_UI.profileError), 'profile load error is independent');
  check(errors.querySelector('.featured-work').textContent.includes(DEFAULT_UI.projectsError), 'projects load error is independent');
  const empty = createPage(document, { ...site, projects: [] }, { kind: 'work' }, baseUrl.href);
  check(empty.querySelector('main > p:nth-of-type(2)').textContent === DEFAULT_UI.projectsEmpty, 'empty projects fixture remains distinct from load failure');
  check(!createPage(document, { ...site, projects: [{ ...site.projects[0], media: [], gameUrl: null }] }, { kind: 'project', slug: 'demo' }, baseUrl.href).querySelector('main iframe, main video, main img'), 'fixture without media and game creates no media elements');
  results.textContent = `PASS\n${checks.join('\n')}`;
} catch (error) {
  results.textContent = `FAIL\n${checks.join('\n')}\nFAIL ${error.message}`;
  throw error;
}
