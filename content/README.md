# Editing portfolio content

The editable profile and project data live in JSON files under `content/`. Edit these files directly, validate and preview locally, then publish the updated static files. There is no admin interface or upload feature. No deployment is performed by these instructions.

The exact accepted fields and validation rules are implemented in [`src/content.mjs`](../src/content.mjs); URL and asset-path rules are in [`src/urls.mjs`](../src/urls.mjs). Unknown keys, invalid values, or unsafe paths cause content validation to fail. The published profile contains approved identity, biography, skills, and contact information.

JavaScript is required to load and render dynamic site content. The fallback navigation in each page's `noscript` block also points to pages that require JavaScript; it is not a non-JavaScript content alternative.

## Profile (`content/profile.json`)

The profile object accepts exactly `template`, `name`, `nickname`, `role`, `intro`, `about`, `skills`, and `links`:

| Key | Type and rules |
| --- | --- |
| `template` | Boolean; `false` for the approved published profile. |
| `name` | `null` or nonblank string. |
| `nickname`, `role`, `intro` | Nonblank strings. |
| `about` | Nonempty array of nonblank strings. |
| `skills` | Array of unique nonblank strings; may be empty. |
| `links` | Array of objects with exactly nonblank `label` and safe `url`; may be empty. URLs must be HTTPS, the accepted `mailto:` form, or a numeric `tel:` link. |

Use only personal information and contact links approved for publication. Keep `template` false for approved content.

## Languages

English uses `profile.json`, `projects.json`, and `ui.en.json`. Italian uses `profile.it.json`, `projects.it.json`, and `ui.it.json`, with the same schema and project slugs/media paths. Translate text, alt text, captions, and contact labels in the Italian files when editing their English counterparts. The header language switch uses `?lang=it` for Italian; English is the default and needs no query parameter. Navigation preserves the selected language and project slug. If a translated file cannot load or fails validation, its English equivalent is used.

## Projects (`content/projects.json`)

The file is an array; `[]` is valid and means there are no project entries. Each object accepts required `slug`, `template`, `title`, `classification`, `summary`, and `overview`, with optional `interaction`, `rationale`, `contributions`, `media`, and `gameUrl` only.

| Key | Type and rules |
| --- | --- |
| `slug` | Unique lowercase letters/numbers separated by single hyphens. |
| `template` | Boolean. |
| `title`, `summary` | Nonblank strings. |
| `classification` | `fictional-concept` or `released-game`. |
| `overview` | Required nonempty array of nonblank strings. |
| `interaction`, `rationale` | Required nonempty arrays for fictional concepts; optional for released games and default to `[]`. |
| `contributions` | Optional array of nonblank strings; defaults to `[]`. Published released-game records describe approved individual contributions. |
| `media` | Optional array of image/video objects; may be empty. |
| `gameUrl` | Fictional concepts allow only absent or `null`. Released games require one exact approved URL: `https://swr4ssy.itch.io/how-it-hends`, `https://luca-oropallo.itch.io/star-race`, or `https://lucabrunetti.itch.io/xenolith`. Variants, credentials, explicit ports, query, and fragments are rejected. No embed fields are accepted. |

`template` remains a boolean; `true` marks a pending personal copy for a released-game record. Fictional concepts must remain clearly identified as fictional/site-created. Current released-game records describe approved individual contributions. Star Race is an external link only until an official embed is supplied; the other approved pages may offer play/download links. Do not add embed fields.

## Project images and rights

Images require `kind: "image"`, `src`, `alt`, positive integer `width` and `height`; optional `caption` must be nonblank. Use meaningful, original alt text and visible captions that explain what the illustration depicts. An empty alt string is suitable only for decorative imagery.

SVG is accepted only for image paths matching `assets/projects/<slug>/<filename>.svg` (with a valid lowercase hyphenated slug and safe filename). Use original passive SVG artwork only: do not embed scripts, external references, or active content. Other accepted image formats are `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, and `.gif`; video formats are `.mp4` and `.webm`; captions use `.vtt`. Asset paths are relative, begin with `assets/`, and cannot contain traversal, absolute paths, query strings, fragments, spaces, or unsafe characters.

Only publish media you own or have permission to distribute; observe attribution and license conditions. Adding a file does not grant rights. The validator checks the path format, not whether an asset exists or whether rights are cleared.

## Add a fictional concept

1. Add one project object to `content/projects.json` using the required fields above, `classification: "fictional-concept"`, and a clear fictional/site-created summary.
2. Add original, passive SVG illustrations under `assets/projects/<slug>/`. Use the first image in `media` as the cover; write an accurate `alt` and explanatory `caption` for each image.
3. Validate the JSON and asset references, then preview the project at `project.html?slug=<slug>`.

Adding a fourth supported fictional concept requires only an approved name, a JSON entry, and its assets. Add its Italian translation to `projects.it.json` as well. There is no CMS or upload workflow. Future Unity/WebGL hosting guidance is documented in [Unity WebGL](../docs/unity-webgl.md), but hosting alone does not make a game link or embed supported.
