const results = document.querySelector('#results');
const failures = [];
const pass = name => { results.textContent += `\nPASS ${name}`; };
const fail = (name, details) => failures.push(`${name}: ${details}`);

const fixture = document.querySelector('#fixture-root');
fixture.innerHTML = `
  <a class="skip-link" href="#main-content">Skip</a>
  <header class="site-header"><nav class="site-nav" aria-label="Portfolio">
    <a href="#/">Home</a><a href="#about">About</a><a href="#skills">Skills</a>
    <a href="#projects">Projects</a><a href="#contact">Contact</a>
  </nav><nav class="language-nav" aria-label="Language"><a href="#en" aria-label="English"><img src="../../assets/flags/en.svg" alt=""></a><a href="#it" aria-label="Italiano"><img src="../../assets/flags/it.svg" alt=""></a></nav></header>
  <main class="site-main" id="main-content" tabindex="-1">
    <section class="intro"><h1>Editorial portfolio</h1><p>${'Long text with a URL that should wrap: https://example.invalid/' + 'long-segment-'.repeat(18)}</p><div class="hero-copy"><a href="#projects">Explore work</a></div></section>
    <section id="about"><h2>About</h2><p dir="rtl">مرحبا بالعالم — نص طويل للاختبار والتفاف المحتوى.</p><a href="#projects">Underlined action</a></section>
    <section id="projects"><h2>Projects</h2><div class="project-grid">${Array.from({ length: 3 }, (_, i) => `<article class="project-card"><h3>Project ${i + 1}</h3><p>${'Long project text '.repeat(20)}</p><p class="concept-disclosure">${'This is a conceptual project, created for learning and portfolio purposes. '.repeat(3)}</p></article>`).join('')}</div><figure class="media-frame"><div class="media-viewport" style="aspect-ratio: 16 / 9"><img alt="Test media" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3C/svg%3E"><img hidden alt="Failed alternate media"><div class="media-status">Loading media</div></div><figcaption class="media-caption">Outside viewport caption</figcaption></figure></section>
   <section class="dark-band"><a href="#projects">More work</a></section>
   <nav class="project-actions" aria-label="Project actions"><a href="#game">Gioca</a><a href="#store">Pagina store</a></nav>
   </main><footer class="site-footer" id="contact">Contact</footer>`;

const hero = document.createElement('section');
hero.className = 'home-hero';
hero.innerHTML = `<div class="hero-copy"><h1>Home</h1><p>${'Localized long copy '.repeat(35)}</p><a href="#cta">Explore</a></div><div class="hero-media" style="background-image: url(test-poster.jpg)"><button class="hero-media__toggle">Play background video</button></div>`;
document.querySelector('.site-main').append(hero);

const forcedColorsRule = [...document.styleSheets].flatMap(sheet => [...sheet.cssRules])
  .find(rule => rule.conditionText?.includes('forced-colors'));
const heroFallbackRule = forcedColorsRule && [...forcedColorsRule.cssRules]
  .find(rule => rule.selectorText === '.hero-media, .hero-media::before');
if (!heroFallbackRule || heroFallbackRule.style.getPropertyValue('background-image') !== 'none' || heroFallbackRule.style.getPropertyPriority('background-image') !== 'important') {
  fail('forced-colors hero poster fallback', 'hero media and its pseudo-element must override inline poster backgrounds');
} else pass('forced-colors hero fallback overrides inline poster backgrounds');

function luminance(color) {
  const channels = color.match(/[\d.]+/g).slice(0, 3).map(value => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

for (const [name, element] of [
  ['body text', document.body],
  ['primary CTA', document.querySelector('.hero-copy > a')],
  ['feature band', document.querySelector('.dark-band')],
  ['feature band CTA', document.querySelector('.dark-band > a')],
]) {
  const style = getComputedStyle(element);
  const foreground = luminance(style.color);
  const background = luminance(style.backgroundColor);
  const ratio = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  if (ratio < 4.5) fail(`${name} contrast`, `${ratio.toFixed(2)}:1`);
  else pass(`${name} contrast is ${ratio.toFixed(2)}:1`);
}
if (getComputedStyle(document.documentElement).colorScheme !== 'dark') fail('dark color scheme', 'browser is not using dark controls');
else pass('dark color scheme');

const viewportWidth = window.innerWidth;
const mainWidth = document.querySelector('.site-main').getBoundingClientRect().width;
if (Math.abs(mainWidth - document.documentElement.clientWidth) > 1) fail('full-width layout', `main is ${mainWidth}px wide at ${viewportWidth}px`);
else pass('main fills the viewport width');
const overflow = document.documentElement.scrollWidth > viewportWidth;
if (overflow) fail(`${viewportWidth}px viewport`, `document scroll width ${document.documentElement.scrollWidth}`);
else pass(`${viewportWidth}px viewport has no horizontal overflow`);

for (const link of document.querySelectorAll('.site-nav a, .language-nav a, .hero-copy > a, .dark-band > a')) {
  const rect = link.getBoundingClientRect();
  if (rect.height < 44 || (rect.width < 44 && link.matches('.language-nav a'))) fail('minimum link target', `${link.getAttribute('aria-label') || link.textContent} is ${rect.width}×${rect.height}px`);
}
if (!failures.some(item => item.startsWith('minimum link target'))) pass('navigation and CTA links are at least 44px high');
if (getComputedStyle(document.querySelector('.media-viewport img[hidden]')).display !== 'none') fail('hidden failed media', 'hidden image is displayed');
else pass('failed hidden media stays hidden');
const disclosure = getComputedStyle(document.querySelector('.concept-disclosure'));
if (Number.parseFloat(disclosure.fontSize) < 16 || Number.parseFloat(disclosure.fontWeight) < 600) fail('concept disclosure prominence', `${disclosure.fontSize}/${disclosure.fontWeight}`);
else pass('concept disclosure is prominent');

const columns = getComputedStyle(document.querySelector('.project-grid')).gridTemplateColumns.split(' ').length;
const expectedColumns = matchMedia('(min-width: 48rem)').matches ? 2 : 1;
if (columns !== expectedColumns) fail('responsive project grid', `expected ${expectedColumns} columns at ${viewportWidth}px, got ${columns}`);
else pass(`responsive project grid at ${viewportWidth}px`);

const actionLinks = [...document.querySelectorAll('.project-actions a')].map(link => link.getBoundingClientRect());
const actionGap = actionLinks[0].top === actionLinks[1].top
  ? actionLinks[1].left - actionLinks[0].right
  : actionLinks[1].top - actionLinks[0].bottom;
if (actionGap < 16) fail('project action separation', `${actionGap}px`);
else pass(`project actions are separated by ${actionGap}px`);

const heading = document.querySelector('h1');
const lineHeight = Number.parseFloat(getComputedStyle(heading).lineHeight);
const fontSize = Number.parseFloat(getComputedStyle(heading).fontSize);
if (!(lineHeight <= fontSize * 1.1 + 1)) fail('headline line height', `${lineHeight}px for ${fontSize}px type`);
else pass('tight display headline');

const priorRootFont = document.documentElement.style.fontSize;
document.documentElement.style.fontSize = '200%';
hero.scrollIntoView();
for (const label of ['Play background video', 'Riproduci il video di sfondo']) {
  const toggle = hero.querySelector('.hero-media__toggle');
  toggle.textContent = label;
  const button = toggle.getBoundingClientRect();
  toggle.scrollIntoView({ block: 'center' });
  const visibleButton = toggle.getBoundingClientRect();
  const hit = document.elementFromPoint(visibleButton.left + visibleButton.width / 2, visibleButton.top + visibleButton.height / 2);
  if (hit !== toggle) fail(`hero toggle hit testing (${label})`, `hit ${hit?.className || hit?.tagName}`);
  else pass(`hero toggle hit testing (${label})`);
  const cta = hero.querySelector('.hero-copy > a').getBoundingClientRect();
  if (cta.bottom > button.top && cta.top < button.bottom && cta.right > button.left && cta.left < button.right) fail(`hero CTA separation (${label})`, 'CTA overlaps toggle');
  else pass(`hero CTA does not overlap toggle (${label})`);
}
document.documentElement.style.fontSize = priorRootFont;

if (failures.length) {
  results.textContent = results.textContent.replace('Running…', 'FAIL') + `\n${failures.map(item => `FAIL ${item}`).join('\n')}`;
  throw new Error(failures.join('; '));
}
results.textContent = results.textContent.replace('Running…', 'PASS');
