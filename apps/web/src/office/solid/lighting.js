import * as T from 'three';
import { channelColor } from '../gaming';
import { shafts, sunColor, sunlight, sunlightAt } from '../sunlight';
import { glow } from './parts';
/** @import { OfficeState } from '../state' */

/** @type {Record<string, [sky: string, ground: string, warm: string, ambient: number, direct: number]>} */
export const schemes = {
  morning: ['#ffedce', '#dba2a2', '#fff0c5', 1.9, 2.35],
  day: ['#e1ebff', '#c789a0', '#fff6e9', 1.95, 2.05],
  sunset: ['#d9b4e6', '#9a78b4', '#ffa878', 1.6, 2.5],
  night: ['#b2bbff', '#945786', '#849ffe', 1.1, 1.6],
};
// Let opaque furniture interrupt the rays. Only the patch on the floor
// stays visible when the window wall sinks out of the way.
function windowRays(root) {
  function strips(key) {
    const geometry = new T.BufferGeometry();
    const positions = [],
      colors = [];
    for (const strip of shafts) {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        positions.push(...strip[key][i]);
        const opacity =
          key === 'pool' ? 0.27 : strip.alpha * (i < 2 ? 1.35 : 0.28);
        colors.push(1, 1, 1, opacity);
      }
    }
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        blending: T.AdditiveBlending,
      }),
    );
    mesh.raycast = () => {};
    root.add(mesh);
    return mesh;
  }
  const beam = strips('beam'),
    pool = strips('pool');
  return (time, facing) => {
    beam.visible = pool.visible = sunlight(time);
    beam.material.opacity = facing;
    for (const strip of [beam, pool]) strip.material.color.set(sunColor(time));
  };
}
/** @param {OfficeState} state */
export function lighting(scene, root, state) {
  const fill = new T.HemisphereLight();
  const key = new T.DirectionalLight();
  scene.add(fill, key, key.target);
  key.position.set(41, 400, 353);
  key.target.position.set(150, 30, 160);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -245,
    right: 245,
    top: 255,
    bottom: -255,
    near: 2,
    far: 800,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(960, 960);
  key.shadow.normalBias = 0.48;
  key.shadow.bias = -0.0003;
  // The far walls face away from the window light. Seen from the desk, a second
  // light without shadows keeps the couch and door readable.
  const bounce = new T.DirectionalLight();
  scene.add(bounce, bounce.target);
  bounce.position.set(90, 300, -160);
  bounce.target.position.set(170, 30, 200);
  const point = (x, y, z, range, color) => {
    const source = new T.PointLight(color, 1, range, 2);
    source.position.set(x, y, z);
    root.add(source);
    return source;
  };
  const bulb = point(40, 106, 112, 130, '#ffbf6a');
  const lamp = point(254, 92, 278, 210, '#ffa648');
  const tv = point(192, 62, 39, 95, '#77d7ff');
  const monitor = point(38, 88, 110, 90, '#95d8ff');
  const rays = windowRays(root);
  const warmth = point(...sunlightAt(62), 98, '#ffda88');
  const sun = glow(root, ...sunlightAt(127), 142, '#ffce63', 0.28);
  const screen = glow(root, 192, 67, 23, 100, '#a84aff', 0.17);
  let turned = 0,
    window = 1,
    television = 1;
  function update() {
    const [sky, ground, warm, ambient, direct] = schemes[state.time];
    const dim = state.time === 'night' ? 0.47 : 0.75;
    const power =
      dim + ((1 - dim) * (Number(state.lights) + Number(state.lamp))) / 2;
    fill.color.set(sky);
    fill.groundColor.set(ground);
    fill.intensity = ambient * power;
    key.color.set(warm);
    key.intensity = direct * power;
    bounce.color.set(warm);
    bounce.intensity = direct * power * 0.8 * turned;
    bulb.intensity = state.lights ? 2300 : 0;
    const daylight = state.time === 'morning' || state.time === 'day';
    lamp.intensity = state.lamp ? (daylight ? 2200 : 5200) : 0;
    tv.intensity = state.channel === 'off' ? 0 : 1300;
    tv.color.set(channelColor[state.channel] ?? '#000000');
    monitor.intensity = state.sleeping ? 0 : 1000;
    rays(state.time, window);
    warmth.intensity = sunlight(state.time) ? 1250 : 0;
    warmth.color.set(sunColor(state.time));
    sun.material.color.set(warm);
    sun.material.opacity = (state.time === 'night' ? 0.13 : 0.26) * window;
    screen.visible = tv.intensity > 0;
    screen.material.color.copy(tv.color);
    screen.material.opacity = 0.17 * television;
  }
  /** Light the far walls as far as the camera has turned towards them, and fade
   * the glow of the window and the TV as they turn away. */
  function face(...amounts) {
    if (amounts.join() === [turned, window, television].join()) return;
    [turned, window, television] = amounts;
    update();
  }
  return { update, face };
}

/** @param {OfficeState} state */
export function particles(root, state) {
  const count = 68; // 26 motes under the light bar, 16 sunlit specks, 12 steam pixels and two notes.
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', positions);
  geo.setAttribute('color', colors);
  const dots = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 1.6,
      vertexColors: true,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  dots.frustumCulled = false;
  root.add(dots);
  return (t) => {
    const steam = state.time === 'morning' && !state.empty;
    const sun = sunlight(state.time);
    dots.visible =
      !state.reduceMotion && (state.lights || steam || state.playing || sun);
    if (!dots.visible) return;
    let n = 0;
    function pixel(x, y, z, b) {
      positions.setXYZ(n, x, y, z);
      colors.setXYZ(n++, b, b * 0.88, b * 0.6);
    }
    if (state.lights)
      for (let i = 0; i < 26; i++) {
        const age = (i * 0.61 + t * (0.1 + (i % 4) * 0.03)) % 1;
        const a = i * 13.2 + t * 0.87;
        pixel(
          44 + 9 * Math.sin(a),
          60 + age * 24,
          108 + ((i * 17) % 52) - 26 + 5 * Math.cos(a),
          Math.sin(age * Math.PI),
        );
      }
    if (sun)
      for (let i = 0; i < 16; i++) {
        const age = (i * 0.619 + t * 0.08) % 1;
        pixel(
          ...sunlightAt(134 - age * 125, (i * 0.382) % 1),
          0.85 * Math.sin(age * Math.PI),
        );
      }
    if (steam)
      for (let i = 0; i < 12; i++) {
        const age = (i / 12 + t * 0.45) % 1;
        pixel(
          49 + 2 * Math.cos(age * 8 + t),
          72 + age * 16,
          42 + (i % 2) * 4,
          0.85 * (1 - age),
        );
      }
    if (state.playing)
      for (let i = 0; i < 2; i++) {
        const age = (i * 0.5 + t * 0.45) % 1;
        const x = 36 + Math.sin(age * 6) * 5,
          y = 92 + age * 25;
        pixel(x, y, 22, 1);
        for (let j = 0; j < 5; j++) pixel(x + 1, y + j, 22, 1);
        pixel(x + 2, y + 4, 22, 1);
      }
    geo.setDrawRange(0, n);
    positions.needsUpdate = colors.needsUpdate = true;
  };
}
