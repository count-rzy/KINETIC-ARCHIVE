import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const works = [
  {
    title: "Phase Shift", category: "Light study", year: 2026, shaderPreset: "spectrum", likes: 128,
    description: "A single filament repeats across a dark field. Each copy trails the last by a fraction of a beat, turning a simple sine wave into a ribbon of light.",
  },
  {
    title: "Red Matter", category: "Material research", year: 2026, shaderPreset: "matter", likes: 96,
    description: "An imagined surface under pressure. Fine ridges catch a low red light as they fold into each other, somewhere between the texture of fabric and a geological survey.",
  },
  {
    title: "Orbital Index", category: "Spatial computing", year: 2025, shaderPreset: "orbit", likes: 152,
    description: "An atlas of impossible orbits. Translucent paths slip in and out of alignment around a single point, tracing the volume of an invisible object.",
  },
  {
    title: "Soft Static", category: "Generative systems", year: 2025, shaderPreset: "drift", likes: 87,
    description: "A field of particles moves through a simulated current. Small variations in density produce pockets of violet light and long, barely visible wakes.",
  },
  {
    title: "Solar Fold", category: "Optical study", year: 2025, shaderPreset: "solar", likes: 114,
    description: "The last light of a sunset, sampled through a stack of fluted glass. Each vertical slice refracts the same warm horizon at a different angle.",
  },
  {
    title: "Contour Field", category: "Digital terrain", year: 2024, shaderPreset: "terrain", likes: 73,
    description: "A landscape drawn entirely in cross sections. Thin lines crest and disappear into shadow, leaving the eye to fill in the space between them.",
  },
];

const notes = [
  ["mina.cho", "I kept coming back to Phase Shift. It feels like watching light through the window of a moving train.", "#00F0FF"],
  ["arno", "Try dragging the knot very slowly. The reflections are a whole second piece.", "#FF3366"],
  ["kei_ito", "The silence between those chords is my favorite part.", "#AB94FF"],
  ["lena.m", "Saving Contour Field for my next plotter study. I’d love to see it on paper.", "#FFB562"],
  ["noah", "Spent my lunch break making tiny waves in the dot grid.", "#00F0FF"],
];

async function seed() {
  await db.$transaction(async (tx) => {
    if ((await tx.showcaseItem.count()) === 0) {
      await tx.showcaseItem.createMany({ data: works.map((work, i) => ({ ...work, id: i + 1 })) });
    }
    if ((await tx.guestbookEntry.count()) === 0) {
      await tx.guestbookEntry.createMany({
        data: notes.map(([handle, message, badgeColor], i) => ({
          handle, message, badgeColor, createdAt: new Date(Date.now() - (i * 19 + 2) * 3600000),
        })),
      });
    }
  });
  console.log("Archive ready:", await db.showcaseItem.count(), "works /", await db.guestbookEntry.count(), "notes");
}

seed().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
