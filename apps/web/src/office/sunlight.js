// Shafts through the upper panes, split by the window frame. The same
// corners locate the warm patch in both rooms and Hammy's seat on the rug.
export const sunSpot = { x: 100, y: 2.5, z: 182 };
export const sunlight = (time) => time !== 'night';
export const sunColor = (time) => (time === 'sunset' ? '#ffac55' : '#ffdf83');
export const shafts = [
  [116, 125, 0.11],
  [129, 132, 0.18],
  [140, 164, 0.16],
  [166, 171, 0.22],
].map(([left, right, alpha]) => {
  const pane = (z) => [6, 134, z];
  const ground = (z, offset) => [
    sunSpot.x + offset,
    sunSpot.y,
    sunSpot.z + z - 152 + offset * 0.27,
  ];
  return {
    alpha,
    beam: [pane(left), pane(right), ground(right, 10), ground(left, 10)],
    pool: [
      ground(left, -16),
      ground(right, -16),
      ground(right, 21),
      ground(left, 21),
    ],
  };
});
