import {
  context2d,
  start,
  rect,
  star,
  rand,
  oval,
  gradient,
  glow,
} from './pixel';

// Also used for the snapshots pinned on the wall.
export function landscape(canvas, night) {
  canvas.width = 480;
  canvas.height = 300;
  start(context2d(canvas), 32);
  const hues = night
    ? ['#191b45', '#414793', '#bb739d', '#ffbb96']
    : ['#392c70', '#965196', '#f58082', '#ffd287'];
  rect(0, 0, 480, 240, gradient(0, 0, 0, 208, hues));
  for (let i = 0; i < 340; i++) {
    let x = rand() * 480,
      y = rand() * 137;
    if (i % 31 === 0) star(x, y, '#ffdaac', 2);
    else rect(x, y, 1, 1, '#ffffff77');
  }
  const x = night ? 147 : 333,
    y = night ? 87 : 139;
  glow(x, y, 80, '#ffac70', 0.6);
  oval(x, y, night ? 17 : 32, night ? 17 : 32, '#fff1ba');
  if (night) oval(x - 6, y - 4, 14, 14, '#534d93');
  for (let i = 0; i < 20; i++) {
    let x = rand() * 480,
      y = 63 + rand() * 96;
    for (let j = 0; j < 6; j++) {
      const w = rand() * 56;
      rect(x - w / 2, y - j * 2, w, 2, j === 0 ? '#ffd99b80' : '#ffabb241');
    }
    rect(x + 12, y + 5, 29, 1, '#ffe6cc7a');
  }
  for (let s = 0; s < 4; s++) {
    const shade = (
      night
        ? ['#694382', '#493573', '#292854', '#1c193b']
        : ['#b2537a', '#783c75', '#492d63', '#271f48']
    )[s];
    let n = 0;
    for (let i = 0; i < 480; i++) {
      n = n * 0.96 + (rand() - 0.5) * 3;
      let h = Math.round(
        174 +
          24 * s +
          Math.cos(i * 0.03 + s * 3) * 14 +
          Math.sin(i * 0.059 + s) * 5 +
          n,
      );
      rect(i, h, 1, 300 - h, shade);
      if (s > 1 && rand() > 0.73) {
        let t = Math.floor(6 + rand() * (s === 2 ? 12 : 40));
        rect(i, h - t, 1, t, shade);
        for (let j = 0; j < t; j += 2) {
          let r = Math.round(j * 0.17 + rand() * 2);
          rect(i - r, h - t + j, 2 * r + 1, 2, shade);
        }
      }
    }
  }
}
