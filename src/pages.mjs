import { createMedia } from './media.mjs';
import { pageUrl } from './urls.mjs';
import { createHeroMedia } from './hero-media.mjs?v=restyle-16';

function el(doc, tag, text, className) {
  const node = doc.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(doc, href, text, className) {
  const node = el(doc, 'a', text, className);
  node.href = href;
  if (/^https:\/\//i.test(href) && !href.startsWith(doc.location?.origin ?? '\0')) {
    node.target = '_blank';
    node.rel = 'noopener noreferrer';
  }
  return node;
}

function button(doc, href, text, variant = 'primary') {
  const node = link(doc, href, text, `btn btn--${variant}`);
  return node;
}

function arrowLink(doc, href, text, className = 'arrow-link') {
  const node = link(doc, href, undefined, className);
  node.append(el(doc, 'span', text), el(doc, 'span', '→', 'arrow-link__icon'));
  node.lastChild.setAttribute('aria-hidden', 'true');
  return node;
}

function eyebrow(doc, text) { return el(doc, 'p', text, 'eyebrow'); }

function badge(doc, ui) { return el(doc, 'span', ui.templateBadge, 'template-badge'); }

function replaceOnImageError(doc, image, ui) {
  image.addEventListener('error', () => {
    const parent = image.parentNode;
    if (!parent) return;
    const fallback = el(doc, 'div', ui.mediaError + (image.alt ? ` ${image.alt}` : ''), 'media-fallback');
    parent.replaceChild(fallback, image);
  });
}

function section(doc, id, title, className) {
  const node = el(doc, 'section', undefined, className);
  if (id) { node.id = id; node.setAttribute('tabindex', '-1'); }
  if (title) node.append(el(doc, 'h2', title));
  return node;
}

function sectionHead(doc, kicker, title, intro, action) {
  const head = el(doc, 'div', undefined, 'section-head');
  const text = el(doc, 'div');
  if (kicker) text.append(eyebrow(doc, kicker));
  text.append(el(doc, 'h2', title));
  if (intro) text.append(el(doc, 'p', intro, 'lede'));
  head.append(text);
  if (action) head.append(action);
  return head;
}

function paragraphList(doc, parent, values) {
  for (const value of values) parent.append(el(doc, 'p', value));
}

function tagList(doc, tags, className = 'tag-list') {
  const list = el(doc, 'ul', undefined, className);
  for (const tag of tags) list.append(el(doc, 'li', tag, 'tag'));
  return list;
}

function formatDate(value, locale, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'it-IT', { ...options, timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
}

function statusPill(doc, text) {
  const pill = el(doc, 'span', undefined, 'status-pill');
  pill.append(el(doc, 'span', undefined, 'status-pill__dot'), el(doc, 'span', text));
  return pill;
}

function devlogProject(projects) {
  return Array.isArray(projects) ? projects.find(project => project.classification === 'in-development' && project.devlog?.length) ?? null : null;
}

function devlogGallery(doc, items, ui, baseUrl) {
  const gallery = el(doc, 'div', undefined, 'devlog-entry__media');
  for (const media of items) gallery.append(createMedia(doc, media, ui, baseUrl));
  return gallery;
}

// Chiuso di default: il contenuto viene creato solo quando il visitatore lo apre.
function spoilerBlock(doc, spoiler, ui, baseUrl) {
  const details = el(doc, 'details', undefined, 'spoiler');
  const summary = el(doc, 'summary', undefined, 'spoiler__summary');
  summary.append(el(doc, 'strong', spoiler.title, 'spoiler__title'), el(doc, 'span', spoiler.warning, 'spoiler__warning'));
  details.append(summary);
  details.addEventListener('toggle', () => {
    const content = el(doc, 'div', undefined, 'spoiler__content');
    paragraphList(doc, content, spoiler.body);
    const gallery = devlogGallery(doc, spoiler.media, ui, baseUrl);
    spoiler.media.forEach((media, index) => {
      if (media.kind !== 'image') return;
      const zoom = el(doc, 'a', undefined, 'spoiler__zoom');
      zoom.href = new URL(media.src, baseUrl).href;
      zoom.target = '_blank';
      zoom.rel = 'noopener';
      zoom.setAttribute('aria-label', media.caption ?? media.alt);
      gallery.children[index].querySelector('.media-viewport').append(zoom);
    });
    content.append(gallery);
    details.append(content);
  }, { once: true });
  return details;
}

function devlogSection(doc, project, ui, baseUrl, locale) {
  const block = section(doc, 'devlog', ui.devlogTitle, 'detail-section devlog');
  block.append(el(doc, 'p', ui.devlogIntro, 'devlog__intro'));
  const list = el(doc, 'ol', undefined, 'devlog__list');
  project.devlog.forEach((entry, index) => {
    const item = el(doc, 'li', undefined, 'devlog-entry');
    item.id = `log-${entry.date}`;
    const meta = el(doc, 'div', undefined, 'devlog-entry__meta');
    const time = el(doc, 'time', formatDate(entry.date, locale));
    time.dateTime = entry.date;
    meta.append(el(doc, 'span', `${ui.devlogEntry} ${String(project.devlog.length - index).padStart(2, '0')}`, 'devlog-entry__number'), time);
    item.append(meta, el(doc, 'h3', entry.title));
    paragraphList(doc, item, entry.body);
    if (entry.media.length) item.append(devlogGallery(doc, entry.media, ui, baseUrl));
    if (entry.spoiler) item.append(spoilerBlock(doc, entry.spoiler, ui, baseUrl));
    list.append(item);
  });
  block.append(list);
  return block;
}

function devlogSpotlight(doc, project, ui, baseUrl, locale) {
  const href = pageUrl('project', project.slug, baseUrl, locale);
  const latest = project.devlog[0];
  const block = el(doc, 'section', undefined, 'spotlight');
  const cover = coverImage(doc, project, ui, baseUrl, false, true);
  if (cover) { cover.classList.add('spotlight__bg'); if (cover.tagName === 'IMG') cover.alt = ''; block.append(cover); }
  else block.append(el(doc, 'span', project.title, 'spotlight__watermark'));
  const copy = el(doc, 'div', undefined, 'spotlight__copy');
  const kicker = el(doc, 'div', undefined, 'spotlight__kicker');
  kicker.append(statusPill(doc, project.status ?? ui.inDevelopmentTitle), el(doc, 'span', ui.inDevelopmentTitle, 'eyebrow'));
  copy.append(kicker, el(doc, 'h2', project.title), el(doc, 'p', project.summary, 'lede'));
  const count = el(doc, 'p', undefined, 'spotlight__count');
  count.append(el(doc, 'strong', String(project.devlog.length).padStart(2, '0')), el(doc, 'span', ui.devlogCount));
  copy.append(count);
  const actions = el(doc, 'div', undefined, 'actions');
  actions.append(button(doc, `${href}#devlog`, ui.devlogRead), button(doc, href, ui.viewProject, 'ghost'));
  copy.append(actions);
  const card = link(doc, `${href}#log-${latest.date}`, undefined, 'spotlight__latest');
  const time = el(doc, 'time', formatDate(latest.date, locale));
  time.dateTime = latest.date;
  card.append(el(doc, 'span', ui.devlogLatest, 'eyebrow'), time, el(doc, 'strong', latest.title), el(doc, 'span', latest.body[0], 'spotlight__excerpt'), el(doc, 'span', `${ui.devlogRead} →`, 'arrow-link'));
  block.append(copy, card);
  return block;
}

function coverImage(doc, project, ui, baseUrl, eager = false, usePreview = false) {
  const item = project.media?.find(entry => entry.kind === 'image');
  if (!item || (usePreview && project.preview)) {
    const clip = usePreview && project.preview ? { src: project.preview } : project.media?.find(entry => entry.kind === 'video');
    if (!clip) return null;
    const video = el(doc, 'video');
    video.setAttribute('aria-hidden', 'true');
    video.muted = true;
    video.loop = true;
    video.setAttribute('muted', '');
    video.setAttribute('loop', '');
    if (!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      video.setAttribute('autoplay', '');
      video.autoplay = true;
      video.addEventListener('loadeddata', () => { video.play?.()?.catch?.(() => {}); }, { once: true });
    }
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    if (item) video.poster = new URL(item.src, baseUrl).href;
    video.src = new URL(clip.src, baseUrl).href;
    return video;
  }
  const image = el(doc, 'img');
  image.alt = item.alt;
  image.width = item.width;
  image.height = item.height;
  image.decoding = 'async';
  if (!eager) image.loading = 'lazy';
  replaceOnImageError(doc, image, ui);
  image.src = new URL(item.src, baseUrl).href;
  return image;
}

function gameLink(doc, project, ui, variant = 'primary') {
  if (project.classification !== 'released-game' || !project.gameUrl) return null;
  const anchor = button(doc, project.gameUrl, project.slug === 'star-race' ? ui.playOnItch : ui.downloadOnItch, variant);
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return anchor;
}

function brand(doc, ui, profile, href) {
  const anchor = link(doc, href, undefined, 'brand');
  anchor.setAttribute('aria-label', ui.siteTitle);
  const initials = (profile?.name ?? 'AF').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  const mark = el(doc, 'span', initials, 'brand__mark');
  mark.setAttribute('aria-hidden', 'true');
  const text = el(doc, 'span', undefined, 'brand__text');
  text.append(el(doc, 'span', profile?.name ?? ui.siteTitle, 'brand__name'));
  if (profile?.nickname) text.append(el(doc, 'span', profile.nickname, 'brand__nick'));
  anchor.append(mark, text);
  return anchor;
}

function makeShell(doc, ui, profile, route, baseUrl, locale, hash, projects = null) {
  const fragment = doc.createDocumentFragment();
  const skip = link(doc, '#main-content', ui.skip);
  skip.className = 'skip-link';
  fragment.append(skip);

  const header = el(doc, 'header', undefined, 'site-header');
  const inner = el(doc, 'div', undefined, 'site-header__inner');
  inner.append(brand(doc, ui, profile, pageUrl('home', null, baseUrl, locale)));
  const nav = el(doc, 'nav', undefined, 'site-nav');
  nav.setAttribute('aria-label', ui.siteTitle);
  const diary = devlogProject(projects);
  const activePage = route?.kind === 'project' ? (diary && route.slug === diary.slug ? 'devlog' : 'work') : route?.kind;
  const navItems = [['work', pageUrl('work', null, baseUrl, locale), ui.navWork]];
  if (diary) navItems.push(['devlog', `${pageUrl('project', diary.slug, baseUrl, locale)}#devlog`, ui.navDevlog]);
  navItems.push(['about', pageUrl('about', null, baseUrl, locale), ui.aboutTitle]);
  for (const [page, href, label] of navItems) {
    const anchor = link(doc, href, label);
    if (activePage === page) anchor.setAttribute('aria-current', 'page');
    nav.append(anchor);
  }
  nav.append(link(doc, '#contact', ui.contact, 'site-nav__cta'));
  inner.append(nav);

  const languages = el(doc, 'nav', undefined, 'language-nav');
  languages.setAttribute('aria-label', ui.languageLabel);
  for (const [code, name] of [['it', 'Italiano'], ['en', 'English']]) {
    const destination = route?.kind === 'project' ? 'project' : ['home', 'work', 'about'].includes(route?.kind) ? route.kind : 'home';
    const url = new URL(pageUrl(destination, destination === 'project' ? route.slug : null, baseUrl, code));
    if (destination === 'about' && ['#about', '#skills', '#contact'].includes(hash)) url.hash = hash;
    const anchor = link(doc, url.href);
    anchor.setAttribute('aria-label', name);
    anchor.title = name;
    anchor.lang = code;
    anchor.hreflang = code;
    const flag = el(doc, 'img');
    flag.src = new URL(`assets/flags/${code}.svg`, baseUrl).href;
    flag.alt = '';
    flag.width = 32;
    flag.height = 24;
    anchor.append(flag, el(doc, 'span', code.toUpperCase()));
    if (locale === code) anchor.setAttribute('aria-current', 'true');
    languages.append(anchor);
  }
  inner.append(languages);
  header.append(inner);
  fragment.append(header);

  const main = el(doc, 'main', undefined, 'site-main');
  main.id = 'main-content';
  main.setAttribute('tabindex', '-1');
  fragment.append(main);
  fragment.append(footer(doc, ui, profile, baseUrl, locale));
  return { fragment, main };
}

function contactCards(doc, links, ui) {
  const list = el(doc, 'ul', undefined, 'contact-list');
  for (const item of links) {
    const kind = item.url.startsWith('mailto:') ? 'Email' : item.url.startsWith('tel:') ? (ui.callMe ?? 'Tel') : 'Web';
    const anchor = link(doc, item.url, undefined, 'contact-card');
    anchor.append(el(doc, 'span', kind, 'contact-card__kind'), el(doc, 'span', item.label, 'contact-card__value'));
    const entry = el(doc, 'li');
    entry.append(anchor);
    list.append(entry);
  }
  return list;
}

function footer(doc, ui, profile, baseUrl, locale) {
  const node = el(doc, 'footer', undefined, 'site-footer');
  node.id = 'contact';
  const inner = el(doc, 'div', undefined, 'site-footer__inner');
  const intro = el(doc, 'div', undefined, 'site-footer__intro');
  intro.append(eyebrow(doc, ui.contact), el(doc, 'h2', ui.ctaTitle), el(doc, 'p', ui.ctaBody, 'lede'));
  const email = profile?.links?.find(item => item.url.startsWith('mailto:'));
  if (email) intro.append(button(doc, email.url, ui.writeMe));
  inner.append(intro);
  if (!profile || !profile.links || profile.links.length === 0) inner.append(el(doc, 'p', ui.contactPending));
  else inner.append(contactCards(doc, profile.links, ui));
  node.append(inner);
  const bottom = el(doc, 'div', undefined, 'site-footer__bottom');
  bottom.append(el(doc, 'p', `© ${new Date().getFullYear()} ${profile?.name ?? ui.siteTitle} · ${ui.footerNote}`));
  bottom.append(arrowLink(doc, pageUrl('work', null, baseUrl, locale), ui.allProjects));
  node.append(bottom);
  return node;
}

function projectCard(doc, project, ui, baseUrl, locale, index) {
  const href = pageUrl('project', project.slug, baseUrl, locale);
  const card = el(doc, 'article', undefined, 'project-card');
  const media = link(doc, href, undefined, 'project-card__media');
  media.setAttribute('tabindex', '-1');
  media.setAttribute('aria-hidden', 'true');
  const image = coverImage(doc, project, ui, baseUrl, false, true);
  if (image) media.append(image);
  media.append(el(doc, 'span', String(index + 1).padStart(2, '0'), 'project-card__index'));
  card.append(media);

  const body = el(doc, 'div', undefined, 'project-card__body');
  if (project.tags?.length) body.append(tagList(doc, project.tags));
  const title = el(doc, 'h3');
  title.append(link(doc, href, project.title, 'project-card__title'));
  body.append(title);
  if (project.template) body.append(badge(doc, ui));
  body.append(el(doc, 'p', project.summary ?? project.overview?.[0] ?? ''));
  if (project.role) {
    const role = el(doc, 'p', undefined, 'project-card__role');
    role.append(el(doc, 'span', ui.myRole), el(doc, 'strong', project.role));
    body.append(role);
  }
  if (project.classification === 'fictional-concept') body.append(el(doc, 'p', ui.cardDisclosure, 'concept-disclosure'));
  body.append(arrowLink(doc, href, ui.viewProject));
  card.append(body);
  return card;
}

function retry(doc, main, ui, route, baseUrl, locale) {
  const kind = route?.kind === 'project' ? 'project' : route?.kind === 'about' ? 'about' : route?.kind === 'work' ? 'work' : 'home';
  main.append(link(doc, pageUrl(kind, kind === 'project' ? route.slug : null, baseUrl, locale), ui.reload));
}

function pageHeader(doc, kicker, title, intro) {
  const head = el(doc, 'header', undefined, 'page-header');
  if (kicker) head.append(eyebrow(doc, kicker));
  head.append(el(doc, 'h1', title));
  if (intro) head.append(el(doc, 'p', intro, 'lede'));
  return head;
}

function factsList(doc, facts) {
  const list = el(doc, 'dl', undefined, 'facts');
  for (const fact of facts) {
    const row = el(doc, 'div', undefined, 'facts__row');
    row.append(el(doc, 'dt', fact.label), el(doc, 'dd', fact.value));
    list.append(row);
  }
  return list;
}

function projectPage(doc, main, site, route, baseUrl, locale) {
  const { projects, ui } = site;
  const back = () => arrowLink(doc, pageUrl('work', null, baseUrl, locale), ui.back, 'arrow-link arrow-link--back');
  if (projects === null) {
    main.append(el(doc, 'h1', ui.projectsError));
    retry(doc, main, ui, route, baseUrl, locale);
    return;
  }
  const index = Array.isArray(projects) ? projects.findIndex(item => item.slug === route.slug) : -1;
  const project = index >= 0 ? projects[index] : null;
  if (!project) {
    main.append(pageHeader(doc, null, ui.notFound, ui.notFoundBody), back());
    return;
  }

  const hero = el(doc, 'header', undefined, 'project-hero');
  hero.append(back());
  if (project.status) hero.append(statusPill(doc, project.status));
  if (project.tags?.length) hero.append(tagList(doc, project.tags));
  hero.append(el(doc, 'h1', project.title));
  hero.append(el(doc, 'p', project.summary, 'lede'));
  const heroActions = el(doc, 'div', undefined, 'actions');
  const play = gameLink(doc, project, ui);
  if (play) heroActions.append(play);
  if (project.devlog?.length) heroActions.append(button(doc, '#devlog', ui.devlogRead));
  heroActions.append(button(doc, '#contributions', ui.contributions, 'ghost'));
  hero.append(heroActions);
  main.append(hero);

  const cover = coverImage(doc, project, ui, baseUrl, true);
  if (cover && cover.tagName === 'IMG') {
    const frame = el(doc, 'div', undefined, 'project-cover');
    frame.append(cover);
    main.append(frame);
  }

  const detail = el(doc, 'article', undefined, 'project-detail');
  const content = el(doc, 'div', undefined, 'project-detail__content');
  const fictional = project.classification === 'fictional-concept';
  if (fictional) content.append(el(doc, 'p', ui.conceptDisclosure, 'concept-disclosure'));
  if (project.template) content.append(badge(doc, ui));

  const overview = section(doc, 'overview', ui.overview, 'detail-section');
  paragraphList(doc, overview, project.overview);
  content.append(overview);
  if (project.devlog?.length) content.append(devlogSection(doc, project, ui, baseUrl, locale));
  if (project.interaction?.length) {
    const interaction = section(doc, 'interaction', ui.interaction, 'detail-section');
    paragraphList(doc, interaction, project.interaction);
    content.append(interaction);
  }
  if (project.rationale?.length) {
    const rationale = section(doc, 'rationale', ui.rationale, 'detail-section');
    paragraphList(doc, rationale, project.rationale);
    content.append(rationale);
  }
  const contributions = section(doc, 'contributions', ui.contributions, 'detail-section');
  if (fictional) contributions.append(el(doc, 'p', ui.contributionsDisclosure));
  if (project.contributions?.length) {
    const list = el(doc, 'ul', undefined, 'check-list');
    for (const item of project.contributions) list.append(el(doc, 'li', item));
    contributions.append(list);
  } else contributions.append(el(doc, 'p', ui.contributionsPending));
  content.append(contributions);

  const gallery = project.media?.filter((item, position) => !(item.kind === 'image' && position === project.media.findIndex(entry => entry.kind === 'image'))) ?? [];
  const media = section(doc, 'media', ui.gallery, 'detail-section');
  if (!project.media?.length) media.append(el(doc, 'p', ui.noMedia));
  else for (const item of gallery) media.append(createMedia(doc, item, ui, baseUrl));
  if (gallery.length || !project.media?.length) content.append(media);
  detail.append(content);

  const aside = el(doc, 'aside', undefined, 'project-aside');
  const card = el(doc, 'div', undefined, 'aside-card');
  card.append(el(doc, 'h2', ui.projectFacts, 'aside-card__title'));
  if (project.facts?.length) card.append(factsList(doc, project.facts));
  else if (project.role) card.append(factsList(doc, [{ label: ui.myRole, value: project.role }]));
  if (project.devlog?.length) {
    card.append(factsList(doc, [{ label: ui.devlogLatest, value: formatDate(project.devlog[0].date, locale) }, { label: ui.devlogTitle, value: `${project.devlog.length} ${ui.devlogCount}` }]));
    const read = button(doc, '#devlog', ui.devlogRead, 'ghost'); read.classList.add('btn--block'); card.append(read);
  }
  const asidePlay = gameLink(doc, project, ui);
  if (asidePlay) { asidePlay.classList.add('btn--block'); card.append(asidePlay); }
  aside.append(card);
  detail.append(aside);
  main.append(detail);

  if (projects.length > 1) {
    const next = projects[(index + 1) % projects.length];
    const nav = link(doc, pageUrl('project', next.slug, baseUrl, locale), undefined, 'next-project');
    const text = el(doc, 'div');
    text.append(el(doc, 'span', ui.nextProject, 'eyebrow'), el(doc, 'span', next.title, 'next-project__title'));
    nav.append(text, el(doc, 'span', '→', 'next-project__arrow'));
    const nextImage = coverImage(doc, next, ui, baseUrl);
    if (nextImage?.tagName === 'IMG') { nextImage.alt = ''; nextImage.className = 'next-project__bg'; nav.prepend(nextImage); }
    main.append(nav);
  }
}

function workPage(doc, main, site, baseUrl, locale) {
  const { projects, ui } = site;
  main.append(pageHeader(doc, ui.heroEyebrow, ui.workTitle, ui.workIntro));
  if (projects === null) {
    main.append(el(doc, 'p', ui.projectsError));
    retry(doc, main, ui, { kind: 'work' }, baseUrl, locale);
    return;
  }
  if (projects.length === 0) { main.append(el(doc, 'p', ui.projectsEmpty)); return; }
  const groups = [
    [ui.inDevelopmentTitle, ui.inDevelopmentIntro, projects.filter(project => project.classification === 'in-development')],
    [ui.gamesTitle, null, projects.filter(project => ['released-game', 'fictional-concept'].includes(project.classification))],
    [ui.levelsTitle, ui.levelsIntro, projects.filter(project => project.classification === 'level-design')],
  ].filter(group => group[2].length);
  for (const [groupTitle, groupIntro, items] of groups) {
  const group = el(doc, 'section', undefined, 'work-group');
  if (groupTitle === ui.levelsTitle) group.id = 'levels';
  if (groupTitle === ui.inDevelopmentTitle) group.id = 'in-progress';
  if (groups.length > 1) group.append(sectionHead(doc, null, groupTitle, groupIntro));
  const list = el(doc, 'div', undefined, 'work-list');
  items.forEach((project, index) => {
    const href = pageUrl('project', project.slug, baseUrl, locale);
    const row = el(doc, 'article', undefined, 'work-row');
    const media = link(doc, href, undefined, 'work-row__media');
    media.setAttribute('tabindex', '-1');
    media.setAttribute('aria-hidden', 'true');
    const image = coverImage(doc, project, ui, baseUrl, index === 0, true);
    if (image) media.append(image);
    row.append(media);
    const body = el(doc, 'div', undefined, 'work-row__body');
    body.append(el(doc, 'span', String(index + 1).padStart(2, '0'), 'work-row__index'));
    if (project.tags?.length) body.append(tagList(doc, project.tags));
    const title = el(doc, 'h2');
    title.append(link(doc, href, project.title, 'work-row__title'));
    body.append(title, el(doc, 'p', project.summary, 'lede'));
    if (project.facts?.length) body.append(factsList(doc, project.facts.slice(0, 3)));
    const actions = el(doc, 'div', undefined, 'actions');
    actions.append(button(doc, href, ui.viewProject, 'primary'));
    const play = gameLink(doc, project, ui, 'ghost');
    if (play) actions.append(play);
    body.append(actions);
    row.append(body);
    list.append(row);
  });
  group.append(list);
  main.append(group);
  }
}

function aboutPage(doc, main, site, route, baseUrl, locale) {
  const { profile, ui } = site;
  main.append(pageHeader(doc, ui.aboutTitle, profile?.name ?? ui.aboutTitle, profile?.role));
  if (!profile) {
    main.append(el(doc, 'p', ui.profileError));
    retry(doc, main, ui, route, baseUrl, locale);
    return;
  }
  const layout = el(doc, 'div', undefined, 'about-layout');
  const copy = el(doc, 'div', undefined, 'about-copy');
  const biography = section(doc, 'about', ui.about, 'detail-section');
  if (profile.template) biography.append(badge(doc, ui), el(doc, 'p', ui.bioPending));
  paragraphList(doc, biography, profile.about ?? []);
  copy.append(biography);

  if (profile.education?.length) {
    const education = section(doc, 'education', ui.educationTitle, 'detail-section');
    const timeline = el(doc, 'ol', undefined, 'timeline');
    for (const item of profile.education) {
      const entry = el(doc, 'li', undefined, 'timeline__item');
      entry.append(el(doc, 'span', item.place, 'timeline__place'), el(doc, 'h3', item.title), el(doc, 'p', item.detail));
      timeline.append(entry);
    }
    education.append(timeline);
    copy.append(education);
  }

  const skills = section(doc, 'skills', ui.skills, 'detail-section');
  if (profile.skills?.length) skills.append(tagList(doc, profile.skills, 'tag-list tag-list--large'));
  else skills.append(el(doc, 'p', ui.skillsPending));
  copy.append(skills);
  layout.append(copy);

  const aside = el(doc, 'aside', undefined, 'about-art');
  const card = el(doc, 'div', undefined, 'profile-card');
  const initials = (profile.name ?? 'AF').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  const avatar = el(doc, 'div', initials, 'profile-card__avatar');
  avatar.setAttribute('aria-hidden', 'true');
  card.append(avatar, el(doc, 'p', profile.name, 'profile-card__name'), el(doc, 'p', `${profile.role} · ${profile.nickname}`, 'profile-card__role'));
  if (profile.highlights?.length) card.append(stats(doc, profile.highlights, 'stats stats--compact'));
  const email = profile.links?.find(item => item.url.startsWith('mailto:'));
  if (email) { const cta = button(doc, email.url, ui.writeMe); cta.classList.add('btn--block'); card.append(cta); }
  aside.append(card);
  layout.append(aside);
  main.append(layout);

  if (profile.disciplines?.length) main.append(disciplines(doc, profile, ui));
}

function stats(doc, items, className = 'stats') {
  const list = el(doc, 'dl', undefined, className);
  for (const item of items) {
    const row = el(doc, 'div', undefined, 'stats__item');
    row.append(el(doc, 'dt', item.value, 'stats__value'), el(doc, 'dd', item.label, 'stats__label'));
    list.append(row);
  }
  return list;
}

function disciplines(doc, profile, ui) {
  const block = section(doc, null, null, 'disciplines');
  block.append(sectionHead(doc, ui.skills, ui.disciplinesTitle, ui.disciplinesIntro));
  const grid = el(doc, 'ul', undefined, 'discipline-grid');
  profile.disciplines.forEach((item, index) => {
    const card = el(doc, 'li', undefined, 'discipline-card');
    card.append(el(doc, 'span', String(index + 1).padStart(2, '0'), 'discipline-card__index'), el(doc, 'h3', item.title), el(doc, 'p', item.body));
    grid.append(card);
  });
  block.append(grid);
  return block;
}

function homePage(doc, main, site, route, baseUrl, locale) {
  const { profile, projects, ui } = site;
  const hero = el(doc, 'section', undefined, 'home-hero');
  const copy = el(doc, 'div', undefined, 'hero-copy');
  const kicker = eyebrow(doc, `${profile?.role || ui.homeRole}${profile?.nickname ? ` · ${profile.nickname}` : ''}`);
  copy.append(kicker);
  copy.append(el(doc, 'h1', profile?.name || ui.siteTitle));
  if (profile) {
    if (profile.template) copy.append(badge(doc, ui));
    copy.append(el(doc, 'p', profile.intro, 'lede'));
  } else {
    copy.append(el(doc, 'p', ui.profileError));
    retry(doc, copy, ui, route, baseUrl, locale);
  }
  const actions = el(doc, 'div', undefined, 'actions');
  actions.append(button(doc, pageUrl('work', null, baseUrl, locale), ui.exploreWork), button(doc, '#contact', ui.contactMe, 'ghost'));
  copy.append(actions);
  hero.append(copy);
  hero.append(createHeroMedia(doc, ui, baseUrl).element);
  const reelItems = Array.isArray(projects) ? projects.filter(project => project.media?.some(entry => entry.kind === 'image')) : [];
  if (reelItems.length) {
    const reel = el(doc, 'nav', undefined, 'hero-reel');
    reel.setAttribute('aria-label', ui.featuredWork);
    const head = el(doc, 'p', undefined, 'hero-reel__head');
    head.append(el(doc, 'span', String(reelItems.length).padStart(2, '0'), 'hero-reel__count'), el(doc, 'span', ui.heroReel));
    reel.append(head);
    const list = el(doc, 'ul', undefined, 'hero-reel__list');
    reelItems.forEach((project, index) => {
      const item = el(doc, 'li');
      const anchor = link(doc, pageUrl('project', project.slug, baseUrl, locale), undefined, 'hero-reel__item');
      const thumb = coverImage(doc, project, ui, baseUrl);
      if (thumb) { thumb.alt = ''; anchor.append(thumb); }
      const label = el(doc, 'span', undefined, 'hero-reel__label');
      label.append(el(doc, 'span', String(index + 1).padStart(2, '0'), 'hero-reel__index'), el(doc, 'span', project.title));
      anchor.append(label);
      item.append(anchor);
      list.append(item);
    });
    reel.append(list);
    hero.append(reel);
  }
  main.append(hero);

  if (profile?.highlights?.length) main.append(stats(doc, profile.highlights));
  const diary = devlogProject(projects);
  if (diary) main.append(devlogSpotlight(doc, diary, ui, baseUrl, locale));

  const featured = el(doc, 'section', undefined, 'featured-work');
  featured.append(sectionHead(doc, ui.heroEyebrow, ui.featuredWork, ui.workIntro, arrowLink(doc, pageUrl('work', null, baseUrl, locale), ui.allProjects)));
  if (projects === null) {
    featured.append(el(doc, 'p', ui.projectsError));
    retry(doc, featured, ui, route, baseUrl, locale);
  } else if (projects.length === 0) featured.append(el(doc, 'p', ui.projectsEmpty));
  else {
    const grid = el(doc, 'div', undefined, 'project-grid');
    projects.filter(project => ['released-game', 'fictional-concept'].includes(project.classification)).slice(0, 3).forEach((project, index) => {
      const card = projectCard(doc, project, ui, baseUrl, locale, index);
      if (index === 0) card.classList.add('lead');
      grid.append(card);
    });
    featured.append(grid);
  }
  main.append(featured);

  const levels = Array.isArray(projects) ? projects.filter(project => project.classification === 'level-design') : [];
  if (levels.length) {
    const block = el(doc, 'section', undefined, 'featured-levels');
    block.append(sectionHead(doc, ui.levelBadge, ui.levelsTitle, ui.levelsIntro, arrowLink(doc, `${pageUrl('work', null, baseUrl, locale)}#levels`, ui.allProjects)));
    const grid = el(doc, 'div', undefined, 'project-grid project-grid--levels');
    levels.forEach((project, index) => grid.append(projectCard(doc, project, ui, baseUrl, locale, index)));
    block.append(grid);
    main.append(block);
  }

  if (profile?.disciplines?.length) main.append(disciplines(doc, profile, ui));

  const band = el(doc, 'section', undefined, 'dark-band');
  const bandText = el(doc, 'div');
  bandText.append(eyebrow(doc, ui.aboutPreviewTitle), el(doc, 'h2', ui.aboutPreviewBody));
  band.append(bandText, button(doc, pageUrl('about', null, baseUrl, locale), ui.aboutLink, 'ghost'));
  main.append(band);
}

export function createPage(doc, site, route, baseUrl, locale = 'it', hash = '') {
  const { profile, ui } = site;
  const { fragment, main } = makeShell(doc, ui, profile, route, baseUrl, locale, hash, site.projects);
  main.classList.add(`page--${route?.kind ?? 'home'}`);
  if (route?.kind === 'project') projectPage(doc, main, site, route, baseUrl, locale);
  else if (route?.kind === 'work') workPage(doc, main, site, baseUrl, locale);
  else if (route?.kind === 'about') aboutPage(doc, main, site, route, baseUrl, locale);
  else if (route?.kind === 'home') homePage(doc, main, site, route, baseUrl, locale);
  else main.append(pageHeader(doc, null, ui.notFound, ui.notFoundBody), arrowLink(doc, pageUrl('work', null, baseUrl, locale), ui.back));
  return fragment;
}
