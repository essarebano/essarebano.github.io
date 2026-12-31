import { chairPose } from '../chair';
import { hammyAt } from '../hamster/routine';
import { plushPose } from '../hamster/mood';
import { group, box, rod, drum, shadow, ball } from './parts';
import { burst } from './burst';
/** @import { OfficeState } from '../state' */

const frame = '#30263b',
  chrome = '#74647a',
  fabric = '#624961';

/** @param {OfficeState} state */
export function seat(root, state, repaint) {
  const shade = shadow(root, 141, 2.4, 115, 83, 76, 0.58);
  const base = group(root, 'chair', 141, 2, 115);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4 + 0.5;
    const x = Math.cos(a) * 25,
      z = Math.sin(a) * 25;
    rod(base, [0, 10, 0], [x, 6, z], 2.6, frame);
    rod(base, [0, 12, 0], [x, 8, z], 1.3, chrome);
    const caster = group(base, '', x, 3.4, z);
    caster.rotation.y = -a;
    drum(caster, 0, 0, 0, 3.5, 6, frame).rotation.x = Math.PI / 2;
    drum(caster, 0, 0, 0, 2, 6.4, chrome).rotation.x = Math.PI / 2;
  }
  drum(base, 0, 16, 0, 5, 16, frame, 4.5);
  drum(base, 0, 25, 0, 3, 11, '#a494a2');
  drum(base, 0, 29, 0, 8, 5, frame, 10);
  const swivel = group(base);
  box(swivel, 0, 33, 0, 42, 7, 34, frame, 3);
  box(swivel, 0, 38, 1, 45, 9, 36, '#885563', 4);
  box(swivel, 0, 41, 1, 44, 4, 35, '#b07572', 1.9);
  const back = group(swivel, '', 0, 33, -14);
  back.rotation.x = -0.115;
  box(back, 0, 27, 0, 41, 57, 7, frame, 3.3);
  box(back, 0, 28, 2, 37, 52, 6, fabric, 2.8);
  for (let u = -15; u <= 15; u += 3)
    box(back, u, 42, 5, 0.7, 18, 0.6, '#875e72');
  box(back, 0, 62, 0, 27, 16, 10, fabric, 4);
  box(back, 0, 62, 4, 23, 12, 5, '#8a6879', 2.4);
  box(back, 0, 23, 6, 35, 25, 9, '#c84e41', 4);
  box(back, 0, 24, 8, 34, 23, 8, '#ff965f', 3.9);
  for (let u = -12; u <= 12; u += 6)
    for (let h = 18; h < 34; h += 6) ball(back, u, h, 12, 2, 2, 1, '#ffce89');
  for (const sign of [-1, 1]) {
    rod(back, [0, 20, -4], [sign * 15, 36, -4], 2, chrome);
    rod(swivel, [sign * 18, 33, 0], [sign * 23, 37, 0], 2, frame);
    rod(swivel, [sign * 23, 37, 0], [sign * 23, 54, 0], 1.7, chrome);
    box(swivel, sign * 23, 54, 1, 7, 5, 16, frame, 2);
    box(swivel, sign * 23, 56, 1, 7, 3, 16, chrome, 1.4);
  }
  box(back, 0, 11, -4, 5, 25, 4, chrome, 1.5);
  shadow(swivel, 0, 43, 5, 36, 24);
  // Away from the chair he has his own spot and shadow in the room.
  const roaming = group(root);
  const blob = shadow(roaming, 0, 0.5, 0, 46, 40);
  roaming.visible = false;
  // Draw the room first. The hamster hops onto the seat once it arrives.
  let toy;
  import('./plush')
    .then(({ plush }) => {
      toy = plush();
      toy.mesh.name = 'hamster';
      repaint();
    })
    .catch((error) => console.error('The hamster could not load', error));
  const drift = burst(root, state, [141, 2, 115]);
  return (yaw = 0) => {
    const now = performance.now();
    const { angle, lift, offset, sink } =
      state.motion && !state.reduceMotion
        ? chairPose(state.motion, now)
        : { angle: 0, lift: 0, offset: 0, sink: 0 };
    swivel.rotation.y = 1.075 + angle;
    swivel.position.y = -sink;
    base.position.set(141 + offset / 2, 2 + lift, 115 - offset / 2);
    shade.scale.setScalar(1 - lift / 350);
    shade.material.opacity = 0.58 - lift * 0.003;
    const doing = hammyAt(state, now);
    if (toy) {
      const { mesh, pose } = toy;
      const { spot } = doing;
      const parent = spot ? roaming : swivel;
      if (mesh.parent !== parent) parent.add(mesh);
      roaming.visible = Boolean(spot);
      if (spot) {
        roaming.position.set(spot.x, spot.y, spot.z);
        roaming.rotation.y = spot.yaw + Math.PI / 4;
        mesh.position.set(0, 0, 0);
        mesh.rotation.y = 0;
      } else {
        mesh.position.set(0, 0, 6);
        const { turn } = plushPose(doing.mood, doing.age, doing.from);
        mesh.rotation.y = turn;
      }
      mesh.castShadow = !state.held;
      pose(doing, spot ? 0 : 43);
      blob.visible = !doing.hidden;
    }
    drift(toy && doing, yaw);
  };
}
