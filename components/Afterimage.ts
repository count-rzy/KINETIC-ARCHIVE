import { studies } from "@/data/studies";

export type FieldPoint = { x: number; y: number };
export const printWidth = 2160;
export const printHeight = 1440;
const { PI, cos, sin, exp } = Math;

// A braid on an elliptical torus. Each study changes the twist of its own
// band. The lattice and all six bands pass through the same magnetic lens.
export function weave(
  g: CanvasRenderingContext2D, point: FieldPoint, values: number[], levels: number[], quality: number
) {
  const w = 1200, h = 800;
  const mx = point.x * w, my = point.y * h;
  const samples = [80, 112, 160, 280][quality];
  const threads = [8, 12, 18, 28][quality];
  g.save();
  g.setTransform(g.canvas.width / w, 0, 0, g.canvas.height / h, 0, 0);
  g.fillStyle = "#06070b";
  g.fillRect(0, 0, w, h);
  const light = g.createRadialGradient(mx, my, 0, mx, my, 480);
  light.addColorStop(0, "#1d2534");
  light.addColorStop(1, "#06070b");
  g.fillStyle = light;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#c4d5ff";
  g.beginPath();
  for (let x = 12; x < w; x += 24) for (let y = 16; y < h; y += 24) {
    const dx = x - mx, dy = y - my;
    const pull = exp(-(dx * dx + dy * dy) / 41000);
    const radius = .95 + pull * 1.8;
    const cx = x + dx * pull, cy = y + dy * pull;
    g.moveTo(cx + radius, cy);
    g.arc(cx, cy, radius, 0, PI * 2);
  }
  g.globalAlpha = .35;
  g.fill();
  g.globalCompositeOperation = "lighter";
  g.lineJoin = "round";
  for (const [i, study] of studies.entries()) {
    const shift = values[i] * .01;
    const phase = i * PI / 3 + shift * 1.5;
    const energy = levels[i];
    g.strokeStyle = study.color;
    // The translucent, wide underdrawing keeps a halo even at low detail.
    for (let j = -1; j < threads; j++) {
      const s = j < 0 ? 0 : j / (threads - 1) - .5;
      g.beginPath();
      for (let k = 0; k < samples; k++) {
        const a = 2 * PI * k / samples;
        const twist = 3 * a + phase + s * 1.18 + (shift + energy * .48) * sin(2 * a + i);
        const depth = sin(twist);
        const r = (105 + energy * 26) * cos(twist) + 32 * sin(2 * a + phase) + 35 * s;
        const x = 600 + (454 + r) * cos(a) + depth * 85 - 70 * sin(a);
        const y = 400 + (233 + r * .82) * sin(a) + depth * 36 - 100 * cos(a);
        const dx = x - mx, dy = y - my;
        const pull = exp(-(dx * dx + dy * dy) / 41000);
        g.lineTo(x + dx * pull, y + dy * pull);
      }
      g.closePath();
      g.lineWidth = j < 0 ? 30 : 1.12;
      g.globalAlpha = j < 0 ? .04 : .18 + .48 * (2 * s) ** 6 + .65 / threads;
      g.stroke();
    }
  }
  g.restore();
}

// Typeset once at print resolution. Both the preview and the download use
// these exact pixels, independent of device pixel ratio and field quality.
export function typeset(canvas: HTMLCanvasElement, word: string, axes: number[]) {
  const g = canvas.getContext("2d");
  if (!g) return;
  const [weight, slant, tracking] = axes;
  const font = `oblique ${-slant}deg ${weight} 432px "Recursive Variable", sans-serif`;
  g.font = font;
  g.letterSpacing = tracking * 4.32 + "px";
  const { actualBoundingBoxLeft: left, actualBoundingBoxRight: right,
    actualBoundingBoxAscent: top, actualBoundingBoxDescent: bottom } = g.measureText(word);
  const scale = Math.min(1, .78 * printWidth / Math.max(1, left + right));
  const padding = 18;
  canvas.width = Math.ceil((left + right) * scale) + 2 * padding;
  canvas.height = Math.ceil((top + bottom) * scale) + 2 * padding;
  canvas.style.width = (canvas.width / printWidth * 100) + "%";
  g.scale(scale, scale);
  g.font = font;
  g.letterSpacing = tracking * 4.32 + "px";
  g.fillStyle = "#faf9f2";
  g.shadowColor = "#07080bc9";
  g.shadowBlur = 14;
  g.fillText(word, left + padding / scale, top + padding / scale);
}

export function proof(
  text: HTMLCanvasElement, align: number, point: FieldPoint, values: number[], levels: number[]
) {
  const canvas = document.createElement("canvas");
  canvas.width = printWidth;
  canvas.height = printHeight;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Canvas unavailable");
  weave(g, point, values, levels, 3);
  const gutter = Math.round(.06 * printWidth);
  const x = gutter + Math.round((printWidth - 2 * gutter - text.width) * align / 2);
  g.drawImage(text, x, Math.round((printHeight - text.height) / 2));
  return canvas;
}
