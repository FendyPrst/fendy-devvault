# DevVault

DevVault is a static, searchable technical knowledge library for developers, Linux users, cybersecurity learners, and IT students. It covers Linux, Git, web development, programming, databases, networking, defensive security, regular expressions, troubleshooting, and learning roadmaps.

The site uses semantic HTML5, modern CSS, and vanilla JavaScript. There is no backend, database, framework, package manager, or build step. Content lives in JSON files and is rendered in the browser.

## Features

- Instant global search across titles, summaries, tags, and full article text.
- Category filters in search and tag/level filters on category pages.
- Ten reference categories with 74 topics.
- Topic pages with breadcrumbs, tables of contents, related topics, and previous/next navigation.
- Copy buttons on every code block with a visible confirmation.
- Bookmarks and recently viewed topics stored in `localStorage`.
- Dark mode by default with a persistent light theme toggle.
- Responsive desktop and mobile layouts, keyboard navigation, skip link, visible focus styles, and reduced-motion support.
- No accounts, no analytics, no tracking scripts, and no third-party runtime dependencies.

## Credits

- **Developer:** Danish Affandi
- **Website built:** 13 December 2026

## Project structure

```text
DEVVAULT/
├── index.html                 # Home dashboard
├── about.html                 # Project standards, privacy, and disclaimer
├── bookmarks.html             # Locally saved topics
├── topic.html                 # Shared topic renderer: topic.html?id=<id>&cat=<category>
├── linux.html                 # Category pages
├── git.html
├── web-development.html
├── programming.html
├── databases.html
├── networking.html
├── cybersecurity.html
├── regex.html
├── troubleshooting.html
├── roadmaps.html
├── README.md
├── DEVVAULT.md                # Original product brief
├── assets/
│   ├── css/style.css          # All styling, themes, and responsive rules
│   ├── img/favicon.svg
│   └── js/
│       ├── highlight.js       # Dependency-free, conservative syntax highlighting
│       ├── markdown.js        # Minimal, escaped Markdown renderer
│       ├── app.js             # Content loading, page rendering, bookmarks, recent, copy
│       ├── search.js          # Search index, scoring, filters, dialog, keyboard support
│       └── navigation.js      # Theme, sidebar, active nav, TOC scroll-spy, back-to-top
└── data/
    ├── categories.json        # Category metadata, counts, version
    ├── featured.json          # Popular references for the home page
    ├── linux.json             # One file per category
    ├── git.json
    ├── web-development.json
    ├── programming.json
    ├── databases.json
    ├── networking.json
    ├── cybersecurity.json
    ├── regex.json
    ├── troubleshooting.json
    └── roadmaps.json
```

## Local preview

The site fetches JSON files, so it must be served over HTTP. Opening `index.html` directly with a `file://` URL will fail because browsers block local `fetch` requests.

From the project root, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

Any other static server works too, for example:

```bash
npx serve .
# or
php -S localhost:8000
```

Stop the server with `Ctrl+C`.

## How content is loaded

1. `data/categories.json` defines the category order, titles, page filenames, counts, and the `contentVersion`.
2. Each category page loads its own JSON file and renders topic cards.
3. `topic.html` reads the `id` and `cat` query parameters, finds the topic, and renders its blocks.
4. Search builds a client-side index from every category file.
5. The search index is cached in `sessionStorage` under `devvault:search-index:v1:<contentVersion>`; bumping `contentVersion` in `data/categories.json` invalidates the cache.
6. Bookmarks, recent topics, and the theme preference stay in `localStorage`.

### Storage keys

| Purpose | Key |
| --- | --- |
| Bookmarks | `devvault:bookmarks:v1` |
| Recently viewed topics | `devvault:recent:v1` |
| Theme preference | `devvault:theme` |
| Search index cache | `devvault:search-index:v1:<contentVersion>` (session storage) |

To reset local state, open the browser's developer tools, clear this site's storage, then reload.

## Content schema

A category file looks like this:

```json
{
  "id": "linux",
  "title": "Linux Reference",
  "topics": [
    {
      "id": "linux-permissions",
      "title": "Permissions and Ownership",
      "summary": "Read modes, change access deliberately, and avoid the 777 trap.",
      "level": "beginner",
      "tags": ["linux", "permissions", "security"],
      "blocks": []
    }
  ]
}
```

Each topic has a unique `id`, a `title`, a short `summary`, an optional `level`, an array of `tags`, and an array of `blocks`.

Supported block types:

```json
{ "type": "md", "value": "## Heading\n\nMarkdown paragraph with `inline code`." }
```

```json
{
  "type": "code",
  "lang": "bash",
  "title": "Inspect permissions",
  "code": "ls -l target-file",
  "caption": "Optional explanation shown below the code.",
  "warn": true
}
```

```json
{ "type": "note", "tone": "warning", "title": "Be careful", "value": "Markdown body." }
```

`tone` can be `info`, `tip`, `warning`, or `danger`. Code blocks support `bash`, `python`, `sql`, `js`, `json`, `html`, `css`, and `text` directly; common aliases such as `sh`, `py`, `javascript`, `sqlite`, and `console` are mapped in `assets/js/highlight.js`. Unknown languages are escaped and shown as plain text.

```json
{
  "type": "table",
  "headers": ["Command", "Purpose"],
  "rows": [["`ls`", "List directory contents"]],
  "caption": "Optional table caption."
}
```

Markdown blocks intentionally support a small subset: `##`/`###`/`####` headings, paragraphs, unordered and ordered lists, blockquotes, fenced code, inline code, bold, italic, and safe links. Raw HTML is escaped, not rendered.

## Updating content

### Edit an existing topic

1. Open the JSON file for its category in `data/`.
2. Edit the topic object. Keep the `id` stable so existing bookmarks and links continue to work.
3. Validate the file:

   ```bash
   python3 -m json.tool data/linux.json >/dev/null
   ```

4. Preview the page over HTTP and test the topic, search results, and any copy buttons you changed.

### Add a topic

1. Add the topic object to the `topics` array in the relevant category file.
2. Choose a unique, lowercase, hyphenated `id`.
3. Update the `topics` count for that category in `data/categories.json`.
4. If the topic should appear on the home page, add it to `data/featured.json` with its category id.
5. Update `contentVersion` in `data/categories.json` so returning visitors rebuild the search cache.
6. Validate the JSON and check the category page and the topic URL.

Topic URLs follow this pattern:

```text
topic.html?id=<topic-id>&cat=<category-id>
```

### Add a category

1. Create `data/<category-id>.json` using the schema above.
2. Add the category metadata to `data/categories.json`, including `id`, `title`, `page`, `code`, `description`, and the correct `topics` count.
3. Create a category HTML page. The simplest approach is to copy an existing category page and change:

   - `<title>` and `<meta name="description">`
   - `<body data-category="...">`
   - The breadcrumb and `#page-intro` fallback content
   - The static sidebar links and counts

4. Add the category link to the sidebar on every page, or generate the pages from a shared template if you maintain many categories.
5. Update the home page text if the number of categories or topics changes.
6. Validate and preview every page.

### Editing guidance

- Explain commands in plain language; do not rely on the command name alone.
- Include the syntax, a safe example, important flags, and distribution differences where relevant.
- Put warnings before destructive commands, and explain what data or access can be lost.
- Never add instructions for unauthorized access, credential theft, malware deployment, persistence, or evasion.
- Keep examples reproducible. Do not invent flags or claim universal compatibility.
- Use `warn: true` on code blocks that change system state or can delete data.

## Deployment

The site is a folder of static files and can be deployed without a build step.

### GitHub Pages

1. Commit the project to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Set the source to the branch and directory that contains `index.html` (for example, `main` and `/root`).
4. Save and wait for the deployment to finish. GitHub Pages serves JSON files normally; no `.nojekyll` file is required for the paths used here.

If the site is published under a subpath such as `https://user.github.io/devvault/`, keep all links relative, as they are in this project.

### Cloudflare Pages

1. Create a Cloudflare Pages project and connect the repository.
2. Use no build command and set the output directory to the repository root (or the folder containing `index.html`).
3. Deploy. No environment variables or server functions are needed.

### Any static host

Upload the entire directory, preserving the `assets/` and `data/` folders. The server must return the JSON files with a JavaScript-compatible content type, which normal static hosts do.

## Privacy and security model

- No accounts, cookies, analytics, or third-party scripts are loaded by the site.
- Bookmarks and history are stored locally in the browser and never uploaded.
- Search runs entirely in the browser against local JSON files.
- User-entered search text is escaped before it is inserted into the page.
- The site does not execute commands or code entered by visitors.
- Content is educational. You are responsible for understanding a command and its impact before running it.

## Troubleshooting the site itself

**The home page says content could not be loaded.**
Open the site through a local HTTP server, not `file://`. Check the browser console and confirm `data/categories.json` is reachable.

**Search says the index is unavailable.**
The JSON files did not load. Confirm the server is running from the project root and that the `data/` directory was uploaded.

**A category shows the wrong number of topics.**
Update the `topics` field in `data/categories.json` to match the length of the category's `topics` array, then bump `contentVersion`.

**A saved bookmark no longer opens.**
The topic `id` may have changed. Keep topic ids stable, or ask users to clear the bookmark and save the new URL.

**Theme or bookmarks do not persist.**
Private browsing modes and some browser privacy settings block `localStorage`. The site still works, but persistence may be unavailable.

## Corrections

To correct content in a deployed copy, edit the relevant file in `data/`, validate it, and redeploy. For a hosted public version, use the repository's issue tracker or the maintainer's documented contact method. Do not include secrets, personal data, or live credentials in a report.

---

DevVault is an educational reference. Commands can change or delete data. Read the explanation and warnings before running anything.
