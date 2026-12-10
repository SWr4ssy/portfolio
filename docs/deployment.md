# Static deployment

This is a static site intended for a host that serves files over HTTPS. No provider is selected or configured here; these instructions do not deploy the site or claim that a live host has been tested.

## Pages and project URLs

The physical entry pages are `index.html`, `work.html`, `about.html`, and `project.html`. Project detail URLs use `project.html?slug=<slug>`, for example `project.html?slug=tideglass`. Do not assume the host rewrites arbitrary paths to an entry page. The application also recognizes legacy hash URLs and redirects them to the corresponding physical page: `#/project/<slug>` to `project.html?slug=<slug>`, `#projects` to `work.html`, and `#about`, `#skills`, or `#contact` to `about.html` with the section hash retained.

## Local preview

From the project root, run:

```sh
python3 -B -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000/`. This is a local preview, not a production server. Check all four physical pages, project query URLs, navigation, content and media loading, browser console, and legacy hash redirects. Stop the server with Ctrl+C.

The app derives its base path from its module URL. Deployment is not yet performed. When publishing, serve the static site from the intended root or URL prefix and verify that the complete site works there. The local server does not configure production rewrites; direct physical page URLs must resolve to their actual files.

## Publish and update

Publish the complete static site, including the HTML entry files, `src/`, `styles/`, `content/`, and referenced `assets/`, using the chosen host's documented process. Profile and project edits are made directly in JSON files under `content/`; see [Editing portfolio content](../content/README.md). There is no admin interface or upload endpoint. No deployment is performed here.

Before release, check the provider's documented handling of the published directory, HTTPS, path prefixes, MIME types, cache behavior and redeployment. Confirm that all expected files and referenced assets are delivered from the intended base path. Verify caching does not leave stale JSON, HTML, or assets after updates. Test on the deployed HTTPS URL; local preview does not establish production compatibility.

Project images are local screenshots; review asset rights and delivery independently. The three released-game entries link externally to [How it Ends](https://swr4ssy.itch.io/how-it-hends), [Star Race](https://luca-oropallo.itch.io/star-race), and [Xenolith](https://lucabrunetti.itch.io/xenolith). These are external play/download destinations, not games hosted by this portfolio. No inline game embeds are currently provided, including for Star Race; embedding is deferred until its official embed is supplied. Build availability and device compatibility have not been verified here. See [Unity WebGL](./unity-webgl.md) for future hosting guidance only; it does not describe current portfolio hosting.

## Current content and release checks

Current project entries are released games with external destinations listed above. The profile and individual project contributions are approved content maintained in the bilingual JSON files. Project descriptions and screenshots summarize the games; this documentation makes no claims about hosting or embeddability.

- Check all four physical pages and project query links, plus legacy hash URLs.
- Verify navigation, keyboard use, responsive layouts, media alternatives, and the browser console.
- Confirm correct MIME types, HTTPS, asset delivery, and cache/redeployment behavior with the actual host.
- Test the deployed root URL and any path-prefix arrangement; do not rely on unconfigured rewrites.
- For any optional externally hosted Unity WebGL project, follow the additional checks in [Unity WebGL hosting](./unity-webgl.md).
