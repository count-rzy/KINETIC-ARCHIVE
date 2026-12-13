<div align="center">

<img src="./docs/kinetic-banner.svg" alt="KINETIC // ARCHIVE — an interactive journey through motion, form and code" width="100%" />

<br />

**An interactive exhibition at the intersection of design, motion and creative code.**

A spatial, scroll-driven web experience built with procedural artwork, reactive 3D objects, tactile motion and a living community archive.

<br />

![Next.js 15](https://img.shields.io/badge/Next.js-15-0A0A0C?style=flat-square&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-0A0A0C?style=flat-square&logo=react&logoColor=00F0FF)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-0A0A0C?style=flat-square&logo=typescript&logoColor=5FBDE8)
![Three.js](https://img.shields.io/badge/Three.js-WebGL2-0A0A0C?style=flat-square&logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-0A0A0C?style=flat-square&logo=greensock&logoColor=95FF80)
![Prisma](https://img.shields.io/badge/Prisma-SQLite-0A0A0C?style=flat-square&logo=prisma&logoColor=FF3366)

<br />

[Explore the experience](#01--the-experience) · [Discover the stack](#02--under-the-hood) · [Run locally](#03--quick-start) · [Quality checks](#04--verification)

</div>

---

## 01 / The experience

**KINETIC // ARCHIVE** is a collection of interactive experiments organized as one continuous journey. Typography introduces the space; motion connects its sections; a focused WebGL sculpture brings depth without turning the entire page into a 3D scene.

| | Experience |
| :--- | :--- |
| **01 — Origin** | Oversized kinetic typography, a custom preloader and three interactive procedural sculptures. |
| **02 — Manifesto** | Scroll-reactive marquees and a word-by-word editorial text reveal. |
| **03 — Archive** | Six original procedural works in a scroll-driven gallery with hover distortion, an inspection drawer and per-browser bookmarks. |
| **04 — Motion Lab** | Magnetic field interactions, variable-type controls, an opt-in audio synthesizer and live performance telemetry. |
| **05 — Community** | A persistent guestbook with optimistic feedback and fresh-entry polling. |
| **06 — Journey Map** | A five-checkpoint SVG route that follows the visitor through the page; compact navigation on touch screens. |

### Selected procedural studies

<table>
  <tr>
    <td width="33%" align="center"><img src="./public/print-1.webp" alt="Procedural study 01 — flowing cyan and blue ribbons" width="100%" /></td>
    <td width="33%" align="center"><img src="./public/print-2.webp" alt="Procedural study 02" width="100%" /></td>
    <td width="33%" align="center"><img src="./public/print-3.webp" alt="Procedural study 03" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><sub>STUDY / 001</sub></td>
    <td align="center"><sub>STUDY / 002</sub></td>
    <td align="center"><sub>STUDY / 003</sub></td>
  </tr>
</table>

<details>
<summary><b>View the remaining procedural works</b></summary>
<br />
<table>
  <tr>
    <td width="33%" align="center"><img src="./public/print-4.webp" alt="Procedural study 04" width="100%" /></td>
    <td width="33%" align="center"><img src="./public/print-5.webp" alt="Procedural study 05" width="100%" /></td>
    <td width="33%" align="center"><img src="./public/print-6.webp" alt="Procedural study 06" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><sub>STUDY / 004</sub></td>
    <td align="center"><sub>STUDY / 005</sub></td>
    <td align="center"><sub>STUDY / 006</sub></td>
  </tr>
</table>
</details>

> [!NOTE]
> These are locally generated, committed artwork previews—not external image-service dependencies. The complete motion and 3D experience runs in the browser.

## 02 / Under the hood

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Application** | Next.js 15 · React 19 · strict TypeScript | App Router, server rendering and typed components |
| **Design system** | Tailwind CSS · custom CSS | Fluid typography, responsive composition and theme tokens |
| **Motion** | GSAP · ScrollTrigger · Lenis · Framer Motion | Scroll choreography, transitions, gestures and UI feedback |
| **Spatial rendering** | Three.js · React Three Fiber · Drei · GLSL | Interactive sculptures and shader-driven gallery effects |
| **Persistence** | Prisma ORM · SQLite | Artwork metadata, guestbook entries and bookmarks |
| **Validation** | Zod · API routes | Input validation and basic request controls |
| **Browser verification** | Playwright | Interaction, responsiveness, keyboard and rendering scenarios |

### One rendering pipeline, not six competing canvases

The project shares **one WebGL2 renderer** between the hero sculpture and gallery hover effects. A common GSAP ticker coordinates animated systems rather than introducing independent perpetual loops everywhere.

Rendering is adaptive: the quality governor reacts to measured frame cadence and reduces expensive materials and pixel ratio when needed. Work outside the viewport can pause; an image-based fallback remains available if WebGL fails.

**Accessibility is intentional:** keyboard-operated controls, touch-friendly gallery navigation, focus handling and `prefers-reduced-motion` support are part of the implementation.

## 03 / Quick start

**Requirements:** Node.js **22 or 24**, npm, and a local environment capable of installing Prisma's engines.

```bash
git clone https://github.com/count-rzy/KINETIC-ARCHIVE.git
cd KINETIC-ARCHIVE
npm ci
npm run dev
```

Open **http://localhost:3000**.

The startup scripts prepare the local SQLite schema at `prisma/dev.db` and seed the six showcase items and starter guestbook entries. No cloud database or external 3D model download is required.

**Local production build**

```bash
npm run build
npm start
```

Run development and production servers **one at a time**; both use port 3000. Keep dependencies installed for Prisma startup scripts, and ensure the database directory is writable.

## 04 / Verification

```bash
# Static analysis and project checks
npm run check
npm test

# With the app running in another terminal:
npm run qa -- production
node scripts/journey.mjs

# Optional targeted inspection / performance checks
npm run qa:scroll -- production
node scripts/accessibility.mjs production
node scripts/interactions.mjs production
```

The browser suites use **Playwright with an installed Chrome browser** and expect the local application at port 3000. Execute the suites serially against a disposable local database; some scenarios create and remove temporary guestbook/bookmark data.

Reports, screenshots and performance traces are generated under `qa-output/` (ignored by Git). For local artwork regeneration, run `npm run art`.

<details>
<summary><b>How the Journey Map is tested</b></summary>

The focused browser script covers five checkpoint links, keyboard interaction, back/forward history, scroll progression, content-height changes, viewport changes, reduced-motion behavior and reload navigation.

```bash
node scripts/journey.mjs
```

This is a local browser test, **not** a claim that a hosted CI pipeline has executed.
</details>

## 05 / Project boundaries

This repository is currently designed as a **local-first interactive showcase**. It contains a functioning backend, but a public multi-user deployment needs additional operational controls.

- SQLite requires persistent writable storage; ephemeral serverless filesystems are not a suitable default.
- Rate limiting is process-local. Without a correctly configured trusted reverse proxy, requests share a local quota.
- The guestbook has input validation, but **no account system or moderation workflow**.
- Bookmarks are associated with a random browser-side ID—not an authenticated user account.
- `TRUST_PROXY=1` must only be used behind a proxy that **overwrites** `X-Real-IP`.

**Do not treat the presence of browser tests as a security audit or a guarantee of stable 60 FPS on every device.**

---

<div align="center">

### MADE TO BE EXPERIENCED, NOT JUST VIEWED.

**FORM / MOTION / INTERACTION**

Built by [**count-rzy**](https://github.com/count-rzy) · 2026

<sub>If you find the experiment interesting, a ⭐ on the repository is always appreciated.</sub>

</div>
