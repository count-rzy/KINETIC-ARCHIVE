# Kinetic Archive · Act II

The visitor edits six impressions and leaves with a seventh. Drag horizontally across a print to alter it. Each change is visible in the print, its scale, the small six-ring mark in the index and, finally, the shape of one strand in **Afterimage**.

## Walking the exhibition

- Start at `/archive/`. Rotate the sculpture by dragging or using the arrow keys. The hidden fourth form, its keyboard reveal, Replay, Skip, Restore and the shared sound switch remain available.
- Follow **Enter exhibition**, scroll, or use the print index. The six fragments `#plate-1` through `#plate-6` open individual studies. The original `#archive`, `#prints` and `#lab` destinations still work. The portfolio link returns to `/#lab`.
- Drag a print sideways or use its scale. Arrow keys step by two, Shift increases the step to ten, Home and End reach the limits, and 0 restores the original. Tap, click or press Enter on a print to inspect it. Its wireframe follows the same parameter. Escape returns focus to the print.
- In Motion lab, move the field, set up to six characters, vary the type and alignment, and optionally play the synth. **Save print** renders a 2160 × 1440 PNG locally. The export uses finer strands than the screen preview and captures the current composition. It omits the controls and performance readings.
- Bookmarks use the original browser storage keys. Variations, words and field positions are temporary. Reloading restores the original editions. No image data is uploaded.

| Impression | Change | What moves |
| --- | --- | --- |
| Phase Shift | Tension | Bézier handles pull apart at the luminous joint |
| Red Matter | Phase | Crests slide between neighbouring ridges |
| Orbital Index | Aperture | Ellipse radii and the central opening change together |
| Soft Static | Dispersion | Seeded grains spread out from three lobes |
| Solar Fold | Horizon | A stepped band of light moves behind vertical panes |
| Contour Field | Elevation | A mountain emerges from the stack of contours |

## Curatorial decisions

The former archive repeated the opening composition of the portfolio, gave each image the same ripple, then separated the lab into four panels. There was little reason to continue from one study to the next. Here a line becomes a surface, an orbit, a cloud of grains, a horizon and a mountain. A strip of prints gives visitors a way to skip ahead. A quiet central composition at the third print interrupts the alternating walls.

The references below informed the sequence. No assets, components or interaction code were taken from them.

- [FUTURE / ME, More](https://github.com/WaTY-R/future-me/blob/main/src/more/MorePage.jsx) brings an opening motif back at the end of its chapters. The archive opens with a filament passing behind the sculpture and closes with filaments the visitor has altered.
- [Closer to Vermeer](https://www.vermeerdelft.nl/en/news/closer-to-vermeer-a-digital-exploration-of-the-finest-details) uses close looking to connect recurring details across paintings. Each wall here echoes a crop of its own print and points to a form that the next work takes up.
- [The Secret Annex](https://www.annefrank.org/en/anne-frank/secret-annex/) pairs a guided entrance with direct access to individual spaces. The archive keeps a short route to every work, even halfway through the sequence.
- [Google Arts & Culture, Pocket Gallery](https://artsandculture.google.com/project/pocket-gallery) offers short visits alongside deeper collection routes. The index and detail view support both speeds of looking.
- [Rafael Lozano-Hemmer, Pulse Room](https://www.lozano-hemmer.com/pulse_room.php) lets a visitor's contribution remain visible after the gesture ends. Here each change survives the move to another work and contributes to the final image. The site collects no biometric data.

## Runtime and verification

The original [vector light trail](exposure.svg) is rasterised once so the 13 fracture fragments can reuse a single decoded image. To reproduce the bundled asset from the repository root with the installed Next.js toolchain, run

```sh
node -e "require('sharp')('docs/exposure.svg',{density:144}).resize(2400,1350).webp({quality:94,alphaQuality:92}).toFile('public/exposure.webp')"
```

The archive uses native document scrolling and fragment history. Intersection observers select the current plate and suspend offscreen work. CSS view timelines coordinate the wall, title and print when supported. Other browsers receive the still layout. Reduced motion removes those transitions, hover shaders, continuous synth visuals and idle sculpture movement while keeping manual controls available.

A single existing WebGL renderer handles the sculpture and the visible unedited hover effect. If WebGL is unavailable, the sculpture still and original images remain. A deep link can reach the prints before the stage has mounted. Editing and export use Canvas 2D independently. While dragging, the painter previews fewer samples at 480 pixels, then restores the 960-pixel edition. The lab adapts its density and resolution to frame cadence. Audio starts only on request, using the existing mix and analyser.

Run `npm run check`, `npm test`, `npm run build` and `npm run check:export`. Serve the export with `npm start`. In another terminal use the following browser checks. They default to the local static server. Set `QA_URL` to use a different port.

| Command | Coverage |
| --- | --- |
| `node scripts/second-act.mjs` | Fragments, Back/Forward, trusted mouse and emulated touch, six rendered variations, reduced motion, WebGL fallback, field and PNG |
| `node scripts/archive-profile.mjs` | Separate local samples for the opening, programmed scroll and audio-reactive canvas. Records frame callbacks, WebGL clears and field draws in `qa-output/second-act/archive-profile.json` |
| `node scripts/interactions.mjs production` | Round trip, hover, all wireframes, bookmarks, focus, type controls, shared synth and telemetry |
| `node scripts/fourth-form.mjs --controls` | Charge cancellation, recovery, keyboard reveal, reduced motion, layouts and renderer fallback |
| `node scripts/sound.mjs` | Voice counts, cue order, suspension, mute and route cleanup |
| `node scripts/fracture.mjs` | Full fracture sequence, single renderer, restore, skip, replay and resource checks on both routes |

These checks exercise a local static export. Emulated touch and local timing samples cannot establish device ergonomics, speaker latency, real display cadence or live hosting behaviour.

## Local observations

The following samples used headless Chromium 159 on Intel Iris Xe via ANGLE, DPR 1. The phone column is a 390 × 844 emulated viewport on that same computer. The profile measured the opening for 3 seconds, a scripted scroll to the lab for 7.5 seconds and the running synth for 3.5 seconds. The fracture test separately sampled one replay without screencast encoding.

| Archive measurement | Desktop | Emulated phone |
| --- | ---: | ---: |
| Opening WebGL clears per second | 60.1 | 60.4 |
| Scroll frame callbacks per second | 54.6 | 60.0 |
| Scroll 95th percentile interval | 17.2 ms | 17.0 ms |
| Largest scroll gap | 595.7 ms | 37.6 ms |
| Synth field draws per second | 56.7 | 60.0 |
| Fracture replay frame callbacks per second | 29.5 | 41.8 |

The desktop profile used 1440 × 900 and the fracture test used 1366 × 768. The 60 FPS target remains out of reach in the fracture sample. The recording passed the existing timing checks for all five acts on both pages. No physical phone, Safari, Firefox, speaker output or public deployment was tested.
