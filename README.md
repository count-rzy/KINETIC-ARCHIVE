# KINETIC // ARCHIVE

A local exhibition of six procedural prints, three interactive sculptures and four motion experiments. All fonts, shaders and fallback artwork ship with the project.

## Run

Use Node.js 22 or 24 and npm. From the directory containing package.json, run `npm ci`, then `npm run dev`. Open [localhost](http://localhost:3000). The database is created automatically at `prisma/dev.db`. First installation needs npm and the Prisma engines. No remote artwork or cloud database is needed.

For a local production run, stop the development server, run `npm run build`, then `npm start`. Both modes use port 3000 and the same Next.js cache directory. Keep dev dependencies installed for the local Prisma preparation scripts. Use one server at a time.

## Architecture

- Next.js 15 App Router, strict TypeScript, React 19 and Tailwind. A dynamic server page reads Prisma directly. SQLite is a persistent file. The startup command generates a matching Prisma client when needed, applies the schema without a data-loss override, then seeds empty tables transactionally.
- One GSAP ticker advances Lenis, manual R3F frames, the velocity marquee, hover rendering, telemetry and the audio analyser. ScrollTrigger controls scroll progress and desktop pinning. Framer Motion handles independent UI transitions and cursor springs. Flip moves the variable type specimen between alignments.
- One WebGL2 renderer serves both the R3F scene and the gallery. When the hero is offscreen, the hovered card borrows it for the RGB displacement pass. Canvas2D holds each print. Switching back to the sculpture restores the ordinary scene. Intersection observers and document visibility stop offscreen work.
- The quality controller samples render cadence every 1.3 seconds. At fewer than 48 frames per second it steps down. Four windows above 57 permit recovery. DPR caps are 2, 1.35 and 1. Lower tiers skip the refracted studio reflection, iridescence and dispersion. The lowest tier also removes the animated background plane and clearcoat. The appearance uses analytical studio lighting and refracted inlays on a physical material, avoiding a separate full-scene transmission pass.
- Arrow keys rotate the focused sculpture and move the magnetic field. Use Tab to visit controls, Enter to inspect a work, and Escape to return. Touch and narrow displays use native snap scrolling. Reduced motion also disables the custom cursor, pinned movement and automatic rotation. The artwork remains available if WebGL fails.
- The guestbook accepts short plain-text entries and polls every 12 seconds while visible. A failed send preserves the draft. Bookmarks use a random per-browser ID stored locally and a hashed database key. Clearing site storage loses the browser’s saved state.

## Verification and artwork

Run `npm run check` and `npm test`. With the application running, `npm run qa -- development` or `npm run qa -- production` runs Playwright using installed Chrome. The label only selects the output folder. `npm run qa:scroll -- production` measures a full desktop wheel traversal separately. Use a local checkout and local database. Browser verification creates its own temporary guestbook entry and bookmark, then removes them. Screenshots and measurements go to `qa-output/`.

With the local production server running, `node scripts/accessibility.mjs production` exercises viewport changes, reduced motion, high DPR and offline rollback. `node scripts/interactions.mjs production` checks live updates, reloading bookmarks and keyboard interaction. Run browser suites serially against a disposable local instance to isolate performance samples and database changes.

Open [the verification report](qa-output/report.html) for screenshots and measurements from this checkout. `node scripts/report.mjs` uses the saved development and production results and initial captures. `node scripts/review.mjs` checks each linked image in Chrome.

Use `npm run art` to bake all six Canvas2D programs to local WebP files. With the app running, `node scripts/first-look.mjs --posters` exports the three fallback views from the WebGL renderer. The drawing buffer is preserved only for this export.

## Operating limits

SQLite needs a persistent writable disk. The request limiter is process-local. Without a trusted reverse proxy the local server uses one shared write quota per method. Set `TRUST_PROXY=1` only behind a proxy that replaces X-Real-IP. The app has no account system or moderation workflow. Public deployment, a multi-instance database and shared rate limiting are outside the local verification.
