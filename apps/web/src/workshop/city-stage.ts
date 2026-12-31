import * as T from 'three';
import {
  boxSize,
  leafSize,
  lightSize,
  type List,
} from '../desktop/wallpaper/list.ts';
import { awake, type Rgb } from '../desktop/wallpaper/palette.ts';
import {
  copies,
  glowMaterial,
  leafParts,
  lightParts,
  openBox,
  paintLeaves,
  paintShapes,
  shapeParts,
  weld,
} from '../desktop/wallpaper/solid.ts';
import { airAt, type Air } from './air';
import type { Lights, Model } from './turntable';

const kinds = ['box', 'tube', 'ball'] as const;
const rowsOf = (list: List, kind: (typeof kinds)[number]) =>
  kind === 'box'
    ? ([list.boxes, list.boxCount] as const)
    : kind === 'tube'
      ? ([list.tubes, list.tubeCount] as const)
      : ([list.balls, list.ballCount] as const);

/**
 * Shows a list of shapes on the turntable, painted with the materials of the 3D
 * wallpaper. `draw` returns the list for each moment.
 */
export function buildCityModel(
  box: T.Box3,
  draw: (seconds: number) => Air & { list: List },
  /** What never moves, such as the streets and the towers */
  still?: List,
) {
  return (root: T.Group, { sky, sun }: Lights): Model => {
    const uniforms = {
      uTime: { value: 0 },
      uSun: { value: 0 },
      uMoving: { value: 0 },
      uAwake: { value: 0 },
      uDark: { value: 0 },
      uSky: { value: new T.Color() },
    };
    const shapes = {
      box: openBox(),
      tube: new T.CylinderGeometry(0.54, 0.54, 1, 8),
      ball: weld(new T.IcosahedronGeometry(0.53, 1)),
    };
    const clump = weld(new T.IcosahedronGeometry(1, 1));
    const inks = {
      box: paintShapes('box', uniforms),
      tube: paintShapes('tube', uniforms),
      ball: paintShapes('ball', uniforms),
    };
    const greens = paintLeaves(uniforms);
    function add(
      geometry: T.BufferGeometry,
      material: T.Material,
      shadow?: T.Material,
    ) {
      const mesh = new T.Mesh(geometry, material);
      mesh.frustumCulled = false;
      if (shadow) {
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.customDepthMaterial = shadow;
      }
      root.add(mesh);
    }
    function layer() {
      const solids = kinds.map((kind) => {
        const rows = copies(shapes[kind], boxSize, shapeParts);
        add(rows.geometry, inks[kind].solid, inks[kind].shadow);
        return (list: List) => rows.fill(...rowsOf(list, kind));
      });
      const leaves = copies(clump, leafSize, leafParts);
      add(leaves.geometry, greens.solid, greens.shadow);
      return (list: List) => {
        for (const fill of solids) fill(list);
        leaves.fill(list.leaves, list.leafCount);
      };
    }
    if (still) layer()(still);
    const fill = layer();
    const lamps = copies(new T.PlaneGeometry(2, 2), lightSize, lightParts);
    add(lamps.geometry, glowMaterial());

    const color = ([r, g, b]: Rgb, to: T.Color, by = 1) =>
      to.setRGB(
        (r / 255) * by,
        (g / 255) * by,
        (b / 255) * by,
        T.SRGBColorSpace,
      );
    let air: Air = { hour: 12, rain: 0 };
    /** The light of the wallpaper, from behind the camera */
    function light() {
      const { colors, dark, rain, hour } = airAt(air);
      color(colors.skyMiddle, uniforms.uSky.value);
      uniforms.uAwake.value = awake(hour);
      uniforms.uDark.value = dark;
      uniforms.uSun.value = (1 - dark) * (1 - rain);
      color(colors.light, sun.color);
      sun.intensity = 0.4 + (1 - Math.max(dark, rain) * 0.75) * 2;
      color(colors.light, sky.color);
      color(colors.light, sky.groundColor, 0.62);
      sky.intensity = 2.15 + dark * 0.9 + rain * 0.4;
    }
    return {
      box,
      light,
      update(now) {
        uniforms.uTime.value = now / 1000;
        const view = draw(now / 1000);
        air = view;
        fill(view.list);
        lamps.fill(view.list.lights, view.list.lightCount);
        light();
      },
    };
  };
}
