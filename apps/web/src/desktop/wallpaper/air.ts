/** A gust travels east across the park. Keep the phase in sync with paintLeaves. */
export function gust(x: number, z: number, seconds: number) {
  const q = seconds - 0.02 * x + 0.005 * z;
  return (
    0.16 +
    0.84 * (0.5 + 0.5 * Math.sin(q * 0.64 + 0.65 * Math.sin(q * 0.38))) ** 3
  );
}
