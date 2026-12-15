# Suren Ayvazyan / RZY

![RZY portfolio and the Flux Knot sculpture](public/social.png)

A personal portfolio of full-stack, creative and AI-assisted engineering. The home page connects six projects with the design decisions behind them. The [Kinetic Archive](app/archive/page.tsx) keeps the original procedural prints, wireframes, interactive sculptures, variable type, magnetic field, audio synth and performance readouts.

## Run locally

Use Node.js 22.14+ or 24 with npm. The Pages workflow uses Node 24. Local verification also ran on Windows with Node 26.13.1.

```sh
npm ci
npm run dev -- --port 3001
```

Open [the development server](http://127.0.0.1:3001/) or [the archive](http://127.0.0.1:3001/archive/). If dependencies are already installed, skip the install. Development uses the domain root and writes to `.next-dev/`.

## Build and preview the Pages export

```sh
npm run check
npm test
npm run build
npm run check:export
npm start
```

Open [the production preview](http://127.0.0.1:4173/KINETIC-ARCHIVE/) or [its archive](http://127.0.0.1:4173/KINETIC-ARCHIVE/archive/). The local preview serves files from `out/` on loopback. It returns a real 404 for missing files and paths outside the project. Set `PORT` to change the preview port. Stop it with Ctrl+C.

Only the **contents of `out/`** belong on the host. The export includes HTML, styles, fonts, scripts, shader code, artwork, metadata assets and a 404 page. There is no Node.js runtime, server API, remote font service or database on the host. Opening the HTML through `file://` will bypass the required project path.

## GitHub Pages

The target is [count-rzy.github.io/KINETIC-ARCHIVE/](https://count-rzy.github.io/KINETIC-ARCHIVE/). This is the configured address. Publication requires a separate repository action.

- [next.config.ts](next.config.ts) enables [static export](https://nextjs.org/docs/15/app/guides/static-exports), directory indexes and unoptimized local images. Next.js prefixes its bundles using [basePath](https://nextjs.org/docs/15/app/api-reference/config/next-config-js/basePath). [lib/site.ts](lib/site.ts) supplies the project URL and the same prefix for native links, CSS artwork, image files and canvas sources. Rebuild after a URL change.
- [pages.yml](.github/workflows/pages.yml) installs with the lockfile, type-checks, runs unit tests, builds and validates the export before uploading `out/`. Only the deployment job has Pages and identity-token write permissions. It uses the built-in GitHub Pages environment.
- When publication is authorized, select **Settings → Pages → Build and deployment → Source → GitHub Actions** in the repository. The workflow publishes on pushes to `main` or a manual run on `main`. A manual run on a different branch only builds and checks the artifact. See [GitHub’s Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
- No personal token, GitHub sign-in inside the site, separate hosting branch or committed build output is needed.

## Browser checks

With the static preview running, use another terminal.

```sh
npm run qa:pages
```

This runs the export check and Playwright suites, measures a scroll sample, and generates a local visual review at `qa-output/report.html` with desktop and mobile screenshots. Reports remain in the ignored `qa-output/` directory. A local Chrome, Edge or compatible Playwright Chromium is required. The scripts do not download a browser. Set `QA_BROWSER` to override the channel or `QA_URL` to point to another local preview including the path prefix.

| Command | Coverage |
| --- | --- |
| `npm run check:export` | Both route indexes, 404 page, metadata, folder prefix, styles, local references and public files |
| `npm run qa -- production` | WebGL activity, context loss and recovery, fallback, galleries, touch, dialogs and retired APIs |
| `node scripts/journey.mjs` | Six stops, pin distance, keyboard, fragment reloads, history, resizing and content changes |
| `node scripts/interactions.mjs production` | Scroll typography, archive round trip, one shared renderer, wireframes, bookmarks, type, sound and telemetry |
| `node scripts/accessibility.mjs production` | Responsive layouts, reduced motion, focus, skip link, keyboard dialogs and static HTML with JavaScript disabled |
| `npm run qa:scroll -- production` | Local scroll timings by section and long animation frames when supported |

The browser tests use device emulation. Their performance samples describe the test machine only. They do not establish WCAG conformance or physical-device performance.

## Content and rendering

[Project data](data/projects.ts), [profile and route](data/profile.ts) and [art studies](data/studies.ts) are local and typed. No GitHub requests are made to render the site. Refresh the project descriptions against the linked sources before changing statuses.

| Source | Scope |
| --- | --- |
| [DevChat](https://github.com/count-rzy/DevChat/tree/dev) | Pre-release messenger. End-to-end encryption remains unfinished. |
| [Last Train](https://github.com/count-rzy/diamondtime-train) | Local-first focus timer and [experimental Windows build](https://github.com/count-rzy/diamondtime-train/releases/tag/v1.0.0-exp.1) |
| [DEAD SIGNAL](https://github.com/count-rzy/blackout) | [Browser game](https://count-rzy.github.io/blackout/) and [Windows release](https://github.com/count-rzy/blackout/releases/tag/v1.0.0) |
| [Interactive Atlas](https://github.com/count-rzy/nice-atlas) | [Interactive SVG geography site](https://count-rzy.github.io/nice-atlas/) |
| [Easy Learn](https://github.com/artushbagratunyan/easy-learn/tree/dev) | Team project. One playable HTML mission in the integration branch. |
| [Kinetic Archive](https://github.com/count-rzy/KINETIC-ARCHIVE) | Original creative coding exhibition |
| [RZY profile](https://github.com/count-rzy/count-rzy) | Public profile, workflow and contacts |

GSAP drives scroll effects and the shared ticker. Desktop gets Lenis and a pinned project gallery. Touch, short screens and reduced motion use native scrolling. The WebGL2 scene loads after the initial HTML, pauses offscreen, caps pixel ratio and changes rendering quality with measured frame cadence. A local still covers startup and context loss. In the archive, hovering a visible print borrows the offscreen renderer. Audio is opt-in. Bookmarks stay in browser storage.

Use `npm run art` to regenerate the six prints. With the preview running, `node scripts/first-look.mjs --posters --social` regenerates the three fallback renders and the social card from the live WebGL scene. Rebuild to include updated media.

## Media credits

- DevChat and Easy Learn use WebP renders of original [DevChat](docs/devchat.svg) and [Easy Learn](docs/easy-learn.svg) illustrations. The Kinetic Archive cover is the procedural study *Phase Shift*.
- The [Last Train screenshot](https://github.com/count-rzy/diamondtime-train/blob/main/docs/media/readme/carriage.png) comes from COUnT’s project. Its [credits](https://github.com/count-rzy/diamondtime-train#credits) acknowledge Sonya (Ryuko) for contributions and guidance and Hayko (KernelPanicKid) for the Linux version.
- The [DEAD SIGNAL cover](https://github.com/count-rzy/blackout/blob/main/docs/dead-signal.jpg) is © 2026 Suren Ayvazyan. Its [Apache 2.0 license](public/work/dead-signal-LICENSE.txt) and [notice](public/work/dead-signal-NOTICE.txt) accompany the image.
- [Geirangerfjord from Ørnesvingen](https://commons.wikimedia.org/wiki/File:Geirangerfjord_from_%C3%98rnesvingen,_2013_June.jpg) by Ximonic (Simo Räsänen) is used under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The file is the [atlas copy](https://github.com/count-rzy/nice-atlas/blob/main/photos/norway.jpg), framed with CSS.

## Archived database experiment

The previous API handlers live outside the App Router in [legacy/](legacy/). Neither the public app nor the CI build imports them. The schema, optional preparation scripts and any existing ignored SQLite data remain separate. No install, dev, build, preview or QA script seeds, migrates or writes the database.

For maintenance of the old experiment only, the optional `db:prepare` script requires `prisma@6.19.3` and `@prisma/client@6.19.3` installed locally. They are outside the site’s dependency graph. That command synchronizes the schema and seeds empty tables. It is unnecessary for the portfolio.
