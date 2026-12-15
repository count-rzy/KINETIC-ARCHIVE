// A fixed part of each leg keeps short sections reachable on a compact rail.
// The remaining distance reflects the actual layout, including pin spacers.
export function stopsAt(offsets: number[], limit: number) {
  const max = Math.max(1, limit);
  const end = Math.min(1, offsets[offsets.length - 1] / max);
  return offsets.map((offset, i) => {
    const y = Math.max(0, Math.min(max, offset));
    return { y, position: .74 * i / (offsets.length - end) + .26 * y / max };
  });
}

export function locate(stops: ReturnType<typeof stopsAt>, max: number, scroll: number) {
  const y = Math.min(max, Math.max(0, scroll));
  const active = stops.reduce((last, stop, i) => y >= stop.y - 2 ? i : last, 0);
  const from = stops[active], to = stops[active + 1] ?? { y: max, position: 1 };
  const ratio = Math.max(0, Math.min(1, (y - from.y) / Math.max(1, to.y - from.y)));
  return { active, travel: y >= max - 1 ? 1 : from.position + (to.position - from.position) * ratio };
}
