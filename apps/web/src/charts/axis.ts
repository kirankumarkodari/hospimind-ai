const STEPS = [1, 2, 4, 5, 10];

/** Round axis values around the data: 571 to 648 gives 560, 600, 640 and a little room on top. */
export function niceAxis(
  min: number,
  max: number,
  maxSteps = 3,
): { ticks: number[]; domain: [number, number] } {
  const rough = Math.max(max - min, 1) / maxSteps;
  const power = 10 ** Math.floor(Math.log10(rough));
  // Whole numbers only: nobody occupies half a bed.
  const step = Math.max(1, (STEPS.find((item) => item * power >= rough) ?? 10) * power);
  const bottom = Math.floor(min / step) * step;
  const top = max + step / 4;
  const ticks: number[] = [];
  for (let tick = bottom; tick <= top; tick += step) ticks.push(tick);
  return { ticks, domain: [bottom, top] };
}
