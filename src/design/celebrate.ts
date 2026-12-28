import confetti from "canvas-confetti";

const MARIGOLD = ["#ffc21a", "#ff8a00", "#ff5a36", "#e52a62", "#ffffff"];

/** Two handfuls of petals, thrown from the bottom corners like at a wedding. */
export function throwPetals(): void {
  const shared = {
    particleCount: 70,
    spread: 62,
    startVelocity: 58,
    gravity: 0.9,
    colors: MARIGOLD,
    shapes: ["circle" as const],
    scalar: 1.25,
    disableForReducedMotion: true,
  };
  void confetti({ ...shared, angle: 62, origin: { x: 0, y: 0.95 } });
  void confetti({ ...shared, angle: 118, origin: { x: 1, y: 0.95 } });
}

export function popPetalsAt(x: number, y: number): void {
  void confetti({
    particleCount: 26,
    spread: 80,
    startVelocity: 24,
    gravity: 1.1,
    ticks: 70,
    colors: MARIGOLD,
    shapes: ["circle"],
    origin: { x: x / innerWidth, y: y / innerHeight },
    disableForReducedMotion: true,
  });
}
