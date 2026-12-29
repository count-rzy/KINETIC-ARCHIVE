# Suren Ayvazyan / RZY

![RZY portfolio and the Flux Knot sculpture](public/social.png)
https://rzy.is-a.dev/
A personal portfolio of full-stack, creative and AI-assisted engineering. The home page connects eight selected projects with the design decisions behind them and links to the independent GPT // EVOLUTION atlas. The [Kinetic Archive](app/archive/page.tsx) keeps the original procedural prints, wireframes, interactive sculptures, variable type, magnetic field, audio synth and performance readouts.

In [Act II](docs/ARCHIVE-SECOND-ACT.md), drag each print to alter its geometry. The six settings shape **Afterimage**, a seventh work you can typeset, bend and save as a PNG in Motion lab.

**Language:** The portfolio supports English (default) and Russian via the header selector; the preference is stored locally. The separate Kinetic Archive exhibition retains its original English interface.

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

Open [the production preview](http://127.0.0.1:4173/) or [its archive](http://127.0.0.1:4173/archive/). The local preview serves files from `out/` on loopback. It returns a real 404 for missing files and paths outside the project. Set `PORT` to change the preview port. Stop it with Ctrl+C.

Only the **contents of `out/`** belong on the host. The export includes HTML, styles, fonts, scripts, shader code, artwork, metadata assets and a 404 page. There is no Node.js runtime, server API, remote font service or database on the host. Opening the HTML through `file://` will bypass the required project path.

## Cloudflare Pages

The canonical public address is **[rzy.is-a.dev](https://rzy.is-a.dev/)** after the custom domain is activated in Cloudflare Pages. The underlying Cloudflare Pages project remains at `https://rzy-portfolio.pages.dev/`. The is-a.dev registry points `rzy.is-a.dev` to that project via CNAME. The custom domain also needs to be attached to the Pages project (see the [is-a.dev Cloudflare Pages guide](https://docs.is-a.dev/guides/cloudflare-pages/)); DNS registration alone is not enough. GitHub remains the source repository; Cloudflare builds the static site automatically from `main`.

1. Sign into [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages), create a **Pages** project and select **Import an existing Git repository**. Grant access to `count-rzy/KINETIC-ARCHIVE` only if offered.
2. Choose project name `rzy-portfolio` and production branch `main`.
3. Select **Next.js (Static HTML Export)**; build command `npm run build`; build output `out`; root directory `/`. Set `NODE_VERSION=24` to match GitHub CI.
4. Deploy. The public site should serve `/` and `/archive/` with no `/KINETIC-ARCHIVE/` prefix. If the exact hostname is unavailable, update `lib/site.ts` and `scripts/check-export.mjs` to the assigned hostname before publishing it as canonical.

[next.config.ts](next.config.ts) enables static export, directory indexes and unoptimized local images; [lib/site.ts](lib/site.ts) sets the public canonical URL and root-relative asset paths. [GitHub CI](.github/workflows/pages.yml) installs dependencies, checks types and unit tests, builds and verifies the export. Publishing is handled by Cloudflare after repository access is authorized. No server API, database, personal access token or runtime backend is required.

## Browser checks

With the static preview running, use another terminal.

```sh
npm run qa:pages
```

This runs the export check and Playwright suites, measures a scroll sample, and generates a local visual review at `qa-output/report.html` with desktop and mobile screenshots. Reports remain in the ignored `qa-output/` directory. A local Chrome, Edge or compatible Playwright Chromium is required. The scripts do not download a browser. Set `QA_BROWSER` to override the channel or `QA_URL` to point to another local preview at the target site URL.

| Command | Coverage |
| --- | --- |
| `npm run check:export` | Both route indexes, 404 page, metadata, root URLs, styles, local references and public files |
| `npm run qa -- production` | WebGL activity, context loss and recovery, fallback, galleries, touch, dialogs and retired APIs |
| `node scripts/journey.mjs` | Six stops, pin distance, keyboard, fragment reloads, history, resizing and content changes |
| `node scripts/interactions.mjs production` | Scroll typography, archive round trip, one shared renderer, wireframes, bookmarks, type, sound and telemetry |
| `node scripts/second-act.mjs` | Print navigation, mouse, touch, keyboard, fallback, parameter changes and PNG export |
| `node scripts/archive-profile.mjs` | Archive frame callbacks, WebGL scene clears and live canvas draws on the local export |
| `node scripts/accessibility.mjs production` | Responsive layouts, reduced motion, focus, skip link, keyboard dialogs and static HTML with JavaScript disabled |
| `npm run qa:scroll -- production` | Local scroll timings by section and long animation frames when supported |
| `node scripts/desktop-scroll.mjs` | Wheel-driven highlighting, measured pin distance, short windows, live resize, touch and reduced motion |

The browser tests use device emulation. Their performance samples describe the test machine only. They do not establish WCAG conformance or physical-device performance.

### FUTURE / ME gallery review

The project detail includes a second visual: a lightweight HTML/CSS reinterpretation of the WaTY × RZY connecting nameplates from the original /more chapter. It reuses the local composite cover for the turbine and links to the live interactive scene, without new remote assets or runtime dependencies.


These Chrome captures show the last gallery position on the published six-project site and in the seven-project export. The detail view credits both collaborators. The images below are documentation only.

| Viewport | Before | Project 07 | Case study |
| --- | --- | --- | --- |
| 1440 × 900 | [Projects 05–06](docs/future-me/desktop-before.webp) | [Projects 06–07](docs/future-me/desktop-gallery.webp) | [Desktop dialog](docs/future-me/desktop-detail.webp) |
| 390 × 844, emulated touch | [Project 06](docs/future-me/mobile-before.webp) | [Project 07](docs/future-me/mobile-gallery.webp) | [Mobile dialog](docs/future-me/mobile-detail.webp) |

## Content and rendering

[Project data](data/projects.ts), [profile and route](data/profile.ts) and [art studies](data/studies.ts) are local and typed. No GitHub requests are made to render the site. Refresh the project descriptions against the linked sources before changing statuses. This catalog was reviewed on 29 December 2026; the gallery orders projects by engineering scope and complexity; published source, downloadable releases and production deployment are distinct states.

| Source | Scope |
| --- | --- |
| [DevChat](https://github.com/count-rzy/DevChat) | Alpha source (22 Dec); local development only, with [security and release limitations](https://github.com/count-rzy/DevChat/blob/main/RELEASE_STATUS.md). Audited E2EE and production readiness remain open. |
| [Easy Learn](https://github.com/artushbagratunyan/easy-learn) | Team project. [v1.0.0 source release](https://github.com/artushbagratunyan/easy-learn/releases/tag/v1.0.0): 29/29 missions across four worlds and a final capstone, persistent guest progress and server validation. [Presentation launcher](https://github.com/artushbagratunyan/easy-learn/blob/main/Start-Presentation.cmd), [CI](https://github.com/artushbagratunyan/easy-learn/actions/runs/52594386544). Suren leads frontend, architecture and new content; Artush owns backend and independent acceptance. Public hosting, physical-device acceptance and independent security review remain follow-up work. |
| [DEAD SIGNAL](https://github.com/count-rzy/blackout) | Two chapters (PSX forest and bodycam-inspired Below the Signal in the quarry and bunker); [browser game](https://count-rzy.github.io/blackout/) and [Windows / Android v1.1.0](https://github.com/count-rzy/blackout/releases/tag/v1.1.0). Android APK uses a debug signature; device checks were emulated. |
| [Last Train](https://github.com/count-rzy/diamondtime-train) | Local-first focus timer; [Windows x64 portable v1.5.0](https://github.com/count-rzy/diamondtime-train/releases/tag/v1.5.0) with a published ZIP. In-app backup restoration is not implemented. |
| [Kinetic Archive](https://github.com/count-rzy/KINETIC-ARCHIVE) | Original creative coding exhibition |
| [Ventum](https://github.com/Aramo03/ventum-project) | [Live storefront](https://ventum.am/) for Textile and Baby. Team project; Suren contributed gateway UI and motion, JWT/admin analytics API work and cart/order scaffolding. |
| [Interactive Atlas](https://github.com/count-rzy/nice-atlas) | [Interactive SVG geography site](https://count-rzy.github.io/nice-atlas/): three continents, 12 regions, 55 countries, and America on Paper. |
| [FUTURE / ME](https://github.com/WaTY-R/future-me) | [Davit Ayvazyan’s personal site](https://waty-r.github.io/future-me/), developed by Davit Ayvazyan (WaTY-R) × Suren Ayvazyan (RZY). The [Future Engine](https://waty-r.github.io/future-me/more/) comes apart by touch or keyboard. Both pages support reduced motion. |
| [GPT // EVOLUTION](https://github.com/count-rzy/GPT-EVOLUTION) | [Bilingual interactive model atlas](https://count-rzy.github.io/GPT-EVOLUTION/), linked separately from the gallery. Dossiers distinguish announcement, API and ChatGPT availability; unknown values and author interpretation are marked in the [source notes](https://github.com/count-rzy/GPT-EVOLUTION/blob/main/ATLAS.md). |
| [RZY profile](https://github.com/count-rzy/count-rzy) | Public profile, workflow and contacts |

GSAP drives scroll effects and the shared ticker. Wide desktops with a fine pointer and hover use Lenis. The gallery pins only when its heading, controls, tallest project and a usable cover fit the viewport. Changes in size or text wrapping trigger a new measurement. Touch, narrow screens and reduced motion use native scrolling. The WebGL2 scene loads after the initial HTML, pauses offscreen, caps pixel ratio and changes rendering quality with measured frame cadence. A local still covers startup and context loss. In the archive, hovering a visible print borrows the offscreen renderer. Audio is opt-in. Bookmarks stay in browser storage.

Use `npm run art` to regenerate the six prints. With the preview running, `node scripts/first-look.mjs --posters --social` regenerates the three fallback renders and the social card from the live WebGL scene. Rebuild to include updated media.

## Media credits

- The DevChat banner uses its [actual application mark](https://github.com/count-rzy/DevChat/blob/10784adaee0cb9d655b7281959f4e9f9e2c15c54/frontend/public/branding/devchat-avatar.png) and an original CSS promotional composition; its details show browser captures from that source, with synthetic local demo messages and no real account or server data. [License](public/work/devchat-LICENSE.txt) and [trademark policy](https://github.com/count-rzy/DevChat/blob/main/TRADEMARK.md).
- The Easy Learn banner uses its [actual mark](https://github.com/artushbagratunyan/easy-learn/blob/65cd96b32114ce9ecb8004b58514990512bccf1e/frontend/public/brand-mark.png) and an original CSS promotional composition; its details show a local development-fixture capture of the real world-map interface. The team project is licensed under [MIT](public/work/easy-learn-LICENSE.txt).
- The Nice Atlas banner uses the geographic graphic cropped from an actual Europe region-selection capture from [source commit 7ccc5eb](https://github.com/count-rzy/nice-atlas/commit/7ccc5eba0a0ec5104fb05ad72eda15c82e0f211d), using its editorial typographic identity (no separate logo provided). [MIT license](public/work/atlas-LICENSE.txt); [Natural Earth map data](https://www.naturalearthdata.com/about/terms-of-use/).
- The Kinetic Archive cover is an exhibition triptych of original procedural studies: [Red Matter](public/print-2.webp), [Orbital Index](public/print-3.webp), and [Soft Static](public/print-4.webp). The details retain *Phase Shift*.
- The Last Train cover is an original CSS promotional poster using the [actual pixel-art depot](https://github.com/count-rzy/diamondtime-train/blob/v1.5.0/front/public/art/rail-depot.png), the [actual railway emblem](https://github.com/count-rzy/diamondtime-train/blob/v1.5.0/front/src/JourneyPages.jsx), and the project's Press Start 2P typeface ([OFL](public/work/last-train-font-OFL.txt)). [Last Train license](public/work/last-train-LICENSE.txt). The earlier bridge artwork and favicon remain in the repository. The [Last Train screenshot](https://github.com/count-rzy/diamondtime-train/blob/main/docs/media/readme/carriage.png) comes from COUnT’s project. Its [credits](https://github.com/count-rzy/diamondtime-train#credits) acknowledge Sonya (Ryuko) for contributions and guidance and Hayko (KernelPanicKid) for the Linux version.
- The [DEAD SIGNAL cover](https://github.com/count-rzy/blackout/blob/main/docs/dead-signal.jpg) is © 2026 Suren Ayvazyan. Its [Apache 2.0 license](public/work/dead-signal-LICENSE.txt) and [notice](public/work/dead-signal-NOTICE.txt) accompany the image. The redesigned cover uses the actual [Chapter II receiver room screenshot](https://github.com/count-rzy/blackout/blob/v1.1.0/docs/chapter-ii/bodycam/receiver.jpg), resized and encoded as WebP; [third-party asset credits](https://github.com/count-rzy/blackout/blob/v1.1.0/below/CREDITS.md).
- [Geirangerfjord from Ørnesvingen](https://commons.wikimedia.org/wiki/File:Geirangerfjord_from_%C3%98rnesvingen,_2013_June.jpg) by Ximonic (Simo Räsänen) was used in the previous Atlas cover (retained in the repository) under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The file is the [atlas copy](https://github.com/count-rzy/nice-atlas/blob/main/photos/norway.jpg), framed with CSS.
- The [FUTURE / ME cover](public/work/future-me.webp) pairs the [steel W](https://github.com/WaTY-R/future-me/blob/695ba1591bbf02dc6a7725631555c78e4d2dff13/public/waty.webp) with the [turbine](https://github.com/WaTY-R/future-me/blob/695ba1591bbf02dc6a7725631555c78e4d2dff13/public/more/engine.webp) and [hub mark](https://github.com/WaTY-R/future-me/blob/695ba1591bbf02dc6a7725631555c78e4d2dff13/public/mark.svg) from FUTURE / ME. Original assets © 2026 Davit Ayvazyan (WaTY-R) and Suren Ayvazyan (count-rzy), distributed with the [MIT license](public/work/future-me-LICENSE.txt). The cover and its clipped rotor share one local WebP.

- The [Ventum cover](public/work/ventum.webp) is a screenshot of the public [Ventum gateway](https://ventum.am/), captured 25 December 2026. Shown as a team-project portfolio reference; storefront imagery and brand remain with their respective rightsholders.

## Archived database experiment

The previous API handlers live outside the App Router in [legacy/](legacy/). Neither the public app nor the CI build imports them. The schema, optional preparation scripts and any existing ignored SQLite data remain separate. No install, dev, build, preview or QA script seeds, migrates or writes the database.

For maintenance of the old experiment only, the optional `db:prepare` script requires `prisma@6.19.3` and `@prisma/client@6.19.3` installed locally. They are outside the site’s dependency graph. That command synchronizes the schema and seeds empty tables. It is unnecessary for the portfolio.

## License

Copyright © 2026 Suren Ayvazyan (count-rzy). All rights reserved. The original portfolio materials are publicly viewable, but are not licensed for reuse, modification or redistribution without prior written permission, except as permitted by law or GitHub's terms. See [LICENSE](LICENSE). Third-party and separately licensed materials retain their existing licenses; see Media credits above.
