import { loadSite } from './load.mjs?v=restyle-14';
import { legacyRedirect, parseLocation } from './routes.mjs';
import { createPage } from './pages.mjs?v=restyle-14';
import { mountHeroMedia, suspendHeroMedia } from './hero-media.mjs?v=restyle-14';

const app = document.querySelector('#app');
let disposeHeroMedia = () => {};
let suspended = false;
let terminal = false;
window.addEventListener('pagehide', event => {
  if (event.persisted) { suspended = true; suspendHeroMedia(app); }
  else { terminal = true; disposeHeroMedia(); }
});
window.addEventListener('pageshow', event => {
  if (event.persisted && !terminal) { suspended = false; disposeHeroMedia = mountHeroMedia(app); }
});
const base = new URL('../', import.meta.url);
const redirect = legacyRedirect(window.location, base);

if (redirect) {
  window.location.replace(redirect);
} else {
  const route = parseLocation(window.location, base);
  const locale = new URLSearchParams(window.location.search).get('lang') === 'en' ? 'en' : 'it';

  document.addEventListener('click', event => {
    const skipLink = event.target.closest?.('a.skip-link');
    if (!skipLink) return;
    event.preventDefault();
    const target = document.querySelector('#main-content');
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus();
    }
  });

  loadSite(fetch, base, locale).then(site => {
    if (terminal) return;
    document.documentElement.lang = site.ui.locale ?? 'en';
    document.documentElement.dir = site.ui.dir ?? 'ltr';
    const pageTitle = route.kind === 'work' ? site.ui.workTitle : route.kind === 'about' ? site.ui.aboutTitle : route.kind === 'project'
      ? site.projects?.find(project => project.slug === route.slug)?.title ?? site.ui.notFound : site.ui.siteTitle;
    document.title = `${pageTitle} — ${site.ui.siteTitle}`;
    disposeHeroMedia();
    app.replaceChildren(createPage(document, site, route, base, locale, window.location.hash));
    if (!suspended) disposeHeroMedia = mountHeroMedia(app);
    const anchor = /^#[A-Za-z][\w-]*$/.test(window.location.hash) ? document.getElementById(window.location.hash.slice(1)) : null;
    if (anchor) requestAnimationFrame(() => anchor.scrollIntoView({ behavior: 'instant' }));
  });
}
