import { landscape } from './scenery';

function node(parent, tag, text, cls = '') {
  const element = document.createElement(tag);
  element.className = cls;
  element.textContent = text;
  parent.append(element);
  return element;
}

function choices(parent, labels, selected, draw) {
  const nav = node(parent, 'div', '', 'choices');
  const page = node(parent, 'div', '', 'page');
  function select(index) {
    for (const [i, button] of [...nav.children].entries())
      button.setAttribute('aria-pressed', i === index);
    page.replaceChildren();
    draw(page, index);
  }
  labels.forEach((label, i) => {
    node(nav, 'button', label).onclick = () => select(i);
  });
  select(selected);
}

const snippets = [
  `// Sunlight at the desk
function light(hour) {
  if (hour < 5) return 'night'
  if (hour < 12) return 'morning'
  if (hour < 17) return 'day'
  if (hour < 20) return 'sunset'

  return 'night'
}

const now = new Date()
const hour = now.getHours()
const sky = light(hour)`,
  `/* Morning light */
.sky {
  background: linear-gradient(
    #a8d5ec,
    #ffeddb 64%,
    #f2c3b0
  )
}

/* After dark */
.star {
  color: #ffc589
}`,
];

function editor(parent, alternate) {
  choices(parent, ['lighting.js', 'sky.css'], alternate, (page, i) => {
    const pre = node(page, 'pre', '');
    for (const line of snippets[i].split('\n')) {
      const row = node(pre, 'code', '');
      if (line.startsWith('/')) node(row, 'span', line, 'comment');
      else
        for (const token of line.split(
          /('.*?'|#[\da-f]{6}|\b(?:function|const|if|return|new)\b|\b\d+\b)/g,
        )) {
          const color = /^[#']/.test(token)
            ? 'string'
            : /^\d/.test(token)
              ? 'number'
              : /^(function|const|if|return|new)$/.test(token)
                ? 'keyword'
                : '';
          node(row, 'span', token, color);
        }
    }
    const output = node(page, 'div', '', 'terminal');
    node(output, 'b', 'Terminal');
    node(output, 'div', '› pnpm build:web');
    node(output, 'div', '✓ The Office is ready.');
  });
}

const channels = [
  [
    ['Mika', 'How does the morning light look?'],
    ['Jo', 'The trees shade the desk after lunch. Try the clock on the wall.'],
    ['Sam', 'I found the little robot!'],
    ['Mika', 'Check the corkboard too. There’s a sunset photo up there.'],
  ],
  [
    ['Jo', 'Coffee break?'],
    ['Sam', 'Three sips and I’m ready for a refill.'],
    ['Mika', 'I’ll put on some music.'],
    ['Jo', 'After Hours again? ♫'],
  ],
];
function chat(parent, alternate) {
  const reactions = new Set();
  choices(parent, ['# the-office', '# coffee'], alternate, (page, id) => {
    for (const [name, message] of channels[id]) {
      const row = node(page, 'div', '', 'message');
      node(row, 'span', name[0]);
      const body = node(row, 'div', '');
      node(body, 'strong', name);
      node(body, 'p', message);
      const heart = node(body, 'button', '♡');
      heart.setAttribute('aria-label', 'React to “' + message + '”');
      function show() {
        const liked = reactions.has(message);
        heart.textContent = liked ? '♥ 1' : '♡';
        heart.setAttribute('aria-pressed', liked);
      }
      show();
      heart.onclick = () => {
        if (reactions.has(message)) reactions.delete(message);
        else reactions.add(message);
        show();
      };
    }
  });
}

const stories = [
  [
    'Catching the last light',
    'At sunset, look at the farthest ridge first. It borrows its color from the sky. By the time your eye reaches the trees near the window, the same purple has deepened to ink.',
    'Try drawing the view with four colors. Give each ridge a single shade, then save the brightest pixel for the sun.',
  ],
  [
    'A window after dark',
    'Give your eyes a minute to adjust. The leaves that looked almost black have turned blue, and a thin stripe of moonlight runs down the edge of a palm.',
    'On a tiny canvas, one bright edge can do the work of a hundred leaves. Leave the rest of the tree in shadow.',
  ],
];
function reading(parent, alternate) {
  function show(id) {
    parent.replaceChildren();
    const [title, first, second] = stories[id];
    node(parent, 'h2', title);
    node(parent, 'small', 'Pixel field notes   /   0' + (id + 1));
    const art = node(parent, 'canvas', '');
    art.setAttribute('aria-label', id ? 'Moonlit hills' : 'Hills at sunset');
    landscape(art, Boolean(id));
    node(parent, 'p', first);
    node(parent, 'p', second);
    const next = node(
      parent,
      'button',
      id ? '‹  Previous article' : 'Next article  ›',
    );
    next.onclick = () => {
      show(1 - id);
      parent.closest('dialog').scrollTop = 0;
      parent.querySelector('h2').focus();
    };
    parent.querySelector('h2').tabIndex = -1;
  }
  show(alternate);
}

export function renderPortrait(root, laptop, activity) {
  root.classList.add(activity);
  const view = { work: editor, meeting: chat, evening: reading }[activity];
  view(root, Number(laptop));
}
