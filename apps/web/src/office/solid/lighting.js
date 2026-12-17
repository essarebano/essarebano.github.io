import * as T from 'three';
import { channelColor } from '../gaming';
import { glow } from './parts';

const schemes = {
  morning: ['#ffedce', '#dba2a2', '#fff0c5', 1.9, 2.35],
  day: ['#e1ebff', '#c789a0', '#fff6e9', 1.95, 2.05],
  sunset: ['#fbbed8', '#c585ac', '#ff9660', 1.75, 2.7],
  night: ['#b2bbff', '#945786', '#849ffe', 1.1, 1.6],
};
export function lighting(scene, root, state) {
  const fill = new T.HemisphereLight();
  const key = new T.DirectionalLight();
  scene.add(fill, key, key.target);
  key.position.set(23, 400, 299);
  key.target.position.set(132, 30, 106);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -205,
    right: 205,
    top: 212,
    bottom: -211,
    near: 2,
    far: 750,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(768, 768);
  key.shadow.normalBias = 0.48;
  key.shadow.bias = -0.0003;
  const point = (x, y, z, range, color) => {
    const source = new T.PointLight(color, 1, range, 2);
    source.position.set(x, y, z);
    root.add(source);
    return source;
  };
  const bulb = point(43, 84, 24, 155, '#ffad44');
  const tv = point(192, 62, 39, 95, '#77d7ff');
  const monitor = point(38, 88, 110, 90, '#95d8ff');
  const sun = glow(root, 6, 109, 119, 142, '#ffce63', 0.28);
  const screen = glow(root, 192, 67, 23, 100, '#a84aff', 0.17);
  return () => {
    const [sky, ground, warm, ambient, direct] = schemes[state.time];
    const power = state.lights ? 1 : state.time === 'night' ? 0.47 : 0.75;
    fill.color.set(sky);
    fill.groundColor.set(ground);
    fill.intensity = ambient * power;
    key.color.set(warm);
    key.intensity = direct * power;
    bulb.intensity = state.lights ? 3500 : 0;
    tv.intensity = state.channel === 'off' ? 0 : 1300;
    tv.color.set(channelColor[state.channel] ?? '#000000');
    monitor.intensity = state.sleeping ? 0 : 1000;
    sun.material.color.set(warm);
    sun.material.opacity = state.time === 'night' ? 0.13 : 0.26;
    screen.visible = tv.intensity > 0;
    screen.material.color.copy(tv.color);
  };
}

export function particles(root, state) {
  const count = 68; // 26 lamp motes, 16 sunlit specks, 12 steam pixels and two notes.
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
    const sun = state.time === 'morning' || state.time === 'sunset';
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
        const r = (16 - 8 * age) * (0.48 + (i % 6) * 0.1);
        pixel(
          40 + r * Math.sin(a),
          58 + age * 32,
          20 + r * Math.cos(a),
          Math.sin(age * Math.PI),
        );
      }
    if (sun)
      for (let i = 0; i < 16; i++) {
        const age = (i * 0.619 + t * 0.08) % 1;
        pixel(
          8 + age * 34,
          133 - age * 48 + Math.cos(i * 9) * 9,
          84 + ((i * 17) % 102),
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
        const x = 52 + Math.sin(age * 6) * 5,
          y = 70 + age * 25;
        pixel(x, y, 187, 1);
        for (let j = 0; j < 5; j++) pixel(x + 1, y + j, 187, 1);
        pixel(x + 2, y + 4, 187, 1);
      }
    geo.setDrawRange(0, n);
    positions.needsUpdate = colors.needsUpdate = true;
  };
}
