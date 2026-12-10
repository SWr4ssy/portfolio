export function createMedia(doc, item, ui, baseUrl) {
  const figure = doc.createElement('figure');
  figure.className = 'media-frame';

  const viewport = doc.createElement('div');
  viewport.className = 'media-viewport';
  viewport.style.aspectRatio = `${item.width} / ${item.height}`;

  const status = doc.createElement('div');
  status.className = 'media-status';
  status.textContent = item.kind === 'image' ? ui.mediaLoading : '';
  let failed = false;
  viewport.append(status);

  const media = doc.createElement(item.kind === 'image' ? 'img' : 'video');
  const src = new URL(item.src, baseUrl).href;
  if (item.kind === 'image') {
    media.alt = item.alt;
    media.addEventListener('load', () => { if (!failed) status.remove(); }, { once: true });
  } else {
    media.setAttribute('aria-label', item.title);
    media.controls = true;
    media.preload = 'metadata';
    media.setAttribute('playsinline', '');
    const showLoading = () => {
      if (failed) return;
      status.textContent = ui.mediaLoading;
      if (!status.isConnected) viewport.append(status);
    };
    const clearStatus = () => {
      if (!failed) status.remove();
    };
    media.addEventListener('loadstart', showLoading);
    media.addEventListener('waiting', showLoading);
    media.addEventListener('suspend', () => {
      if (!failed && media.paused) status.remove();
    });
    for (const event of ['loadeddata', 'canplay', 'playing']) media.addEventListener(event, clearStatus);
    if (item.captions) {
      const track = doc.createElement('track');
      track.kind = 'captions';
      track.src = new URL(item.captions, baseUrl).href;
      track.srclang = item.captionsLanguage ?? 'en';
      track.label = ui.captions;
      media.append(track);
    }
  }
  media.addEventListener('error', () => {
    failed = true;
    media.hidden = true;
    status.textContent = item.kind === 'image' && item.alt
      ? `${ui.mediaError} ${item.alt}`
      : ui.mediaError;
    if (!status.isConnected) viewport.append(status);
  }, { once: true });
  media.src = src;
  viewport.append(media);
  figure.append(viewport);

  if (item.kind === 'video' && item.audio === 'meaningful' && item.transcript) {
    const transcript = doc.createElement('p');
    transcript.setAttribute('aria-label', ui.transcript);
    transcript.textContent = item.transcript;
    figure.append(transcript);
  }
  if (item.caption !== undefined) {
    const caption = doc.createElement('figcaption');
    caption.className = 'media-caption';
    caption.textContent = item.caption;
    figure.append(caption);
  }
  return figure;
}
