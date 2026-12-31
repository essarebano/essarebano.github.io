import { windowPosts, windowRails } from './layout.js';

export const sunlight = (time) => time !== 'night';
export const sunColor = (time) => (time === 'sunset' ? '#ffac55' : '#ffdf83');

// Only the upper glass between the monitor and the gathered curtain has
// a clear path over the front edge of the desk. Use the frame in both views.
const top = windowRails[2] - 3;
const bottom = windowRails[1] + 4;
const near = windowPosts[1] + 17;
const far = windowPosts[2] - 20;
const ground = 2.5;

// Trace parallel rays from a point on the glass to a given height.
function ray(z, y, height) {
  const drop = y - height;
  return [1 + drop * 0.97, height, z + drop * 0.32];
}
export const sunlightAt = (height, across = 0.5) =>
  ray(near + (far - near) * across, top, height);

// Seat Hammy where the centre of the beam warms his face.
const [x, , z] = sunlightAt(ground + 21);
export const sunSpot = { x, y: ground, z };

export const shafts = [
  [near, near + 3, 0.15],
  [near + 5, far - 6, 0.21],
  [far - 5, far - 2, 0.25],
  [far - 1, far, 0.15],
].map(([left, right, alpha]) => {
  const end = ray(right, top, ground);
  const start = ray(left, top, ground);
  return {
    alpha,
    beam: [ray(left, top, top), ray(right, top, top), end, start],
    pool: [ray(left, bottom, ground), ray(right, bottom, ground), end, start],
  };
});
