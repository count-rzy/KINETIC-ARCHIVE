export const studies = [
  ["Phase Shift", "Light study", "Overlapping blue and cyan Bézier curves twist into a luminous ribbon."],
  ["Red Matter", "Material research", "Red ridges fold across a dark surface as the phase of each wave shifts."],
  ["Orbital Index", "Spatial study", "Rotated silver ellipses trace a hollow orbit around a dark disc."],
  ["Soft Static", "Generative systems", "Thousands of violet particles form three lobes around an empty centre."],
  ["Solar Fold", "Optical study", "Vertical strips of amber and red refract a rising horizon."],
  ["Contour Field", "Digital terrain", "Fine green contour lines stack into a mountain above a dark plain."],
].map(([title, category, description], index) => ({ id: index + 1, title, category, description }));

export type Study = typeof studies[number];
