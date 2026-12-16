import { DEFAULT_UI, validateProfile, validateProjects, validateUi } from './content.mjs?v=restyle-15';

async function loadResource(fetchFn, url, validate, fallback) {
  try {
    const response = await fetchFn(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Request failed: ${url}`);
    return validate(await response.json());
  } catch {
    return fallback;
  }
}

export async function loadSite(fetchFn, baseUrl, locale = 'en') {
  const [profile, projects, ui] = await Promise.all([
    loadResource(fetchFn, new URL('content/profile.json', baseUrl), validateProfile, null),
    loadResource(fetchFn, new URL('content/projects.json', baseUrl), validateProjects, null),
    loadResource(fetchFn, new URL('content/ui.en.json?v=restyle-15', baseUrl), validateUi, DEFAULT_UI),
  ]);
  if (locale === 'it') {
    const [translatedProfile, translatedProjects, translatedUi] = await Promise.all([
      loadResource(fetchFn, new URL('content/profile.it.json', baseUrl), validateProfile, profile),
      loadResource(fetchFn, new URL('content/projects.it.json', baseUrl), validateProjects, projects),
      loadResource(fetchFn, new URL('content/ui.it.json?v=restyle-15', baseUrl), validateUi, ui),
    ]);
    return { profile: translatedProfile, projects: translatedProjects, ui: translatedUi };
  }
  return { profile, projects, ui };
}
