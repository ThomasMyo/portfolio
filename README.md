# portfolio

Portfolio of mechanical engineering work: design, personal projects and code.
Live at https://thomasmyo.github.io/portfolio/

## Layout

```
portfolio/
├── docs/                          ← THE WEBSITE (published to GitHub Pages)
│   ├── index.html                 ← home page: intro, Work grid, About, Contact
│   ├── project.html               ← one page that shows any project's write-up
│   ├── images/                    ← ★ YOUR PHOTOS (referenced as /images/name.jpg)
│   ├── content/
│   │   ├── projects/              ← ★ YOUR PROJECTS, one Markdown file each
│   │   │   ├── _template.md       ← copy this to start a project (lists every tag)
│   │   │   ├── gearbox-housing.md
│   │   │   └── robot-arm/         ← a folder = a project with sub-projects
│   │   │       ├── index.md       ← the folder project's own tags + write-up
│   │   │       ├── gripper.md
│   │   │       └── cycloidal-drive/
│   │   │           ├── index.md
│   │   │           └── rev-a.md
│   │   └── index.json             ← generated from projects/ (committed, so the site works without the build)
│   └── assets/
│       ├── theme.css              ← colours, fonts, corner radius, grid background
│       ├── style.css              ← layout and components
│       ├── content.js             ← loads index.json, draws project cards
│       ├── work.js                ← Work grid: folders, breadcrumbs, filters
│       ├── project.js             ← renders a project's Markdown write-up
│       └── (cv.pdf goes here)
├── scripts/
│   ├── build-index.ps1            ← scans content/projects → content/index.json
│   └── serve.ps1                  ← local preview server (rebuilds the index live)
└── .github/workflows/pages.yml    ← builds the index and publishes docs/ on push to main
```

## Adding a project

1. Copy `docs/content/projects/_template.md` and rename it, e.g. `bike-frame.md`. The file name becomes the project's ID.
2. Fill in the tags between the two `---` lines:

   ```yaml
   ---
   title: Bike frame jig
   category: personal        # design | personal | code  (filter buttons)
   year: 2025
   summary: One or two lines for the card.
   image: /images/bike-frame.jpg   # optional, from docs/images/
   link: https://…           # optional external link
   role: Designer            # optional, shown on the write-up page
   tools: [Fusion 360, TIG]  # optional
   outcome: …                # optional
   order: 2                  # optional, lower = earlier
   draft: true               # optional, hides it
   ---
   ```

3. Write the write-up below the second `---` in normal Markdown. If you leave it empty, the card has no write-up page and links to `link:` instead, if you set one.

**Nested projects:** make a folder rather than a file. The folder's `index.md` holds that project's own tags and write-up, and every other `.md` file or sub-folder inside it becomes a sub-project. You can nest to any depth.

**Images:** put them in `docs/images/` and start the path with `/images/`, e.g. `image: /images/bike-frame.jpg` or `![Test rig](/images/rig.jpg)` in the write-up. A leading `/` means "from the site folder", so the same path works from any `.md` file at any depth. Paths without the leading `/` are still relative to the `.md` file. Use lowercase names with dashes: GitHub Pages treats `Photo.JPG` and `photo.jpg` as different files, even though Windows doesn't. For a name with spaces, wrap the write-up path in `< >`: `![Trip](</images/Road Trip.png>)`.

**Linking between projects:** link to the other `.md` file (`[gearbox](../gearbox-housing.md)`). On the site, that becomes a link to the project's page.

Files and folders whose names start with `_` are ignored.

## Catalog page (`/catalog/`)

A second design of the site, in the style of an industrial supply catalog. It lives in `docs/catalog/` and reads the same Markdown files through `content/index.json`, so there is nothing extra to keep in sync. Preview it at http://localhost:8000/catalog/.

- **Catalog numbers:** top-level projects are numbered `KP-001`, `KP-002`… in their `order`, and sub-projects `KP-002.1` and so on. Set `no: KP-010` to fix a number.
- **Extra tags it uses** (all optional, and ignored by the main homepage):
  ```
  short: Minuteman FSAE                 # short name for breadcrumbs
  point: One bullet point per line      # repeat for each bullet
  photo: /images/x.jpg | Caption | Alt text   # one line per photo; the first is the card image
  note: 62, 45, Balloon callouts key each tube   # a pin on the photo above: x %, y %, label
  ```
  Without `photo:` lines, the page uses the `image:` tag as its only photo.
- **Placing pins:** open `/catalog/?annotate=1`, go to the project, choose **+ Annotate photo**, type the note and click the photo. **Copy notes** gives you `note:` lines to paste under that photo's `photo:` line. Pins you place are kept only in that browser until you paste them.
- **Site-wide text** (profile, skills, footer, keycap colour sets): `docs/catalog/catalog.json`.
- **Accent colours:** hover the colour strip at the top right and click it twice (or focus it and press Enter) to pick a keycap set. Each visitor's choice is remembered in their browser.

## Homepage: drawing set

The homepage (`docs/index.html`) is laid out as a released engineering drawing package: zoned sheet border, title block, a drawing register of project sheets, detail sheets for sub-projects, and photo "views" with balloon callouts. Its script, styles and settings live in `docs/drawing-set/`; it reads the same Markdown files as the catalog page, including the `photo:` and `note:` lines (notes become numbered balloons and the parts list). Preview it at http://localhost:8000/. The earlier homepage is kept at `classic.html` (with `project.html` for its project pages), and old `/drawing-set/` links redirect to the homepage.

- **Drawing numbers** are the same as the catalog's (`KP-002`, `KP-002.1` …). Sub-projects are detail sheets, opened from the tab row or at `#/sheet/fsae/1`.
- **Placing balloons:** open `/?annotate=1`, choose **+ Redline this view**, type the note and click the view. **Copy redlines (for .md)** gives you `note:` lines to paste under that photo's `photo:` line.
- **Site-wide text** (revisions shown in the header, profile, skills, general notes, finishes, sheet sizes): `docs/drawing-set/drawing-set.json`.
- **Finish (colour set):** hover the QC strip under the name, or the FINISH field in the title block, and click it twice (or focus it and press Enter).
- Logo style, typeface and ANSI/ISO sheet standard are constants at the top of `drawing-set.js`.

## Previewing locally

```
powershell -ExecutionPolicy Bypass -File scripts/serve.ps1
```

Open http://localhost:8000 and keep the window open. After saving a `.md` file, refresh the browser. The index rebuilds automatically, so there's no build step to remember. Use `-Port 8080` if port 8000 is busy.

The site needs this server (or GitHub Pages). Opening `index.html` directly can't load the project files.

## Publishing

Pushing to `main` runs `.github/workflows/pages.yml`, which builds the index and publishes `docs/`.

**One-time setting:** Settings → Pages → Build and deployment → Source: **GitHub Actions**.

You can also edit `.md` files directly on github.com. Committing there triggers the same deploy.

## Look and feel

Edit `docs/assets/theme.css` to change colours (light and dark), fonts, roundness and the background grid.
