import { P, display, rect, dot, ink, seam } from './pixel';

export const calendarCenter = P(56, 95, 5);
const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Five rows per glyph, drawn one pixel at a time on the small paper sheet.
const glyphs = {
  0: '111/101/101/101/111',
  1: '010/110/010/010/111',
  2: '111/001/111/100/111',
  3: '111/001/111/001/111',
  4: '101/101/111/001/001',
  5: '111/100/111/001/111',
  6: '111/100/111/101/111',
  7: '111/001/010/010/010',
  8: '111/101/111/101/111',
  9: '111/101/111/001/111',
  A: '010/101/111/101/101',
  B: '110/101/110/101/110',
  C: '111/100/100/100/111',
  D: '110/101/101/101/110',
  E: '111/100/110/100/111',
  F: '111/100/110/100/100',
  G: '111/100/101/101/111',
  H: '101/101/111/101/101',
  I: '111/010/010/010/111',
  J: '111/001/001/101/111',
  L: '100/100/100/100/111',
  M: '10001/11011/10101/10001/10001',
  N: '1001/1101/1011/1001/1001',
  O: '010/101/101/101/010',
  P: '111/101/111/100/100',
  R: '110/101/110/101/101',
  S: '111/100/111/001/111',
  T: '111/010/010/010/010',
  U: '101/101/101/101/111',
  V: '101/101/101/101/010',
  W: '10001/10001/10101/10101/01010',
  Y: '101/101/010/010/010',
};

function print(text, y, color, size = 1) {
  const letters = [...text.toUpperCase()].map((letter) =>
    glyphs[letter].split('/'),
  );
  const width = letters.reduce((sum, rows) => sum + rows[0].length + 1, -1);
  let x = Math.round(11 - (width * size) / 2);
  for (const rows of letters) {
    rows.forEach((row, j) =>
      [...row].forEach((bit, i) => {
        if (bit === '1') dot([x + i * size, y + j * size], color, size);
      }),
    );
    x += (rows[0].length + 1) * size;
  }
}

export function calendarSheet(now) {
  const [x, y] = calendarCenter;
  display(x - 11, y - 19, 24, 30, 0.5, () => {
    rect(2, 3, 22, 27, '#793944');
    rect(0, 1, 22, 27, seam);
    rect(1, 2, 20, 25, '#e8b989');
    rect(1, 2, 20, 24, '#fff8d8');
    rect(1, 2, 20, 7, '#b72640');
    for (const u of [2, 18]) {
      rect(u, 0, 2, 4, ink);
      rect(u, 0, 1, 3, '#ffdc91');
    }
    print(months[now.getMonth()], 3, '#fff8d8');
    print(String(now.getDate()), 10, ink, 2);
    print(weekdays[now.getDay()], 21, seam);
  });
}

export function renderMonth(container, now) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const date = document.createElement('time');
  date.dateTime = [year, month + 1, day]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
  date.textContent = now.toLocaleDateString('en-US', { dateStyle: 'full' });
  const table = document.createElement('table');
  table.createCaption().textContent = now.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const header = table.createTHead().insertRow();
  for (const weekday of weekdays) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = weekday;
    header.append(th);
  }
  const first = new Date(year, month, 1).getDay();
  const last = new Date(year, month + 1, 0).getDate();
  const body = table.createTBody();
  for (let start = 1 - first; start <= last; start += 7) {
    const row = body.insertRow();
    for (let n = start; n < start + 7; n++) {
      const cell = row.insertCell();
      if (n >= 1 && n <= last) cell.textContent = String(n);
      if (n === day) cell.setAttribute('aria-current', 'date');
    }
  }
  container.replaceChildren(table, date);
}
