// Colors are little-endian ABGR, like the canvas pixels they replace.
const light = 0xffc9f6ff,
  dark = 0xff2d141c;

/** Draw a light and a dark line around the solid pixels of a sprite. */
export function traceSprite({ canvas }, target) {
  const { width, height } = canvas;
  target.canvas.width = width;
  target.canvas.height = height;
  target.drawImage(canvas, 0, 0);
  const image = target.getImageData(0, 0, width, height);
  const pixels = new Uint32Array(image.data.buffer);
  // The same threshold decides what a click can select.
  const solid = pixels.map((color) => (color >>> 24 > 145 ? 1 : 0));
  pixels.fill(0);
  for (const [reach, color] of [
    [3, dark],
    [2, light],
  ])
    for (let y = reach; y < height - reach; y++)
      for (let x = reach; x < width - reach; x++) {
        const at = y * width + x;
        const edge =
          solid[at] &&
          !(
            solid[at - 1] &&
            solid[at + 1] &&
            solid[at - width] &&
            solid[at + width]
          );
        if (!edge) continue;
        for (let v = -reach; v <= reach; v++)
          for (let u = -reach; u <= reach; u++)
            if (
              u * u + v * v <= reach * reach + 1 &&
              !solid[at + v * width + u]
            )
              pixels[at + v * width + u] = color;
      }
  target.putImageData(image, 0, 0);
}
