import { display, line, rect, poly, face, oval, gradient, ink } from './pixel';

export const monitor = { x: 132, y: 130, w: 72, h: 40 };
export const portrait = { x: 199, y: 113, w: 36, h: 68 };

export function activity(time) {
  if (time === 'morning') return 'work';
  if (time === 'day') return 'meeting';
  return 'evening';
}

const white = '#fff7ea';
const navy = '#172040';
const red = '#ff324e';
const mint = '#6fface';
const blue = '#78cfff';
const lilac = '#d69dff';
const amber = '#ffca64';

function frame({ x, y, w, h }, sleeping, powered, paint) {
  const left = x - w / 2,
    top = y - h / 2 + w / 4;
  const at = (u, v) => [left + u, top + v - u / 2];
  face(at(-4, h + 2), at(w + 2, h + 2), h + 5, '#453650', ink);
  face(at(-2, h + 3), at(w + 2, h + 3), h + 5, '#121326', '#181227');
  line(at(-3, -3), at(w + 1, -3), '#9c93a9');
  line(at(-3, -2), at(-3, h + 1), '#5b536f');
  if (powered && !sleeping) display(left, top, w, h, -0.5, paint);
  else if (powered) {
    // Moon and amber standby LED distinguish sleep from the manual power switch.
    oval(x, y, 4, 4, amber);
    oval(x + 2, y - 1, 3, 3, '#121326');
  }
  rect(...at(w / 2 - 3, h + 2), 6, 1, '#59647e');
  rect(
    ...at(w - 4, h + 1),
    2,
    1,
    powered ? (sleeping ? amber : mint) : '#584359',
  );
}

function titlebar(w, laptop) {
  rect(0, 0, w, 4, laptop ? '#574565' : '#344361');
  [red, amber, mint].forEach((color, i) => rect(2 + i * 3, 1, 2, 2, color));
  rect(w - 7, 1, 5, 1, '#9399b3');
}

function island(x, y, w, h, dusk) {
  const sea = dusk ? '#62438d' : '#229bcc';
  rect(
    x,
    y,
    w,
    h,
    gradient(
      0,
      y,
      0,
      y + h,
      dusk
        ? ['#5550a7', '#ff8090', '#f5b449']
        : ['#38adf4', '#79fafa', '#f5e594'],
    ),
  );
  oval(
    x + w * 0.7,
    y + Math.round(h * 0.37),
    Math.floor(h / 5),
    Math.floor(h / 5),
    '#fff5bd',
  );
  const horizon = y + Math.floor(h * 0.7);
  rect(x, horizon, w, y + h - horizon, sea);
  for (let i = 0; i < 3; i++)
    rect(
      x + w * 0.6 + (i % 2) * 2,
      horizon + i * 2,
      Math.min(5, w / 4),
      1,
      '#ffdf96',
    );
  for (const k of [0, 1]) {
    const base = horizon + k * 2;
    poly(
      [
        [x, base],
        [x, base - h * 0.34],
        [x + w * 0.17, base - h * (k ? 0.23 : 0.48)],
        [x + w * 0.34, base - h * 0.25],
        [x + w * (k ? 0.51 : 0.64), base],
      ],
      k ? '#202e57' : dusk ? '#69488a' : '#3671a7',
    );
  }
}

function code(x, y, count, laptop) {
  const palette = laptop
    ? [amber, lilac, '#ff8095', blue]
    : [lilac, blue, mint, amber];
  for (let i = 0; i < count; i++) {
    const v = y + i * 3;
    rect(x, v, 2, 1, '#748098');
    if (i % 6 === 5) continue;
    const u = x + 4 + (i % 5 === 0 ? 0 : i % 5 === 2 ? 4 : 2);
    rect(u, v, 3 + (i % 3), 1, palette[i % 4]);
    rect(u + 6, v, 3 + ((i * 7) % 5), 1, palette[(i + 1) % 4]);
    if (i % 3 === 0) rect(u + 14, v, 3, 1, white);
  }
}

function website(laptop) {
  rect(0, 0, 72, 40, '#eff4ff');
  titlebar(72, laptop);
  rect(0, 4, 72, 4, '#b5c8e2');
  rect(2, 5, 2, 2, navy);
  rect(6, 5, 2, 2, navy);
  rect(11, 5, 47, 2, white);
  rect(14, 5, 14, 1, '#91a7c2');
  // Site preview beside the inspector and styles pane
  rect(3, 10, 10, 2, '#254086');
  for (let i = 0; i < 3; i++) rect(25 + i * 6, 10, 4, 1, '#6582a8');
  rect(3, 16, 14, 2, navy);
  rect(3, 19, 10, 2, navy);
  for (let i = 0; i < 2; i++) rect(3, 23 + i * 2, 14 - i * 4, 1, '#7292b0');
  rect(3, 28, 10, 3, laptop ? '#e8666a' : '#237ced');
  island(20, 14, 22, 17, laptop);
  for (let i = 0; i < 3; i++) rect(3 + i * 14, 34, 11, 5, '#b9d1f8');
  rect(45, 8, 27, 32, navy);
  rect(45, 8, 27, 5, '#40557b');
  rect(47, 10, 3, 1, white);
  rect(52, 10, 7, 1, blue);
  rect(52, 12, 8, 1, blue);
  rect(45, 20, 27, 3, '#2560a7');
  code(47, 15, 4, laptop);
  rect(45, 27, 27, 3, '#40557b');
  rect(48, 28, 9, 1, white);
  code(47, 31, 3, !laptop);
}

function editor(laptop) {
  rect(0, 0, 36, 68, laptop ? '#291f36' : '#151b38');
  titlebar(36, laptop);
  rect(0, 4, 5, 61, '#2f3454');
  for (let i = 0; i < 6; i++)
    rect(1, 6 + i * 5, 3, 3, i === 0 ? white : '#8686a9');
  rect(6, 5, 12, 3, '#48516f');
  rect(7, 6, 2, 1, amber);
  rect(10, 6, 6, 1, white);
  rect(6, 21, 30, 3, '#334568');
  code(7, 10, 14, laptop);
  rect(5, 52, 31, 1, '#565370');
  rect(7, 54, 8, 1, white);
  for (let i = 0; i < 3; i++) {
    rect(7, 57 + i * 3, 2, 1, mint);
    rect(11, 57 + i * 3, 11 + i * 2, 1, '#909bbd');
  }
  rect(0, 65, 36, 3, laptop ? '#a64495' : '#2776dd');
  rect(3, 66, 8, 1, white);
  rect(24, 66, 9, 1, white);
}

function meeting(laptop) {
  rect(0, 0, 72, 40, '#12142a');
  const backdrops = ['#f59976', '#7394df', '#b089d8', '#56bba2'];
  for (let i = 0; i < 4; i++) {
    const who = (i + (laptop ? 1 : 0)) % 4;
    const x = 18 + (i % 2) * 35,
      y = 8 + Math.floor(i / 2) * 16;
    if (who === 0) rect(x - 17, y - 8, 35, 17, mint);
    rect(x - 16, y - 7, 33, 15, backdrops[who]);
    const hair = ['#432139', '#261b28', '#873c38', '#231d3a'][who];
    oval(x, y, 6, 6, hair);
    if (who % 2 === 0) rect(x - 6, y, 13, 6, hair);
    const skin = ['#ffd296', '#cd7e57', '#ffe1c5', '#f1ac7b'][who];
    oval(x, y + 1, 4, 4, skin);
    oval(x - 2, y - 3, 3, 1, hair);
    for (const u of [-2, 2]) rect(x + u, y, 1, 2, ink);
    rect(x - 1, y + 3, 3, 1, '#b24a56');
    poly(
      [
        [x - 9, y + 8],
        [x - 6, y + 5],
        [x + 6, y + 5],
        [x + 9, y + 8],
      ],
      [navy, white, '#723651', '#1d536d'][who],
    );
    rect(x - 15, y + 5, 6, 2, navy);
  }
  for (let i = 0; i < 4; i++) oval(24 + 6 * i, 36, 2, 2, '#566182');
  rect(47, 34, 8, 5, red);
  rect(49, 36, 4, 1, white);
}

function teamChat(laptop) {
  rect(0, 0, 36, 68, '#fff5f0');
  rect(0, 0, 36, 5, '#441b4f');
  rect(0, 5, 10, 63, '#592363');
  rect(2, 7, 6, 4, white);
  rect(0, laptop ? 20 : 16, 10, 4, '#20a69e');
  for (let i = 0; i < 8; i++) rect(2, 13 + i * 4, i % 2 ? 6 : 4, 1, '#edb7dc');
  rect(12, 7, 11, 2, '#403351');
  rect(10, 11, 26, 1, '#ccb7d0');
  [red, '#34a798', '#a1599e', '#338ade'].forEach((color, i) => {
    const y = 14 + i * 10;
    rect(12, y, 4, 4, color);
    rect(17, y, 8, 1, navy);
    rect(17, y + 3, 17 - i, 1, '#8d768d');
    rect(17, y + 5, 6 + i * 2, 1, '#8d768d');
    if (i === 1) rect(17, y + 7, 5, 2, '#f59441');
  });
  rect(12, 55, 22, 10, '#ab93af');
  rect(13, 56, 20, 8, white);
  rect(29, 61, 3, 2, '#159578');
}

function video(laptop) {
  rect(0, 0, 72, 40, '#0e1023');
  rect(2, 1, 7, 4, '#ff203a');
  rect(5, 2, 2, 2, white);
  rect(10, 2, 9, 2, white);
  rect(26, 1, 25, 3, '#42435b');
  island(2, 6, 48, 24, !laptop);
  oval(25, 17, 7, 5, '#e61732');
  poly(
    [
      [24, 14],
      [24, 20],
      [29, 17],
    ],
    white,
  );
  rect(2, 30, 48, 1, '#817985');
  rect(2, 30, 27, 1, '#ff2340');

  rect(3, 33, 29, 2, white);
  rect(3, 37, 16, 1, '#a69fb8');
  ['#629cdf', '#b86f9c', '#ffb35d', '#46bfa9'].forEach((col, i) => {
    const y = 6 + i * 8;
    rect(52, y, 10, 6, col);
    rect(63, y, 8, 1, white);
    rect(63, y + 2, 6, 1, '#928898');
    rect(63, y + 4, 4, 1, '#928898');
  });
}

function article(laptop) {
  rect(0, 0, 36, 68, '#fff1da');
  titlebar(36, laptop);
  rect(4, 8, 24, 3, navy);
  rect(4, 12, 17, 3, navy);
  rect(4, 17, 10, 1, '#cf5c56');
  island(4, 20, 28, 16, !laptop);
  for (let i = 0; i < 8; i++)
    rect(4, 39 + i * 3, i % 4 === 3 ? 15 : 28 - (i % 3), 1, '#806079');
  rect(4, 64, 11, 1, '#394fb7');
}
const programs = {
  work: [website, editor],
  meeting: [meeting, teamChat],
  evening: [video, article],
};
export function mainScreen(state) {
  frame(monitor, state.sleeping, true, () =>
    programs[activity(state.time)][0](state.laptop),
  );
}
export function sideScreen(state) {
  frame(portrait, state.sleeping, state.portraitOn, () =>
    programs[activity(state.time)][1](state.laptop),
  );
}

export function screenLights(state, t) {
  if (state.sleeping) return;
  const mode = activity(state.time);
  const at = ({ x, y, w, h }, u, v) => [
    x - w / 2 + u,
    y - h / 2 + w / 4 + v - Math.floor(u / 2),
  ];
  if (state.portraitOn && mode === 'work' && t % 1.2 < 0.65) {
    rect(...at(portrait, 25, 21), 1, 3, white);
  } else if (mode === 'meeting') {
    for (let i = 0; i < 3; i++) {
      const h = Math.round(2 + Math.sin(6 * t + 2 * i));
      rect(
        ...at(
          monitor,
          (state.laptop ? 41 : 6) + 2 * i,
          state.laptop ? 29 - h : 13 - h,
        ),
        1,
        h,
        mint,
      );
    }
  } else if (mode === 'evening') {
    const progress = 28 + Math.floor(t % 18);
    for (let u = 28; u <= progress; u++) rect(...at(monitor, u, 30), 1, 1, red);
    rect(...at(monitor, progress, 29), 2, 3, red);
  }
}
