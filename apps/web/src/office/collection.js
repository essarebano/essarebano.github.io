// What is inside the hobby cabinet. Every title, game and creature here is
// made up for this room. Keep it that way: no real brands, series or artwork.
import {
  rect,
  oval,
  line,
  poly,
  star,
  dot,
  gradient,
  glow,
  ink,
  gold,
} from './pixel';

export const cardWidth = 72,
  cardHeight = 96;
const cx = cardWidth / 2;

// Every item sits on the same dark shelf, with a soft light behind it.
function shelfBack(color) {
  rect(0, 0, cardWidth, cardHeight, '#2a1d35');
  glow(cx, 44, 48, color, 0.45);
  rect(0, 86, cardWidth, 10, '#85403a');
  rect(0, 86, cardWidth, 2, '#e79857');
}
function book(cover, spine, art) {
  shelfBack(cover);
  rect(13, 11, 48, 76, '#170f22');
  rect(12, 10, 46, 75, cover);
  rect(56, 13, 3, 70, '#ffe9c0');
  rect(12, 10, 6, 75, spine);
  for (const y of [18, 73]) rect(12, y, 6, 2, gold);
  art();
}
function deck(color, art) {
  shelfBack(color);
  for (const [x, y, shade] of /** @type {[number, number, string][]} */ ([
    [23, 17, '#b9a58c'],
    [20, 14, '#e2cfae'],
    [16, 10, '#fff5dc'],
  ])) {
    rect(x - 1, y - 1, 40, 70, ink);
    rect(x, y, 38, 68, shade);
  }
  art();
}
function cartridge(shell, label, art) {
  shelfBack(label);
  rect(11, 18, 50, 66, ink);
  rect(12, 19, 48, 64, shell);
  for (const x of [16, 20, 24, 45, 49, 53]) rect(x, 19, 2, 9, '#0004');
  rect(16, 76, 40, 7, '#c9a24f');
  for (let x = 17; x < 56; x += 4) rect(x, 76, 2, 7, '#ffe08c');
  rect(16, 31, 40, 40, ink);
  rect(17, 32, 38, 38, label);
  art();
}
function creature(frame, sky, art) {
  shelfBack(frame);
  rect(10, 6, 52, 79, ink);
  rect(11, 7, 50, 77, frame);
  rect(14, 10, 44, 6, '#fff3d2');
  rect(14, 19, 44, 38, gradient(0, 19, 0, 57, sky));
  art();
  rect(14, 60, 44, 20, '#fff3d2');
  for (const [y, w] of [
    [64, 36],
    [68, 30],
    [72, 33],
  ])
    rect(18, y, w, 1, '#8a6a72');
  for (let i = 0; i < 3; i++)
    star(20 + i * 6, 77, i < 2 ? '#e08a3c' : '#c9b79c', 1);
}
const eyes = (x, y, gap, color = ink) => {
  for (const u of [x - gap, x + gap]) {
    rect(u - 1, y - 1, 3, 3, color);
    dot([u - 1, y - 1], '#fff');
  }
};

export const shelves = [
  {
    name: 'Books',
    items: [
      {
        title: 'The Lighthouse That Moved',
        text: 'A mystery in which nobody checks the map until chapter nine.',
        draw: () =>
          book('#2f5d86', '#1f3f63', () => {
            oval(43, 27, 6, 6, '#ffe7a3');
            poly(
              [
                [30, 68],
                [33, 36],
                [41, 36],
                [44, 68],
              ],
              '#f7ecd2',
            );
            for (const y of [43, 55]) rect(32, y, 11, 5, '#d8493f');
            rect(33, 30, 8, 6, '#ffd35e');
            poly(
              [
                [31, 30],
                [37, 25],
                [43, 30],
              ],
              '#a5342f',
            );
            for (let i = 0; i < 4; i++)
              rect(20 + i * 9, 70 + (i % 2), 8, 2, '#8fc9dc');
          }),
      },
      {
        title: 'Soup for Small Dragons',
        text: 'Forty recipes, all served slightly on fire.',
        draw: () =>
          book('#a8443c', '#7b2c33', () => {
            oval(37, 59, 14, 9, '#34303f');
            rect(23, 53, 29, 5, '#4d475a');
            oval(37, 53, 13, 3, '#f0a848');
            for (const x of [30, 37, 44])
              line([x, 46], [x + 2, 36], '#ffe5c2', 2);
            for (const x of [29, 37, 45])
              poly(
                [
                  [x - 4, 78],
                  [x, 69],
                  [x + 4, 78],
                ],
                '#ffbf4d',
              );
          }),
      },
      {
        title: 'The Cloud Keeper’s Almanac',
        text: 'Which clouds to trust, and which ones owe you rain.',
        draw: () =>
          book('#e0a94b', '#b1752f', () => {
            for (const [x, y] of [
              [33, 35],
              [42, 53],
            ]) {
              oval(x, y, 11, 5, '#fff8e6');
              oval(x - 3, y - 4, 6, 5, '#fff8e6');
              oval(x + 4, y - 3, 5, 4, '#fff8e6');
            }
            for (let i = 0; i < 4; i++)
              line([35 + i * 5, 63], [33 + i * 5, 70], '#3f7ea6', 2);
          }),
      },
    ],
  },
  {
    name: 'Playing cards',
    items: [
      {
        title: 'Ace of Moons',
        text: 'High or low, depending on the tide.',
        draw: () =>
          deck('#6a63b5', () => {
            oval(35, 44, 13, 13, '#4b4691');
            oval(40, 40, 11, 11, '#fff5dc');
            for (const [x, y] of [
              [20, 15],
              [49, 72],
            ]) {
              oval(x, y, 3, 3, '#4b4691');
              oval(x + 1, y - 1, 2, 2, '#fff5dc');
            }
          }),
      },
      {
        title: 'Queen of Kettles',
        text: 'Beats every king before nine in the morning.',
        draw: () =>
          deck('#c9563f', () => {
            oval(35, 48, 12, 11, '#c9563f', ink);
            rect(28, 36, 15, 3, '#8c3430');
            oval(35, 33, 2, 2, gold, ink);
            line([46, 46], [51, 38], '#c9563f', 4);
            poly(
              [
                [27, 30],
                [27, 21],
                [31, 26],
                [35, 19],
                [39, 26],
                [43, 21],
                [43, 30],
              ],
              gold,
              ink,
            );
            eyes(35, 46, 4);
            rect(33, 52, 5, 1, ink);
            for (const [x, y] of [
              [20, 15],
              [49, 72],
            ])
              oval(x, y, 3, 2, '#c9563f');
          }),
      },
      {
        title: 'The Joker is a Goose',
        text: 'Wild. Do not make eye contact.',
        draw: () =>
          deck('#4f8a54', () => {
            oval(33, 58, 13, 8, '#ffffff', ink);
            line([41, 52], [43, 34], ink, 7);
            line([42, 52], [44, 34], '#ffffff', 5);
            oval(45, 31, 5, 4, '#ffffff', ink);
            rect(49, 31, 5, 3, '#f08c33');
            rect(46, 29, 2, 2, ink);
            poly(
              [
                [39, 28],
                [43, 17],
                [49, 27],
              ],
              '#8c4fa3',
              ink,
            );
            for (const x of [30, 37]) line([x, 66], [x, 72], '#f08c33', 2);
          }),
      },
    ],
  },
  {
    name: 'Cartridges',
    items: [
      {
        title: 'Turbo Tarsier',
        text: 'One button. Very large eyes. Best played in the dark.',
        draw: () =>
          cartridge('#5b5674', '#2d3b6b', () => {
            oval(36, 52, 13, 11, '#a9744a', ink);
            for (const x of [30, 42]) {
              oval(x, 50, 5, 5, '#ffe28a', ink);
              oval(x, 50, 2, 2, ink);
            }
            for (const x of [23, 49]) oval(x, 42, 3, 5, '#c88f62', ink);
            for (let i = 0; i < 4; i++)
              rect(18, 37 + i * 8, 5 - i, 1, '#7de3e8');
          }),
      },
      {
        title: 'Teacup Armada',
        text: 'Naval strategy. The biscuits always sink first.',
        draw: () =>
          cartridge('#a84a45', '#78c3cf', () => {
            for (let i = 0; i < 7; i++) oval(19 + i * 6, 66, 4, 3, '#2f7fa3');
            oval(36, 57, 12, 7, '#fff5dc', ink);
            rect(24, 51, 25, 5, '#78c3cf');
            rect(24, 55, 25, 2, '#fff5dc');
            line([36, 55], [36, 36], ink, 2);
            poly(
              [
                [38, 37],
                [49, 50],
                [38, 50],
              ],
              '#f5a04e',
              ink,
            );
          }),
      },
      {
        title: 'Basement Moon',
        text: 'You found it behind the boiler. It would like to go home.',
        draw: () =>
          cartridge('#4a7a5c', '#231a3d', () => {
            glow(36, 48, 20, '#ffe59a', 0.7);
            oval(36, 48, 11, 11, '#ffedb0', '#c79a4f');
            for (const [x, y] of [
              [31, 43],
              [41, 52],
              [39, 42],
            ])
              oval(x, y, 2, 1, '#e2c278');
            for (let i = 0; i < 4; i++)
              rect(18 + i * 5, 68 - i * 3, 5, 2 + i * 3, '#6d5a8c');
          }),
      },
    ],
  },
  {
    name: 'Collectible cards',
    items: [
      {
        title: 'Lampling',
        text: 'Common. Sleeps under the shade and wakes at the click.',
        draw: () =>
          creature('#d99a3a', ['#33264f', '#8a4a5c'], () => {
            glow(36, 38, 22, '#ffcf62', 0.8);
            poly(
              [
                [24, 38],
                [30, 25],
                [42, 25],
                [48, 38],
              ],
              '#f4d9a2',
              ink,
            );
            oval(36, 45, 8, 8, '#ffe08a', ink);
            eyes(36, 44, 3);
            rect(35, 48, 3, 1, ink);
          }),
      },
      {
        title: 'Drizzlefin',
        text: 'Uncommon. Swims through light rain and avoids puddles.',
        draw: () =>
          creature('#4d8fb0', ['#6d8fb8', '#b9d4da'], () => {
            for (let i = 0; i < 9; i++)
              line(
                [17 + i * 5, 22 + ((i * 11) % 26)],
                [16 + i * 5, 26 + ((i * 11) % 26)],
                '#e8f7ff',
              );
            poly(
              [
                [46, 39],
                [54, 30],
                [54, 48],
              ],
              '#2f6b94',
              ink,
            );
            oval(35, 39, 13, 8, '#54b3c6', ink);
            poly(
              [
                [30, 32],
                [37, 24],
                [41, 32],
              ],
              '#2f6b94',
              ink,
            );
            rect(27, 36, 3, 3, ink);
            dot([27, 36], '#fff');
          }),
      },
      {
        title: 'Old Grumbleroot',
        text: 'Rare. Has been about to say something for 300 years.',
        draw: () =>
          creature('#5b8a4c', ['#e3a35f', '#6b8a52'], () => {
            for (const [x, y, r] of [
              [28, 27, 8],
              [43, 27, 8],
              [36, 23, 9],
            ])
              oval(x, y, r, 6, '#3f7a43', '#214a33');
            poly(
              [
                [28, 56],
                [30, 33],
                [42, 33],
                [45, 56],
              ],
              '#8a5a3c',
              ink,
            );
            for (const x of [31, 39]) line([x, 38], [x + 3, 39], ink, 2);
            eyes(36, 42, 4);
            rect(32, 48, 8, 2, ink);
          }),
      },
    ],
  },
];
