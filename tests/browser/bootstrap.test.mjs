const results = document.querySelector('#results');
const frame = document.querySelector('iframe');
const checks = [];
const entry = name => new URL(`../../${name}`, import.meta.url).href;

function check(condition, label) {
  if (!condition) throw new Error(label);
  checks.push(`PASS ${label}`);
}

async function navigate(url, ready) {
  frame.src = url;
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`navigation timeout: ${url}`)), 10000);
    const inspect = () => {
      try {
        const doc = frame.contentDocument;
        if (ready(doc, frame.contentWindow.location)) { clearTimeout(timeout); resolve(); return; }
      } catch { /* Wait for the same-origin document to finish navigating. */ }
      setTimeout(inspect, 25);
    };
    inspect();
  });
  return frame.contentWindow;
}

try {
  const cases = [
    ['index.html', 'Alessandro Ferrari'],
    ['work.html', 'Work'],
    ['about.html', 'About Alessandro Ferrari'],
    ['project.html?slug=how-it-ends', 'How it Ends']
  ];
  for (const [file, title] of cases) {
    const win = await navigate(entry(file), doc => doc.querySelector('.language-nav') && doc.querySelector('main h1')?.textContent === title);
    check(win.document.querySelector('main h1').textContent === title, `direct ${file} entry renders`);
  }

  const aboutUrl = new URL(entry('about.html'));
  aboutUrl.hash = '#skills';
  const about = await navigate(aboutUrl.href, doc => doc.querySelector('#skills'));
  check(about.location.hash === '#skills' && about.document.querySelector('#skills'), 'direct about.html#skills renders the section');
  const skip = about.document.querySelector('a.skip-link');
  const urlBefore = `${about.location.pathname}${about.location.search}${about.location.hash}`;
  skip.dispatchEvent(new about.MouseEvent('click', { bubbles: true, cancelable: true }));
  check(about.document.activeElement === about.document.querySelector('#main-content'), 'skip link focuses main content');
  check(`${about.location.pathname}${about.location.search}${about.location.hash}` === urlBefore, 'skip link preserves URL and query');
  const italianSkills = about.document.querySelector('.language-nav a[lang="it"]');
  check(italianSkills.href.endsWith('about.html?lang=it#skills'), 'language switch retains About section anchor');
  italianSkills.click();
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Italian skills navigation timeout')), 10000);
    const poll = () => {
      if (frame.contentDocument.documentElement.lang === 'it' && frame.contentDocument.querySelector('#skills h2')?.textContent === 'Competenze') {
        clearTimeout(timeout);
        resolve();
      } else setTimeout(poll, 25);
    };
    poll();
  });
  check(frame.contentWindow.location.hash === '#skills', 'Italian switch keeps section location');

  const legacy = await navigate(`${entry('index.html')}#projects`, (doc, location) => location.pathname.endsWith('/work.html') && Boolean(doc.querySelector('main h1')));
  check(legacy.location.pathname.endsWith('/work.html'), 'legacy #projects entry redirects to work.html');
  results.textContent = `PASS\n${checks.join('\n')}`;
} catch (error) {
  results.textContent = `FAIL\n${checks.join('\n')}\nFAIL ${error.message}`;
  throw error;
}
