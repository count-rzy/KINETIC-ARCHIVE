// A parameter belongs to a print, from its first impression through to the lab.
export const studies = [
  {
    title: "Phase Shift", category: "Light study", color: "#72cfff", parameter: "Tension",
    caption: "Pull a thread of blue light taut. Where the curves meet, they burn white.",
    description: "Two sets of Bézier curves pass through the same narrow fold. Pulling the control points apart changes the width of the ribbon and the places where light collects.",
  },
  {
    title: "Red Matter", category: "Material research", color: "#ff7465", parameter: "Phase",
    caption: "A thread becomes a surface. Push one wave past the next and watch the ridges rise.",
    description: "Close red lines register two waves at once. A small delay between their crests moves the bright seams across the surface like a fold in hot metal.",
  },
  {
    title: "Orbital Index", category: "Spatial study", color: "#cedaf0", parameter: "Aperture",
    caption: "Let the surface turn in on itself. Open a space at its centre.",
    description: "Each silver ellipse turns a fraction farther than the last. Change the opening and follow the two places where the paths crowd together.",
  },
  {
    title: "Soft Static", category: "Generative systems", color: "#c6a1ff", parameter: "Dispersion",
    caption: "Break the orbit into grains. Even scattered, they remember the curve.",
    description: "A repeating sequence of random numbers places 83,000 particles around three lobes. Dispersion changes their reach while keeping the same seed.",
  },
  {
    title: "Solar Fold", category: "Optical study", color: "#ffad62", parameter: "Horizon",
    caption: "Gather the grains into a band of amber. Lift the light behind the glass.",
    description: "Each narrow pane takes a separate reading of a curved horizon. Raise or lower it and watch the light step from strip to strip.",
  },
  {
    title: "Contour Field", category: "Digital terrain", color: "#74e6c1", parameter: "Elevation",
    caption: "Lift the horizon until it becomes a mountain. Carry its last line into the lab.",
    description: "A stack of green contours hides the lines behind it. Increasing the height brings a summit out of a flat field, one ridge at a time.",
  },
].map((study, index) => ({ ...study, id: index + 1 }));

export type Study = typeof studies[number];
