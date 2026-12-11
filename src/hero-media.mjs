const handles = new WeakMap();

export function createHeroMedia(doc, ui, baseUrl) {
  const element = doc.createElement('div');
  element.className = 'hero-media';
  element.style.backgroundImage = `url("${new URL('assets/hero/fox-poster.jpg', baseUrl).href}")`;
  const video = doc.createElement('video');
  video.className = 'hero-media__video';
  video.setAttribute('aria-hidden', 'true');
  video.setAttribute('tabindex', '-1');
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = 'none';
  video.poster = new URL('assets/hero/fox-poster.jpg', baseUrl).href;
  const button = doc.createElement('button');
  button.className = 'hero-media__toggle';
  button.type = 'button';
  button.textContent = ui.heroPlay;
  element.append(video, button);

  const state = { mounted: false, disposed: false, generation: 0, pausedByUser: false, reduced: true, failed: false, detach: null };
  handles.set(element, { video, button, ui, baseUrl, state });
  return {
    element,
    mount() { return mount(element); },
    dispose() { dispose(element); },
  };
}

function mount(element) {
  const handle = handles.get(element);
  if (!handle || handle.state.disposed || handle.state.mounted || !element.isConnected) return () => {};
  const { video, button, ui, baseUrl, state } = handle;
  state.mounted = true;
  const preference = element.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)');
  state.reduced = preference.matches;
  const label = () => { button.textContent = video.paused ? ui.heroPlay : ui.heroPause; };
  const attempt = (manual = false) => {
    if (!state.mounted || state.disposed || (state.reduced && !manual) || state.pausedByUser || state.failed) return;
    const generation = ++state.generation;
    if (!video.hasAttribute('src')) video.src = new URL('assets/hero/fox-banner.mp4', baseUrl).href;
    try {
      const result = video.play();
       if (result?.then) result.then(() => {
         if (generation === state.generation && (state.disposed || !state.mounted || state.pausedByUser || (state.reduced && !manual))) video.pause();
       }, () => {});
    } catch {}
  };
  const onPreference = () => {
    state.reduced = preference.matches;
    if (state.reduced) { state.generation++; video.pause(); }
    else if (!state.pausedByUser) attempt();
  };
  const onClick = () => {
    if (!video.paused) { state.pausedByUser = true; state.generation++; video.pause(); }
    else { state.pausedByUser = false; state.failed = false; attempt(true); }
  };
  const onError = () => { state.failed = true; state.generation++; video.pause(); video.hidden = true; button.hidden = true; };
  video.addEventListener('playing', label);
  video.addEventListener('pause', label);
  video.addEventListener('error', onError);
  button.addEventListener('click', onClick);
  preference.addEventListener('change', onPreference);
  const detachScroll = attachScrollEffect(element, preference);
  state.detach = () => {
    video.removeEventListener('playing', label); video.removeEventListener('pause', label);
    video.removeEventListener('error', onError); button.removeEventListener('click', onClick);
    preference.removeEventListener('change', onPreference);
    detachScroll();
  };
  label();
  if (!state.reduced) attempt();
  return () => dispose(element);
}

// Effetto di scorrimento: il banner espone --hero-p (0 in cima, 1 quando è uscito dallo schermo).
function attachScrollEffect(element, preference) {
  const hero = element.closest('.home-hero');
  const win = element.ownerDocument.defaultView;
  if (!hero || !win) return () => {};
  let frame = 0;
  const update = () => {
    frame = 0;
    if (preference.matches) { hero.style.removeProperty('--hero-p'); return; }
    const height = hero.offsetHeight || 1;
    const progress = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / height));
    hero.style.setProperty('--hero-p', progress.toFixed(4));
  };
  const onScroll = () => { if (!frame) frame = win.requestAnimationFrame(update); };
  win.addEventListener('scroll', onScroll, { passive: true });
  win.addEventListener('resize', onScroll);
  preference.addEventListener('change', onScroll);
  update();
  return () => {
    if (frame) win.cancelAnimationFrame(frame);
    win.removeEventListener('scroll', onScroll);
    win.removeEventListener('resize', onScroll);
    preference.removeEventListener('change', onScroll);
    hero.style.removeProperty('--hero-p');
  };
}

function dispose(element) {
  const handle = handles.get(element);
  if (!handle || handle.state.disposed) return;
  const { video, state } = handle;
  state.disposed = true; state.mounted = false; state.generation++;
  state.detach?.();
  video.pause(); video.removeAttribute('src'); video.load();
}

function suspend(element) {
  const handle = handles.get(element);
  if (!handle || handle.state.disposed || !handle.state.mounted) return;
  const { video, state } = handle;
  state.mounted = false;
  state.generation++;
  state.detach?.();
  state.detach = null;
  video.pause();
}

export function suspendHeroMedia(root) {
  const elements = [...root.querySelectorAll('.hero-media')];
  if (root.matches?.('.hero-media')) elements.unshift(root);
  elements.forEach(suspend);
}

export function mountHeroMedia(root) {
  const elements = [...root.querySelectorAll('.hero-media')];
  if (root.matches?.('.hero-media')) elements.unshift(root);
  const disposers = elements.map(mount);
  return () => disposers.forEach(dispose => dispose());
}
